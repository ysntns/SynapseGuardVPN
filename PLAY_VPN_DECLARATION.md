# Google Play — VPN hizmeti Beyanı (SynapseGuard VPN)

Package: `com.synapseguardvpn` · Bundle 3 (1.0.2) · Tracks: Production + Open testing
Routing ID (rejection ref): ZLFS · Reddedildi 9 Tem 2026, itiraz da reddedildi 15 Tem 2026

> **GERÇEK FORM YOLU (doğrulandı):** Play Console → İzleyin ve geliştirin →
> Politika ve programlar → **Uygulama İçeriği → VPN hizmeti** → "Beyanı başlat".
> Form 5 alandan oluşuyor (aşağıda). Sağ altta **Kaydet** ile kaydet.

## FORMDAKİ 5 ALAN — DOĞRU CEVAPLAR
| Alan | Cevap |
|------|-------|
| 1. Temel amaç — "Temel işlevi VPN sağlamak mı?" | **Evet** |
| 2. Genel VPN hizmeti — "Doğrudan genel VPN hizmeti sunuyor mu?" | **Evet** |
| 3. Video talimatları — ≤90 sn video linki | **YouTube URL** (açılış + Bağlan/VPN kullanımı) |
| 4. Veri toplama — "Kişisel/hassas veri topluyor mu?" | **Hayır** |
| 5. Para kazanma — "Başka uygulamaların trafiğini yönlendirir/manipüle eder mi?" | **Hayır** |

Video: foreground-service beyanı için çekilen demo, uygulama açılışı + "Bağlan"la
tünel kurulmasını gösteriyorsa aynısını buraya koy. Kaydet → Yayın özeti → Send for review.

---
## (Referans) İnceleyiciye anlatım metni — video seslendirmesi / açıklaması için

---

## 1. Does your app use VpnService? / Uygulaman VpnService kullanıyor mu?
**YES / EVET**

## 2. Is providing a VPN the core functionality of your app?
## VPN sağlamak uygulamanın temel işlevi mi?
**YES — VPN is the core purpose of the app. / EVET — uygulamanın ana amacı VPN.**

---

## 3. Describe how your app uses VpnService (main free-text field)
## VpnService'i nasıl kullandığını açıkla (ana serbest metin alanı)

**EN (paste this):**
```
SynapseGuard VPN is a consumer VPN client whose core and primary purpose is to
establish an encrypted VPN tunnel for the user. When the user taps "Connect", the
app uses Android's VpnService to route the device's network traffic through a secure
WireGuard tunnel to our own VPN server, protecting the user's connection on untrusted
networks (e.g. public Wi-Fi).

- Protocol: WireGuard (via the official com.wireguard.android tunnel library / GoBackend).
- The VPN is only ever started as a direct result of an explicit user action inside the
  app, and Android's standard system VPN consent dialog is shown before any tunnel is
  established.
- The user can disconnect at any time from within the app or the system notification.
- We provide an optional split-tunneling feature that lets the user choose which
  installed apps are included in or excluded from the tunnel. To do this we only read
  the list of launchable apps via the <queries> element; we do NOT request
  QUERY_ALL_PACKAGES.
- VpnService is NOT used to collect, monitor, or redirect user traffic to third parties,
  is NOT used for advertising or analytics, and does NOT manipulate ads or interfere with
  other apps' functionality. Traffic simply passes through the encrypted tunnel to the
  VPN server the user selected.
- A foreground service (foregroundServiceType="specialUse", subtype "vpn") keeps the
  tunnel reliably alive while connected, with a persistent notification.
```

**TR (özet — sadece senin için, forma koyma):**
Uygulamanın ana amacı kullanıcıya şifreli VPN tüneli sağlamak. Kullanıcı "Bağlan" deyince
WireGuard ile cihaz trafiği kendi sunucumuza tünellenir. Sistem VPN izin diyaloğu gösterilir,
kullanıcı istediğinde kesebilir. Split tunneling opsiyonel. Trafiği 3. taraflara aktarmıyoruz,
reklam/analitik için kullanmıyoruz.

---

## 4. Which of the following describes your app's use? (checkboxes)
## Aşağıdakilerden hangisi uygulamana uyuyor? (işaretle)

- [x] **App provides a VPN as its core functionality** (kullanıcıya VPN sunar — ana işlev)
- [x] **App uses per-app / split tunneling controlled by the user** (kullanıcı hangi
      uygulamaların tünelden geçeceğini seçebilir)
- [ ] App uses VpnService for a non-VPN purpose (❌ işaretleme — bize uymuyor)
- [ ] App monitors/filters/collects traffic (❌ işaretleme)

> Not: Formun tam kelimeleri sürüme göre değişebilir. Mantık: "VPN core functionality" +
> "user-controlled split tunneling" işaretlenir; "traffic monitoring / third-party sharing /
> non-VPN use" **işaretlenmez**.

---

## 5. Does your app share user data with third parties (via the VPN)?
## VPN üzerinden kullanıcı verisini 3. taraflarla paylaşıyor mu?
**NO / HAYIR.**
(AdMob reklamları ayrı bir mesele; onu Data Safety + ads declaration bölümünde zaten
beyan ettin. VPN tüneli reklam/veri toplama için kullanılmıyor.)

---

## 6. Privacy policy URL (aynısını gir)
```
https://cerebrai-vortx.com/legal/apps-privacy-policy
```

---

## Gönderim sırası (checklist)
1. Formdaki **her** alanı yukarıdaki metinlerle doldur — hiçbir alanı boş bırakma.
2. Kaydet.
3. **Publishing overview → "Send for review"** — değişiklikler otomatik incelemeye gitmez,
   bu butona basman gerekiyor.
4. Aynı beyan Production **ve** Open testing için geçerli (ikisinde de bundle 3 var);
   Google beyanı uygulama düzeyinde değerlendirir, ayrı ayrı doldurman gerekmez.

## ⚠️ Gönderimden önce
Beyanla gerçek davranış uyuşmalı: inceleyici "Bağlan" dediğinde VPN gerçekten kurulup
trafik akmalı. WireGuard client tarafı entegre edildi ama cihazda henüz doğrulanmadı —
mümkünse önce gerçek cihazda bağlantıyı test et.
