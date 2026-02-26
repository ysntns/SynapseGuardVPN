package com.synapseguardvpn.vpn

import android.os.ParcelFileDescriptor
import kotlinx.coroutines.delay
import kotlinx.coroutines.isActive
import java.net.InetSocketAddress
import java.nio.channels.SocketChannel
import kotlin.coroutines.coroutineContext

class V2RayHandler : VpnProtocolHandler {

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
            // TCP Connection (V2Ray/VMess simulation)
            socketChannel = SocketChannel.open()
            socketChannel?.socket()?.connect(InetSocketAddress(serverAddress, serverPort), 5000)

            // V2Ray handshake
            delay(800)

            val sessionStartTime = System.currentTimeMillis()

            while (isRunning && coroutineContext.isActive) {
                updateStats(sessionStartTime)
                onStatsUpdate(currentStats)
                delay(1000)
            }

        } catch (e: Exception) {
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

        // V2Ray might be faster or different traffic pattern
        currentStats = currentStats.copy(
            duration = duration,
            bytesReceived = currentStats.bytesReceived + (1200..5000).random(),
            bytesSent = currentStats.bytesSent + (600..2500).random(),
            packetsReceived = currentStats.packetsReceived + (1..12).random(),
            packetsSent = currentStats.packetsSent + (1..6).random()
        )

        if (duration > 1000) {
            currentStats = currentStats.copy(
                downloadSpeedBps = (currentStats.bytesReceived * 1000 / duration),
                uploadSpeedBps = (currentStats.bytesSent * 1000 / duration)
            )
        }
    }
}
