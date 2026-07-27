import type {VpnServer} from '../types/vpn';

/**
 * VPN server list — REAL servers only.
 *
 * Every entry carries a working WireGuard config and actually connects (each
 * client key pair is registered as a peer on its DigitalOcean droplet). No
 * placeholder/demo locations.
 *
 * Gating: `isPremium: false` locations are usable on the free (ad-supported)
 * tier; `isPremium: true` locations require a subscription.
 *
 * SECURITY NOTE: embedding client private keys in the bundle is acceptable for
 * a shared/test deployment. For production, fetch per-user configs from an
 * authenticated API instead of shipping keys in the APK.
 */

const FRANKFURT_CONFIG = `[Interface]
PrivateKey = 4BlkrMHRY5ASA2arbIkUJYZCms17jSJKslBFFAX7TEI=
Address = 10.8.0.3/32
DNS = 1.1.1.1

[Peer]
PublicKey = 75UQYup7s/8ZQa28BLx+o5YAdgp1WPcktg42CYgTl3o=
PresharedKey = QZiO0ekt9MlAZ1ETrj2AgGt55fbmlt2aebyh8jdBjcQ=
Endpoint = 134.122.89.58:51820
AllowedIPs = 0.0.0.0/0, ::/0
PersistentKeepalive = 25
`;

const NEWYORK_CONFIG = `[Interface]
PrivateKey = MMdahHdmZaj/VyDNOVRd3uTojui+zdTg/Cj+4rH+KFs=
Address = 10.8.0.2/32
DNS = 1.1.1.1

[Peer]
PublicKey = wj+V3v0rJMC21nMgEVQqhaMLbRucwfEyW6xqf4Hqn38=
PresharedKey = jgSm167sae4+XD2snzVpF9lkraJTGf7mWAyiN/eKwBw=
Endpoint = 138.197.87.29:51820
AllowedIPs = 0.0.0.0/0, ::/0
PersistentKeepalive = 25
`;

const AMSTERDAM_CONFIG = `[Interface]
PrivateKey = CJnvy1h1qTd7tl3XY9rxTyvz0X9pfLzADJXe9GnQCUg=
Address = 10.8.0.2/32
DNS = 1.1.1.1

[Peer]
PublicKey = f5sQRTV6u3SsK3WeTCIR1GcbA51XHxiKuE/jJAi4tic=
PresharedKey = QQ+bd7wWf3iAPZ9ZroZN3nWAs5hrY8tsYbhA5is0EJg=
Endpoint = 209.38.107.219:51820
AllowedIPs = 0.0.0.0/0, ::/0
PersistentKeepalive = 25
`;

const SINGAPORE_CONFIG = `[Interface]
PrivateKey = GK3tSKSGytBRHLcR9N0TcKgLA5mqRPBl4MX6fD7Wzl4=
Address = 10.8.0.2/32
DNS = 1.1.1.1

[Peer]
PublicKey = 9G9Kal3oxxNrT82v7MHhLvcW4pwikqygzK1AFgh25A0=
PresharedKey = BdDxPiWShERVUrk5m23MP+HYZX7YUn+vAVZQbAVxUks=
Endpoint = 152.42.194.235:51820
AllowedIPs = 0.0.0.0/0, ::/0
PersistentKeepalive = 25
`;

export const SERVERS: VpnServer[] = [
  {
    id: 'sg-fra-1',
    name: 'Germany',
    country: 'Germany',
    countryCode: 'DE',
    city: 'Frankfurt',
    ipAddress: '134.122.89.58',
    port: 51820,
    protocol: 'wireguard',
    latency: 25,
    load: 12,
    isPremium: false,
    flag: '🇩🇪',
    wireguardConfig: FRANKFURT_CONFIG,
  },
  {
    id: 'sg-us-1',
    name: 'United States',
    country: 'United States',
    countryCode: 'US',
    city: 'New York',
    ipAddress: '138.197.87.29',
    port: 51820,
    protocol: 'wireguard',
    latency: 95,
    load: 20,
    isPremium: true,
    flag: '🇺🇸',
    wireguardConfig: NEWYORK_CONFIG,
  },
  {
    id: 'sg-nl-1',
    name: 'Netherlands',
    country: 'Netherlands',
    countryCode: 'NL',
    city: 'Amsterdam',
    ipAddress: '209.38.107.219',
    port: 51820,
    protocol: 'wireguard',
    latency: 30,
    load: 18,
    isPremium: true,
    flag: '🇳🇱',
    wireguardConfig: AMSTERDAM_CONFIG,
  },
  {
    id: 'sg-sg-1',
    name: 'Singapore',
    country: 'Singapore',
    countryCode: 'SG',
    city: 'Singapore',
    ipAddress: '152.42.194.235',
    port: 51820,
    protocol: 'wireguard',
    latency: 120,
    load: 15,
    isPremium: true,
    flag: '🇸🇬',
    wireguardConfig: SINGAPORE_CONFIG,
  },
];

export const DEFAULT_SERVER = SERVERS[0];
