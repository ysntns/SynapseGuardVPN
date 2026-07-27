#!/usr/bin/env bash
#
# Add a WireGuard client peer and print its config.
# Usage (on the droplet, as root):  ./add-client.sh CLIENT_NAME
#
# Assigns the next free 10.8.0.x address, appends a [Peer] to wg0.conf,
# hot-reloads the interface, and prints the client config + a QR code.

set -euo pipefail

WG_DIR=/etc/wireguard
WG_IF=wg0
WG_PORT=51820
WG_SUBNET=10.8.0
CLIENT_NAME="${1:?usage: add-client.sh CLIENT_NAME}"
CLIENTS_DIR="${WG_DIR}/clients"
mkdir -p "${CLIENTS_DIR}"
umask 077

SERVER_PUB="$(cat "${WG_DIR}/server_public.key")"
PUBLIC_IP="${PUBLIC_IP:-$(curl -s -4 ifconfig.co)}"

# --- pick next free IP (.2 .. .254) ---
used_octets="$(grep -oE "${WG_SUBNET}\.[0-9]+" "${WG_DIR}/${WG_IF}.conf" | sed -E "s/.*\.([0-9]+)/\1/" | sort -n)"
client_octet=2
while echo "${used_octets}" | grep -qx "${client_octet}"; do
  client_octet=$((client_octet + 1))
done
CLIENT_IP="${WG_SUBNET}.${client_octet}"

# --- client keys + preshared key ---
CLIENT_PRIV="$(wg genkey)"
CLIENT_PUB="$(echo "${CLIENT_PRIV}" | wg pubkey)"
PSK="$(wg genpsk)"

# --- append peer to server config + live interface ---
cat >> "${WG_DIR}/${WG_IF}.conf" <<EOF

# ${CLIENT_NAME}
[Peer]
PublicKey = ${CLIENT_PUB}
PresharedKey = ${PSK}
AllowedIPs = ${CLIENT_IP}/32
EOF

wg set "${WG_IF}" peer "${CLIENT_PUB}" preshared-key <(echo "${PSK}") allowed-ips "${CLIENT_IP}/32"

# --- write + emit client config ---
CONF="${CLIENTS_DIR}/${CLIENT_NAME}.conf"
cat > "${CONF}" <<EOF
[Interface]
PrivateKey = ${CLIENT_PRIV}
Address = ${CLIENT_IP}/32
DNS = 1.1.1.1

[Peer]
PublicKey = ${SERVER_PUB}
PresharedKey = ${PSK}
Endpoint = ${PUBLIC_IP}:${WG_PORT}
AllowedIPs = 0.0.0.0/0, ::/0
PersistentKeepalive = 25
EOF

echo "===== CLIENT CONFIG (${CLIENT_NAME}) =====" >&2
cat "${CONF}"
echo "===== QR (scan with WireGuard app) =====" >&2
qrencode -t ansiutf8 < "${CONF}" >&2 || true
