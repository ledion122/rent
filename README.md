# Rrugo

**Rrugo** (from *rrugë* — "road") is a car rental marketplace for Kosovo: renters find and book cars from
local owners and companies; owners list cars, accept requests and track earnings.

## Structure

| Folder | Content |
|---|---|
| `client/` | Website — React 18, TypeScript, Vite, Tailwind, React Query, Leaflet, Stripe |
| `server/` | REST API — Express, MongoDB (Mongoose), Socket.io, JWT, Stripe, Cloudinary, Nodemailer |
| `desktop/` | Desktop app for Windows and macOS — Electron wrapping the `client/` build |

The phone apps (Capacitor, Android and iOS) live in `Desktop/Rrugo App`. On iPhone the website installs
to the home screen (Safari → Share → Add to Home Screen) and runs full screen like an app.

## Releasing the desktop apps

Push a tag such as `v1.0.1` (or run **Desktop release** from the Actions tab). GitHub Actions builds
`Rrugo-Setup.exe`, `Rrugo-Portable.exe`, `Rrugo-mac-arm64.dmg` and `Rrugo-mac-x64.dmg` on Windows and
macOS runners and publishes them, with `Rrugo.apk`, as the latest release. The `/download` page links to
`releases/latest/download/<file>`. The macOS build is not notarized: the first launch needs right-click → Open.

```powershell
cd desktop; npm install; npm start          # run the desktop app from a fresh website build
```

## Running locally

```powershell
cd server; npm install; npm run dev     # API on http://localhost:5000
```

```powershell
cd client; npm install; npm run dev     # Website on http://localhost:5173
```

The server reads `server/.env` (MongoDB, JWT, SMTP, Stripe, Cloudinary). The client reads `VITE_API_URL`
and `VITE_STRIPE_PUBLISHABLE_KEY`.

## Features

- Search by city, dates, category, price, transmission, fuel and seats; list and map views
- Booking requests with live price, discounts, card (Stripe) or cash payment
- Renter and owner dashboards, reviews, real-time notifications
- Admin panel (users, vehicles, businesses, analytics)
- Albanian / English
- Responsive from 320 px phones to 4K screens, with an app-style bottom bar on phones and notch support
- Installable as a web app (PWA manifest and icons), SEO and social sharing tags
- Help centre with FAQ, terms of service and privacy policy pages
- Pages load on demand (code splitting), error screen instead of a blank page, offline notice
