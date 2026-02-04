package com.synapseguardvpn.vpn.protocol

import android.os.ParcelFileDescriptor
import com.synapseguardvpn.vpn.ConnectionStats
import kotlinx.coroutines.CoroutineScope

interface VpnProtocolHandler {
    suspend fun connect(host: String, port: Int)
    suspend fun start(vpnInterface: ParcelFileDescriptor, scope: CoroutineScope)
    suspend fun stop()
    fun getStats(): ConnectionStats
}
