# Rrugo

**Rrugo** (from *rrugë* — "road") is a car rental marketplace for Kosovo: renters find and book cars from
local owners and companies; owners list cars, accept requests and track earnings.

## Structure

| Folder | Content |
|---|---|
| `client/` | Website — React 18, TypeScript, Vite, Tailwind, React Query, Leaflet, Stripe |
| `server/` | REST API — Express, MongoDB (Mongoose), Socket.io, JWT, Stripe, Cloudinary, Nodemailer |

The desktop (Electron) and phone (Capacitor) apps live in `Desktop/Rrugo App`.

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
