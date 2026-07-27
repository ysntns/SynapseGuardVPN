# SynapseGuardVPN — WireGuard Server

WireGuard server provisioning for the VPN backend (hosted on DigitalOcean).

## Files
- `setup-wireguard.sh` — one-shot server bootstrap (installs WireGuard, configures NAT,
  enables IP forwarding, brings up `wg0`, creates the first client). Idempotent.
- `add-client.sh` — add another client peer; prints its config + a QR code.

## Provision (automated, from a dev machine with `doctl`)
```bash
doctl auth init                       # paste DO API token
doctl compute droplet create sgvpn \
  --image ubuntu-24-04-x64 --size s-1vcpu-1gb --region fra1 \
  --ssh-keys <fingerprint> --wait
scp server/*.sh root@<DROPLET_IP>:/root/
ssh root@<DROPLET_IP> 'chmod +x /root/*.sh && /root/setup-wireguard.sh phone'
```
The final command prints a client config — import it into the official **WireGuard**
app to verify the server before wiring up the SynapseGuardVPN client.

## Notes
- UDP port `51820` must be open (script opens it via `ufw` if present).
- Server keys live in `/etc/wireguard/` on the droplet; client configs in
  `/etc/wireguard/clients/`. Treat both as secrets.
- The same client config feeds the in-app WireGuard tunnel (see app native module).
