package com.synapseguardvpn.vpn

data class ConnectionStats(
    val bytesReceived: Long = 0,
    val bytesSent: Long = 0,
    val packetsReceived: Long = 0,
    val packetsSent: Long = 0,
    val duration: Long = 0,
    val downloadSpeedBps: Long = 0,
    val uploadSpeedBps: Long = 0
)
