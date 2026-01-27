package com.synapseguardvpn.vpn

import android.os.ParcelFileDescriptor
import kotlinx.coroutines.delay
import kotlinx.coroutines.isActive
import java.net.DatagramChannel
import java.net.InetSocketAddress
import kotlin.coroutines.coroutineContext

class WireGuardHandler : VpnProtocolHandler {

    private var serverChannel: DatagramChannel? = null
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
            // UDP Connection (WireGuard simulation)
            serverChannel = DatagramChannel.open()
            serverChannel?.configureBlocking(false)
            serverChannel?.connect(InetSocketAddress(serverAddress, serverPort))

            // Handshake simulation
            delay(500)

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
            serverChannel?.close()
        } catch (e: Exception) {
            // Ignore
        }
        serverChannel = null
    }

    private fun updateStats(sessionStartTime: Long) {
        val duration = if (sessionStartTime > 0) {
            System.currentTimeMillis() - sessionStartTime
        } else 0

        currentStats = currentStats.copy(
            duration = duration,
            bytesReceived = currentStats.bytesReceived + (1024..4096).random(),
            bytesSent = currentStats.bytesSent + (512..2048).random(),
            packetsReceived = currentStats.packetsReceived + (1..10).random(),
            packetsSent = currentStats.packetsSent + (1..5).random()
        )

        if (duration > 1000) {
            currentStats = currentStats.copy(
                downloadSpeedBps = (currentStats.bytesReceived * 1000 / duration),
                uploadSpeedBps = (currentStats.bytesSent * 1000 / duration)
            )
        }
    }
}
