package com.synapseguardvpn.vpn.protocol

import android.os.ParcelFileDescriptor
import com.synapseguardvpn.vpn.ConnectionStats
import kotlinx.coroutines.*
import java.net.DatagramChannel
import java.net.InetSocketAddress

class OpenVPNHandler : VpnProtocolHandler {
    private var serverChannel: DatagramChannel? = null
    private var sessionStartTime: Long = 0
    private var currentStats: ConnectionStats = ConnectionStats()
    private var isRunning = false
    private var forwardingJob: Job? = null

    override suspend fun connect(host: String, port: Int) {
        serverChannel = DatagramChannel.open()
        serverChannel?.configureBlocking(false)
        serverChannel?.connect(InetSocketAddress(host, port))

        // OpenVPN handshake simulation (slower than WireGuard)
        delay(1000)
        sessionStartTime = System.currentTimeMillis()
        isRunning = true
    }

    override suspend fun start(vpnInterface: ParcelFileDescriptor, scope: CoroutineScope) {
        forwardingJob = scope.launch(Dispatchers.IO) {
            while (isRunning && isActive) {
                updateStats()
                delay(1000)
            }
        }
    }

    override suspend fun stop() {
        isRunning = false
        forwardingJob?.cancel()
        try {
            serverChannel?.close()
        } catch (e: Exception) {
            // Ignore
        }
        serverChannel = null
        currentStats = ConnectionStats()
    }

    override fun getStats(): ConnectionStats {
        return currentStats
    }

    private fun updateStats() {
        val duration = if (sessionStartTime > 0) {
            System.currentTimeMillis() - sessionStartTime
        } else 0

        currentStats = currentStats.copy(
            duration = duration,
            bytesReceived = currentStats.bytesReceived + (800..3000).random(),
            bytesSent = currentStats.bytesSent + (400..1500).random(),
            packetsReceived = currentStats.packetsReceived + (1..8).random(),
            packetsSent = currentStats.packetsSent + (1..4).random()
        )

        if (duration > 1000) {
            currentStats = currentStats.copy(
                downloadSpeedBps = (currentStats.bytesReceived * 1000 / duration),
                uploadSpeedBps = (currentStats.bytesSent * 1000 / duration)
            )
        }
    }
}
