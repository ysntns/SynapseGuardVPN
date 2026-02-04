package com.synapseguardvpn.vpn

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Intent
import android.net.VpnService
import android.os.Build
import android.os.ParcelFileDescriptor
import androidx.core.app.NotificationCompat
import com.synapseguardvpn.MainActivity
import com.synapseguardvpn.R
import com.synapseguardvpn.vpn.protocol.OpenVPNHandler
import com.synapseguardvpn.vpn.protocol.V2RayHandler
import com.synapseguardvpn.vpn.protocol.VpnProtocolHandler
import com.synapseguardvpn.vpn.protocol.WireGuardHandler
import kotlinx.coroutines.*

class VpnConnectionService : VpnService() {

    companion object {
        const val ACTION_CONNECT = "com.synapseguardvpn.CONNECT"
        const val ACTION_DISCONNECT = "com.synapseguardvpn.DISCONNECT"

        const val EXTRA_SERVER_ADDRESS = "server_address"
        const val EXTRA_SERVER_PORT = "server_port"
        const val EXTRA_PROTOCOL = "protocol"

        private const val NOTIFICATION_CHANNEL_ID = "vpn_service_channel"
        private const val NOTIFICATION_ID = 1

        // Connection state
        var currentState: String = "idle"
            private set

        var currentStats: ConnectionStats = ConnectionStats()
            private set

        var killSwitchEnabled: Boolean = true
        var splitTunnelingEnabled: Boolean = false
        var excludedApps: Set<String> = emptySet()
        var customDns: List<String> = listOf("1.1.1.1", "1.0.0.1")
    }

    private var vpnInterface: ParcelFileDescriptor? = null
    private var protocolHandler: VpnProtocolHandler? = null
    private var connectionJob: Job? = null
    private val serviceScope = CoroutineScope(Dispatchers.IO + SupervisorJob())

    private var serverAddress: String = ""
    private var serverPort: Int = 51820
    private var protocol: String = "wireguard"
    private var sessionStartTime: Long = 0

    override fun onCreate() {
        super.onCreate()
        createNotificationChannel()
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        when (intent?.action) {
            ACTION_CONNECT -> {
                serverAddress = intent.getStringExtra(EXTRA_SERVER_ADDRESS) ?: ""
                serverPort = intent.getIntExtra(EXTRA_SERVER_PORT, 51820)
                protocol = intent.getStringExtra(EXTRA_PROTOCOL) ?: "wireguard"
                startVpnConnection()
            }
            ACTION_DISCONNECT -> {
                stopVpnConnection()
            }
        }
        return START_STICKY
    }

    private fun startVpnConnection() {
        currentState = "connecting"

        startForeground(NOTIFICATION_ID, createNotification("Connecting..."))

        connectionJob = serviceScope.launch {
            try {
                // Establish VPN tunnel
                establishTunnel()

                // Initialize protocol handler
                protocolHandler = when (protocol.lowercase()) {
                    "openvpn" -> OpenVPNHandler()
                    "v2ray" -> V2RayHandler()
                    else -> WireGuardHandler()
                }

                // Connect to server
                connectToServer()

                currentState = "connected"
                sessionStartTime = System.currentTimeMillis()

                withContext(Dispatchers.Main) {
                    updateNotification("Connected to VPN")
                }

                // Start packet forwarding
                startPacketForwarding()

                // Monitor stats
                monitorStats()

            } catch (e: Exception) {
                currentState = "error"
                withContext(Dispatchers.Main) {
                    updateNotification("Connection failed: ${e.message}")
                }
            }
        }
    }

    private fun establishTunnel() {
        val builder = Builder()
            .setSession("SynapseGuard VPN")
            .addAddress("10.8.0.2", 24)
            .addRoute("0.0.0.0", 0)
            .setMtu(1400)

        // Add DNS servers
        customDns.forEach { dns ->
            builder.addDnsServer(dns)
        }

        // Kill switch
        if (killSwitchEnabled) {
            builder.setBlocking(true)
        }

        // Split tunneling - exclude apps
        if (splitTunnelingEnabled) {
            excludedApps.forEach { packageName ->
                try {
                    builder.addDisallowedApplication(packageName)
                } catch (e: Exception) {
                    // App might not be installed
                }
            }
        }

        vpnInterface = builder.establish()
    }

    private suspend fun connectToServer() {
        protocolHandler?.connect(serverAddress, serverPort)
    }

    private suspend fun startPacketForwarding() {
        val vpnInterface = this.vpnInterface ?: return
        protocolHandler?.start(vpnInterface, serviceScope)
    }

    private suspend fun monitorStats() {
        while (currentState == "connected" && isActive) {
            currentStats = protocolHandler?.getStats() ?: ConnectionStats()
            delay(1000)
        }
    }

    private fun stopVpnConnection() {
        currentState = "disconnecting"

        connectionJob?.cancel()
        connectionJob = null

        runBlocking {
             protocolHandler?.stop()
        }
        protocolHandler = null

        vpnInterface?.close()
        vpnInterface = null

        currentState = "idle"
        currentStats = ConnectionStats()
        sessionStartTime = 0

        stopForeground(STOP_FOREGROUND_REMOVE)
        stopSelf()
    }

    private fun createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                NOTIFICATION_CHANNEL_ID,
                "VPN Service",
                NotificationManager.IMPORTANCE_LOW
            ).apply {
                description = "Shows VPN connection status"
                setShowBadge(false)
            }

            val notificationManager = getSystemService(NotificationManager::class.java)
            notificationManager.createNotificationChannel(channel)
        }
    }

    private fun createNotification(content: String): Notification {
        val intent = Intent(this, MainActivity::class.java)
        val pendingIntent = PendingIntent.getActivity(
            this, 0, intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        return NotificationCompat.Builder(this, NOTIFICATION_CHANNEL_ID)
            .setContentTitle("SynapseGuard VPN")
            .setContentText(content)
            .setSmallIcon(android.R.drawable.ic_lock_lock)
            .setOngoing(true)
            .setContentIntent(pendingIntent)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .build()
    }

    private fun updateNotification(content: String) {
        val notificationManager = getSystemService(NotificationManager::class.java)
        notificationManager.notify(NOTIFICATION_ID, createNotification(content))
    }

    override fun onDestroy() {
        super.onDestroy()
        connectionJob?.cancel()
        serviceScope.cancel()
        vpnInterface?.close()
        runBlocking {
            protocolHandler?.stop()
        }
    }

    override fun onRevoke() {
        stopVpnConnection()
    }
}
