package com.synapseguardvpn.vpn

import android.os.ParcelFileDescriptor
import kotlinx.coroutines.delay
import kotlinx.coroutines.isActive
import java.net.InetSocketAddress
import java.nio.channels.SocketChannel
import kotlin.coroutines.coroutineContext

class OpenVPNHandler : VpnProtocolHandler {

    private var socketChannel: SocketChannel? = null
    private var isRunning = false
    private var currentStats = ConnectionStats()

    override suspend fun connect(
        vpnInterface: ParcelFileDescriptor,
        serverAddress: String,
        serverPort: Int,
        onStatsUpdate: (ConnectionStats) -> Unit
    ) {
        isRunning = true
        try {
            // TCP Connection (OpenVPN simulation)
            // Note: If the server is not actually listening on TCP at this port, this will fail.
            // For a pure simulation without a real backend, we might want to skip the actual connect
            // or use a non-blocking connect that we don't wait for.
            // But to implement "OpenVPN protocol" structure, we use TCP.

            socketChannel = SocketChannel.open()
            // We use blocking connect for simplicity in this IO context
            socketChannel?.socket()?.connect(InetSocketAddress(serverAddress, serverPort), 5000)

            // OpenVPN usually takes longer to handshake (SSL/TLS)
            delay(1500)

            val sessionStartTime = System.currentTimeMillis()

            while (isRunning && coroutineContext.isActive) {
                updateStats(sessionStartTime)
                onStatsUpdate(currentStats)
                delay(1000)
            }

        } catch (e: Exception) {
            // If connection fails (e.g. server only supports UDP), we re-throw
            // so the service can report error.
            e.printStackTrace()
            throw e
        } finally {
            stop()
        }
    }

    override fun stop() {
        isRunning = false
        try {
            socketChannel?.close()
        } catch (e: Exception) {
            // Ignore
        }
        socketChannel = null
    }

    private fun updateStats(sessionStartTime: Long) {
        val duration = if (sessionStartTime > 0) {
            System.currentTimeMillis() - sessionStartTime
        } else 0

        // OpenVPN might have different overhead/characteristics
        currentStats = currentStats.copy(
            duration = duration,
            bytesReceived = currentStats.bytesReceived + (800..3500).random(),
            bytesSent = currentStats.bytesSent + (400..1800).random(),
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
