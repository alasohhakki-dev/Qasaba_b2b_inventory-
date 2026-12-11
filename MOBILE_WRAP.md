# قَصَبة | Qasaba — PWA, Google Play and App Store

Qasaba is a server-rendered Next.js app backed by PostgreSQL, so the store apps are thin
shells that load your deployed HTTPS site. One codebase, one database, three ways in:
browser, installed PWA, store app.

## 0. Before anything else

1. Deploy to your own HTTPS domain (`npm run build && npm run start` behind a proxy, or any Node host) with a PostgreSQL database.
2. Set production environment variables:

   | Variable | Purpose | Default |
   | --- | --- | --- |
   | `DATABASE_URL` | PostgreSQL connection string | — |
   | `ADMIN_PIN` | PIN to return from STAFF to ADMIN mode | `0000` |
   | `MASTER_ADMIN_PIN` | PIN for `/admin/subscription` | `123456` |
   | `SUPPORT_WHATSAPP` | Renewal WhatsApp number used when the database is first seeded | `963900000000` |

   Change both PINs before handing the app to a customer. The seeded customer phone
   numbers (`0900 000 1xx`) are placeholders — replace them with real numbers.
3. Apply the schema once: `npx drizzle-kit push`. Demo data is inserted on first launch if the database is empty.

## 1. PWA (already done)

- Manifest: `/manifest.webmanifest` (`src/app/manifest.ts`) — Arabic, RTL, standalone, shortcuts.
- Icons: `public/icons/` (192, 512, maskable 512, Apple 180, store listing 1024, SVG).
- Service worker: `public/sw.js` — caches static assets, never caches data pages (balances, stock and role-specific figures always come from the server) and shows `public/offline.html` without a connection. Writes are never queued offline.
- Install prompt: Settings → «التطبيق على الهاتف» (Chrome/Edge/Android button, Safari instructions).
- Safe-area insets, `viewport-fit=cover` and 16px inputs are handled for notched phones and WebViews.

Check with Chrome DevTools → Application → Manifest, or Lighthouse.

## 2. Google Play — Trusted Web Activity (recommended)

A TWA runs the real Chrome engine full-screen, so the PWA behaves exactly as tested.

**Option A — PWABuilder (no tooling):** open <https://www.pwabuilder.com>, enter your URL, choose
*Package for stores → Android*, download the signed `.aab` and the generated `assetlinks.json`.

**Option B — Bubblewrap CLI:**

```bash
npm i -g @bubblewrap/cli
bubblewrap init --manifest https://YOUR-DOMAIN/manifest.webmanifest   # package id e.g. com.qasaba.app
bubblewrap build                                                       # produces app-release-bundle.aab
```

Then, for either option:

1. Create `public/.well-known/assetlinks.json` with the package id and SHA-256 signing
   fingerprint printed by the tool (use the Play App Signing fingerprint once uploaded),
   and redeploy. Without it the app shows a browser address bar.
2. Upload the `.aab` in Play Console. Use `public/icons/store-1024.png` as the base for the 512px listing icon.

## 3. App Store (and optional Android) — Capacitor shell

`capacitor.config.json` and `mobile-shell/` are included. The shell loads your live site
inside WKWebView / Android WebView.

```bash
npm i @capacitor/core @capacitor/ios @capacitor/android
npm i -D @capacitor/cli
# edit capacitor.config.json → set server.url to https://YOUR-DOMAIN
npx cap add ios        # needs macOS + Xcode
npx cap add android    # optional alternative to the TWA
npx cap sync
npx cap open ios       # set signing team, app icon (store-1024.png), then Archive → App Store Connect
```

Things to know before submitting to Apple:

- **Guideline 4.2 (minimum functionality):** Apple may reject apps that are only a wrapped
  website. Adding a native capability (push notifications, barcode scanning for stock
  intake, share sheet for statements) through Capacitor plugins makes approval far more likely.
- `server.url` is officially meant for live-reload during development. It works in production
  shells, but there is no offline bundle: `mobile-shell/index.html` is only the fallback shown
  if the site cannot be reached.
- `wa.me` and `tel:` links open in the system handlers; no extra configuration is needed.
- The role cookie is issued as `SameSite=None; Secure` over HTTPS, so it works inside WebViews.

## 4. Release checklist

- [ ] Custom `ADMIN_PIN` and `MASTER_ADMIN_PIN` set
- [ ] Real support WhatsApp number saved in `/admin/subscription`
- [ ] Demo customers/products replaced with real data
- [ ] `assetlinks.json` deployed (Android TWA)
- [ ] Privacy policy URL ready for both store listings
