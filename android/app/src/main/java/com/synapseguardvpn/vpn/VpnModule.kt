package com.synapseguardvpn.vpn

import android.app.Activity
import android.content.Intent
import android.net.VpnService
import com.facebook.react.bridge.*
import com.facebook.react.modules.core.DeviceEventManagerModule
import com.wireguard.android.backend.Backend
import com.wireguard.android.backend.GoBackend
import com.wireguard.android.backend.Tunnel
import com.wireguard.config.Config
import kotlinx.coroutines.*
import java.io.BufferedReader
import java.io.StringReader

/**
 * Bridges React Native to a real WireGuard tunnel via the official GoBackend.
 * Replaces the previous mock service: traffic is actually encrypted and forwarded,
 * and statistics come from the live tunnel (no more random numbers).
 */
class VpnModule(private val reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext),
    ActivityEventListener {

    companion object {
        const val NAME = "VpnModule"
        private const val VPN_REQUEST_CODE = 1001
        private const val TUNNEL_NAME = "synapseguard"

        const val EVENT_STATE_CHANGED = "VpnStateChanged"
        const val EVENT_STATS_UPDATED = "VpnStatsUpdated"
    }

    private val backend: Backend by lazy { GoBackend(reactContext.applicationContext) }
    private val scope = CoroutineScope(Dispatchers.IO + SupervisorJob())
    private var statsJob: Job? = null

    // Set while waiting for the system VPN-permission dialog result.
    private var pendingPromise: Promise? = null
    private var pendingConfig: Config? = null

    // Speed calculation state
    private var lastRx = 0L
    private var lastTx = 0L
    private var lastTs = 0L
    private var sessionStart = 0L

    private val tunnel = object : Tunnel {
        override fun getName(): String = TUNNEL_NAME
        override fun onStateChange(newState: Tunnel.State) {
            emitState(mapState(newState))
        }
    }

    init {
        reactContext.addActivityEventListener(this)
    }

    override fun getName(): String = NAME

    override fun getConstants(): Map<String, Any> = mapOf(
        "STATE_IDLE" to "idle",
        "STATE_CONNECTING" to "connecting",
        "STATE_CONNECTED" to "connected",
        "STATE_DISCONNECTING" to "disconnecting",
        "STATE_ERROR" to "error"
    )

    private fun mapState(s: Tunnel.State): String = when (s) {
        Tunnel.State.UP -> "connected"
        Tunnel.State.DOWN -> "idle"
        else -> "connecting"
    }

    /** Request VPN permission if not already granted. */
    @ReactMethod
    fun prepare(promise: Promise) {
        val activity = currentActivity
        if (activity == null) {
            promise.reject("NO_ACTIVITY", "No activity available")
            return
        }
        val intent = VpnService.prepare(activity)
        if (intent != null) {
            pendingPromise = promise
            pendingConfig = null
            activity.startActivityForResult(intent, VPN_REQUEST_CODE)
        } else {
            promise.resolve(true)
        }
    }

    /** Connect using a full wg-quick config string passed from JS. */
    @ReactMethod
    fun connect(config: ReadableMap, promise: Promise) {
        val wgConfig = config.getString("wireguardConfig")
        if (wgConfig.isNullOrBlank()) {
            promise.reject("NO_CONFIG", "Missing wireguardConfig for this server")
            return
        }

        val parsed = try {
            Config.parse(BufferedReader(StringReader(wgConfig)))
        } catch (e: Exception) {
            promise.reject("BAD_CONFIG", "Invalid WireGuard config: ${e.message}", e)
            return
        }

        val activity = currentActivity
        val prepareIntent = if (activity != null) VpnService.prepare(activity) else null
        if (prepareIntent != null) {
            // Need permission first; resume in onActivityResult.
            pendingPromise = promise
            pendingConfig = parsed
            activity!!.startActivityForResult(prepareIntent, VPN_REQUEST_CODE)
        } else {
            bringTunnelUp(parsed, promise)
        }
    }

    private fun bringTunnelUp(config: Config, promise: Promise) {
        emitState("connecting")
        scope.launch {
            try {
                backend.setState(tunnel, Tunnel.State.UP, config)
                sessionStart = System.currentTimeMillis()
                emitState("connected")
                startStatsLoop()
                promise.resolve(true)
            } catch (e: Exception) {
                emitState("error")
                promise.reject("CONNECT_ERROR", e.message, e)
            }
        }
    }

    @ReactMethod
    fun disconnect(promise: Promise) {
        scope.launch {
            try {
                statsJob?.cancel()
                backend.setState(tunnel, Tunnel.State.DOWN, null)
                sessionStart = 0
                emitState("idle")
                promise.resolve(true)
            } catch (e: Exception) {
                promise.reject("DISCONNECT_ERROR", e.message, e)
            }
        }
    }

    @ReactMethod
    fun getConnectionState(promise: Promise) {
        try {
            val state = try {
                backend.getState(tunnel)
            } catch (e: Exception) {
                Tunnel.State.DOWN
            }
            promise.resolve(mapState(state))
        } catch (e: Exception) {
            promise.reject("STATE_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun getConnectionStats(promise: Promise) {
        try {
            promise.resolve(buildStats())
        } catch (e: Exception) {
            promise.reject("STATS_ERROR", e.message, e)
        }
    }

    private fun buildStats(): WritableMap {
        var rx = 0L
        var tx = 0L
        try {
            if (backend.getState(tunnel) == Tunnel.State.UP) {
                val s = backend.getStatistics(tunnel)
                rx = s.totalRx()
                tx = s.totalTx()
            }
        } catch (_: Exception) {
        }

        val now = System.currentTimeMillis()
        var downloadBps = 0.0
        var uploadBps = 0.0
        if (lastTs > 0) {
            val dt = (now - lastTs) / 1000.0
            if (dt > 0) {
                downloadBps = (rx - lastRx).coerceAtLeast(0) / dt
                uploadBps = (tx - lastTx).coerceAtLeast(0) / dt
            }
        }
        lastRx = rx
        lastTx = tx
        lastTs = now

        val duration = if (sessionStart > 0) (now - sessionStart) else 0L

        return Arguments.createMap().apply {
            putDouble("bytesReceived", rx.toDouble())
            putDouble("bytesSent", tx.toDouble())
            putDouble("packetsReceived", 0.0)
            putDouble("packetsSent", 0.0)
            putDouble("duration", duration.toDouble())
            putDouble("downloadSpeedBps", downloadBps)
            putDouble("uploadSpeedBps", uploadBps)
            putDouble("sessionStartTime", sessionStart.toDouble())
        }
    }

    private fun startStatsLoop() {
        statsJob?.cancel()
        lastRx = 0
        lastTx = 0
        lastTs = 0
        statsJob = scope.launch {
            while (isActive) {
                try {
                    if (backend.getState(tunnel) != Tunnel.State.UP) break
                    val stats = buildStats()
                    withContext(Dispatchers.Main) { sendEvent(EVENT_STATS_UPDATED, stats) }
                } catch (_: Exception) {
                }
                delay(1000)
            }
        }
    }

    // Kill switch, split tunneling and DNS are expressed inside the WireGuard
    // config (AllowedIPs / DNS / excluded apps) rather than via separate calls.
    // Kept as resolved no-ops so existing JS callers don't break.
    @ReactMethod
    fun setKillSwitch(enabled: Boolean, promise: Promise) = promise.resolve(true)

    @ReactMethod
    fun setSplitTunneling(enabled: Boolean, excludedApps: ReadableArray, promise: Promise) =
        promise.resolve(true)

    @ReactMethod
    fun setCustomDns(dnsServers: ReadableArray, promise: Promise) = promise.resolve(true)

    /** Return the user's launchable installed apps (real data for split tunneling). */
    @ReactMethod
    fun getInstalledApps(promise: Promise) {
        try {
            val pm = reactContext.packageManager
            val launcherIntent = Intent(Intent.ACTION_MAIN, null).apply {
                addCategory(Intent.CATEGORY_LAUNCHER)
            }
            val resolveInfos = pm.queryIntentActivities(launcherIntent, 0)
            val seen = HashSet<String>()
            val result = Arguments.createArray()
            for (ri in resolveInfos) {
                val pkg = ri.activityInfo?.packageName ?: continue
                if (pkg == reactContext.packageName) continue
                if (!seen.add(pkg)) continue
                val label = try {
                    ri.loadLabel(pm)?.toString() ?: pkg
                } catch (_: Exception) {
                    pkg
                }
                result.pushMap(Arguments.createMap().apply {
                    putString("packageName", pkg)
                    putString("appName", label)
                })
            }
            promise.resolve(result)
        } catch (e: Exception) {
            promise.reject("APPS_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun addListener(eventName: String) {
        // Required for RN built-in Event Emitter
    }

    @ReactMethod
    fun removeListeners(count: Int) {
        // Required for RN built-in Event Emitter
    }

    private fun emitState(state: String) {
        sendEvent(EVENT_STATE_CHANGED, Arguments.createMap().apply { putString("state", state) })
    }

    private fun sendEvent(eventName: String, params: WritableMap?) {
        reactContext
            .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
            .emit(eventName, params)
    }

    override fun onActivityResult(
        activity: Activity?,
        requestCode: Int,
        resultCode: Int,
        intent: Intent?
    ) {
        if (requestCode != VPN_REQUEST_CODE) return
        val promise = pendingPromise
        val config = pendingConfig
        pendingPromise = null
        pendingConfig = null

        if (resultCode == Activity.RESULT_OK) {
            if (config != null && promise != null) {
                bringTunnelUp(config, promise)
            } else {
                promise?.resolve(true)
            }
        } else {
            promise?.reject("VPN_DENIED", "VPN permission denied by user")
        }
    }

    override fun onNewIntent(intent: Intent?) {
        // Not used
    }
}
