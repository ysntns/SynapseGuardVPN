#!/usr/bin/env bash
#
# SynapseGuardVPN — WireGuard server bootstrap (Ubuntu 22.04/24.04)
# Idempotent: safe to re-run. Sets up the WG server and creates the first client.
#
# Usage (on the droplet, as root):
#   ./setup-wireguard.sh [CLIENT_NAME]
#
# Prints the client config to stdout at the end (import into the WireGuard app).

set -euo pipefail

WG_DIR=/etc/wireguard
WG_IF=wg0
WG_PORT=51820
WG_SUBNET=10.8.0
SERVER_IP="${WG_SUBNET}.1"
CLIENT_NAME="${1:-phone}"

# --- detect public IP and WAN interface ---
PUBLIC_IP="$(curl -s -4 ifconfig.co || curl -s -4 https://api.ipify.org)"
WAN_IF="$(ip route get 1.1.1.1 | awk '{for(i=1;i<=NF;i++) if($i=="dev"){print $(i+1); exit}}')"
echo ">> Public IP: ${PUBLIC_IP}   WAN interface: ${WAN_IF}" >&2

# --- install wireguard ---
if ! command -v wg >/dev/null 2>&1; then
  echo ">> Installing wireguard..." >&2
  export DEBIAN_FRONTEND=noninteractive
  apt-get update -qq
  apt-get install -y -qq wireguard qrencode iptables >&2
fi

# --- enable IP forwarding (persistent) ---
sysctl -qw net.ipv4.ip_forward=1
grep -q '^net.ipv4.ip_forward=1' /etc/sysctl.conf || echo 'net.ipv4.ip_forward=1' >> /etc/sysctl.conf

umask 077
mkdir -p "${WG_DIR}"

# --- server keys (generate once) ---
if [[ ! -f "${WG_DIR}/server_private.key" ]]; then
  echo ">> Generating server keys..." >&2
  wg genkey | tee "${WG_DIR}/server_private.key" | wg pubkey > "${WG_DIR}/server_public.key"
fi
SERVER_PRIV="$(cat "${WG_DIR}/server_private.key")"
SERVER_PUB="$(cat "${WG_DIR}/server_public.key")"

# --- base server config (create once; peers appended by add-client.sh) ---
if [[ ! -f "${WG_DIR}/${WG_IF}.conf" ]]; then
  echo ">> Writing ${WG_IF}.conf..." >&2
  cat > "${WG_DIR}/${WG_IF}.conf" <<EOF
[Interface]
Address = ${SERVER_IP}/24
ListenPort = ${WG_PORT}
PrivateKey = ${SERVER_PRIV}
PostUp = iptables -A FORWARD -i %i -j ACCEPT; iptables -A FORWARD -o %i -j ACCEPT; iptables -t nat -A POSTROUTING -o ${WAN_IF} -j MASQUERADE
PostDown = iptables -D FORWARD -i %i -j ACCEPT; iptables -D FORWARD -o %i -j ACCEPT; iptables -t nat -D POSTROUTING -o ${WAN_IF} -j MASQUERADE
EOF
fi

# --- open firewall (ufw if present) ---
if command -v ufw >/dev/null 2>&1; then
  ufw allow ${WG_PORT}/udp || true
fi

# --- bring up the interface ---
systemctl enable "wg-quick@${WG_IF}" >/dev/null 2>&1 || true
systemctl restart "wg-quick@${WG_IF}"

# --- create the first client ---
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PUBLIC_IP="${PUBLIC_IP}" "${SCRIPT_DIR}/add-client.sh" "${CLIENT_NAME}"
