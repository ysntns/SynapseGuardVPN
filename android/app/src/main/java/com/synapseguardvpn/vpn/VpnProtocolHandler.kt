package com.synapseguardvpn.vpn

import android.os.ParcelFileDescriptor

interface VpnProtocolHandler {
    suspend fun connect(
        vpnInterface: ParcelFileDescriptor,
        serverAddress: String,
        serverPort: Int,
        onStatsUpdate: (ConnectionStats) -> Unit
    )
    fun stop()
}
