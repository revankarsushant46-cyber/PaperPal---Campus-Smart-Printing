# PaperPal — Campus Smart Printing

[![PaperPal CI](https://github.com/revankarsushant46-cyber/PaperPal---Campus-Smart-Printing/actions/workflows/ci.yml/badge.svg)](https://github.com/revankarsushant46-cyber/PaperPal---Campus-Smart-Printing/actions/workflows/ci.yml)
![React 19](https://img.shields.io/badge/React-19-20232a?logo=react&logoColor=61dafb)
![TypeScript](https://img.shields.io/badge/TypeScript-7-3178c6?logo=typescript&logoColor=white)
![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS-v4-0f172a?logo=tailwindcss&logoColor=38bdf8)
![Express](https://img.shields.io/badge/Express-4.21-111827?logo=express&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase-Auth_%26_Firestore-ffca28?logo=firebase&logoColor=000000)

**Skip the 8:45 AM xerox rush.** PaperPal is a full-stack campus printing platform connecting students with nearby print hubs through transparent per-page pricing, document pre-flight checks, escrow-protected UPI checkout, real-time Shop OS streaming, and privacy-first OTP handovers.

> **Prototype & Environment Note:** Payments, UPI escrow settlement, and campus runner dispatch are simulated workflows designed for product validation and demos. Do not process real financial transactions or upload sensitive production documents without replacing simulated gateways with audited providers.

---

## Table of Contents

- [Core Features](#core-features)
  - [Student Portal](#student-portal)
  - [Shop Owner OS](#shop-owner-os)
  - [Escrow, Settlement & OTP Security](#escrow-settlement--otp-security)
  - [Dev Mode vs. Public Mode Isolation](#dev-mode-vs-public-mode-isolation)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [API Reference](#api-reference)
- [Getting Started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [Local Setup](#local-setup)
  - [Environment Variables](#environment-variables)
  - [Firebase Setup](#firebase-setup)
- [Scripts & Testing](#scripts--testing)
- [Project Structure](#project-structure)
- [CI Workflow](#ci-workflow)
- [Production Readiness Checklist](#production-readiness-checklist)
- [License & Alignment](#license--alignment)

---

## Core Features

### Student Portal

- **Smart Shop Discovery & Niche Filtering:** Compare campus print hubs filtered specifically for B&W, Color Laser, Glossy Photo, and Wide Poster printing with real Haversine distance, walk-time estimates, live rates, and ratings.
- **Exact-Decimal Pricing & Bulk Xerox Mode:** Live calculations for single-copy, double-sided, binding (None / Corner / Spiral), privacy cover, and subsidized bulk xerox splits via a single shared pricing engine (`src/utils/pricing.ts`).
- **AI Pre-Flight Checks & Real PDF Canvas Preview:** Inspect page count, layout margins, and potential formatting issues directly on-screen using `pdfjs-dist` and server-side `/api/preflight` (powered by optional Gemini metadata analysis with deterministic fallback checks).
- **1-Click Saved Presets & Trending Specs:** Save weekly assignment or lab-manual configurations and apply top campus specs in one click.
- **Live Order Tracking & Countdown to Leave:** Real-time **Server-Sent Events (SSE)** updates (with 3-second polling fallback) stream order state (`queued` → `printing` → `ready` → `delivered` / `cancelled`) with second-accurate leave-time countdowns and Google Maps walking links.
- **Order Cancellation & Mini Receipts:** Free cancellation while queued (with a confirmation dialog and `₹0 charged · Escrow returned` status). Past orders open a clean mini receipt modal displaying **Delivered** or **Cancelled** status, specs, escrow settlement state, and saved ratings.
- **Post-Order Feedback & Ratings:**
  - When an order completes, students are **automatically redirected to the Home page** with a centered feedback popup featuring a **`×` dismiss button** and `Escape` key support.
  - **Rating-aware tags:** Positive tags appear for 4–5★ ratings; constructive improvement tags appear for 1–3★ ratings. Tags start unselected to prevent bias.
  - **Recent Print Jobs History:** Unreviewed completed orders can be rated directly from the **Past Orders** card or inside its **View Receipt** window, persisting star ratings and comments locally and syncing with Firestore and the backend API.
- **Quick Commerce Hostel Delivery (Preview / Dev):** Multi-print bundling for a flat `₹15` drop fee with live map routing, masked calling/chat dialog, and OTP verification for sensitive documents.

### Shop Owner OS

- **Streamlined Counter-Pickup Queue (No Rack Matrix):** Focused workspace with three core KPIs and clear order classifications:
  - **Standard Print:** One-click automated print → auto-advances to `Ready` → **Confirm Pickup** by customer name or order number.
  - **Bulk Print Orders:** Displays **Master Print** and **Xerox Copies** separately so staff track both parts before counter handover.
  - **Sensitive Documents:** Visually highlighted in the queue; requires **server-side 4-digit OTP verification** before marking delivered.
- **Compulsory UPI Setup on Registration:** Shop onboarding requires registering a valid shop UPI ID to participate in PaperPal Escrow and guarantee payouts.
- **Cash / Offline UPI Escrow Clearing:** Dedicated **Clear Escrow** flow with a confirmation modal explaining the release and requesting the customer's private cash-clear OTP (for self-pickup orders paid offline).
- **Hardware & Availability Controls:** Toggle Accepting Jobs, A3 Plotter availability, and manage shop registration / deletion safely (with demo guardrails).
- **Light & Dark Mode Support:** Complete dark and light theme parity across student and merchant portals, including high-contrast red/white destructive and escrow-clear actions.

### Escrow, Settlement & OTP Security

- **UPI Escrow Hold & Release:**
  - Checkout requires completing **UPI Escrow Setup** before confirming an order.
  - Funds are held in PaperPal Escrow until handover (`₹0` cut if cancelled while queued).
  - Once ready/delivered, students can clear escrow in one click via **Pay Now & Clear Escrow**, pay offline with **Cash / Offline UPI** (pickup only), or allow automatic settlement **24 hours after completion**.
- **Strict OTP Privacy:**
  - Standard counter pickups use **order number or name only** (no unnecessary OTPs).
  - **4-digit CSPRNG OTPs** are generated strictly for **Sensitive Documents** (blind tamper-evident sleeves; shared with rider for Quick Commerce delivery) and **Cash / Offline UPI Escrow Clearing**.
  - Private student OTPs are **redacted** on shop-facing API responses (`redactOrderOtpsForShop`), and SSE/polling patches never overwrite client-held private OTPs. Verification happens server-side via `/api/orders/:id/verify-otp` and `/api/orders/:id/clear-escrow-cash`.

### Dev Mode vs. Public Mode Isolation

- **Environment Resolution (`src/utils/envConfig.ts`):** Automatically detects `production` on shared preview hosts (`ais-pre-*`) or when `VITE_APP_MODE="production"`, and `dev` on `localhost` / `ais-dev-*`.
- **Isolated Demo Data:**
  - **Dev Mode:** Shows a single **Demo Student Account** option. Orders placed by demo students appear live in the **Dev Demo Shop OS** (which starts empty with no seeded sample orders).
  - **Public Mode:** Hides dev demo shortcuts and keeps **Demo Shop OS** isolated with static sample orders so individual visitors' orders never leak across sessions.
  - **Public Payment Simulation:** Orders auto-advance through `Queued` → `Printing` → **`Ready for Pickup`**, then **pause and wait** until the user clicks **Pay Now & Clear Escrow** or **Paid Cash / Offline UPI at Shop** to complete the order, redirect home, and open the feedback modal.

---

## Architecture

```
┌───────────────────────────────────────────────────────────────────┐
│  React 19 + TypeScript + Vite SPA (Tailwind CSS v4 + Motion)      │
│  ├── Student Portal (Home, Search, Upload/PDF, Preview, Payment)  │
│  ├── PrintJobsModal (Ongoing + Past Orders, Receipts & Ratings)   │
│  ├── PostOrderRatingModal (Home popup + History overlay)          │
│  ├── ShopOwnerDashboard (Live Queue, Bulk Split, OTP & Escrow)    │
│  └── Firebase Client SDK (Google Auth + Firestore Sync)           │
└───────────────────────────────┬───────────────────────────────────┘
                                │ REST + SSE (/api/orders/:id/stream)
┌───────────────────────────────▼───────────────────────────────────┐
│  Express 4 Server (server.ts — mounts Vite middleware in dev)     │
│  ├── Auth & OTP (server/otpService.ts, server/accountStore.ts)    │
│  ├── Transactional Email (server/emailSender.ts: Encharge/Gmail/  │
│  │                        Resend/Brevo SMTP fallback)             │
│  ├── Preflight Analysis (/api/preflight + optional Gemini API)    │
│  ├── Order & Escrow Store (OTP redaction, SSE broadcaster)        │
│  └── Shop Registry, Reviews & Settlement Summary                  │
└───────────────────────────────────────────────────────────────────┘
```

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, TypeScript 7, Vite 8, Tailwind CSS v4, Motion (`motion`), Lucide Icons |
| **PDF & Mapping** | `pdfjs-dist` (client-side PDF rendering), Haversine distance utility, Google Maps web links |
| **Backend** | Express 4, `tsx` (dev runner), Node.js 22+, Server-Sent Events (SSE) |
| **AI (Optional)** | `@google/genai` (server-side metadata preflight analysis) |
| **Auth & Storage** | Firebase Authentication (Google Sign-In), Cloud Firestore, HMAC-signed HttpOnly cookie sessions, scoped `localStorage` cache |
| **Email OTP** | `nodemailer` with multi-provider fallback (Encharge, Gmail SMTP, Resend, Brevo SMTP) |
| **Testing & CI** | Node built-in test runner (`node:test`), `tsc --noEmit`, GitHub Actions CI |

---

## API Reference

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Service health check |
| `GET` | `/api/auth/status` | Auth configuration & provider status |
| `POST` | `/api/auth/otp/send` | Send email or SMS verification OTP |
| `POST` | `/api/auth/otp/verify` | Verify OTP code and return signed receipt |
| `POST` | `/api/auth/check` | Check account existence by email or phone |
| `POST` | `/api/auth/register` | Register a Student or Shop Owner account |
| `POST` | `/api/auth/login` | Sign in with verified OTP / credentials |
| `GET` | `/api/auth/me` | Restore active 14-day HttpOnly session |
| `POST` | `/api/auth/logout` | Clear session cookie |
| `POST` | `/api/auth/account/delete` | Delete current account |
| `POST` | `/api/support/ticket` | Submit customer support request |
| `POST` | `/api/preflight` | Run metadata-based document pre-flight check (optional Gemini) |
| `GET` | `/api/orders` | List orders (OTPs redacted for shop scope) |
| `GET` | `/api/orders/:id` | Fetch single order status (redacted) |
| `GET` | `/api/orders/:id/stream` | SSE real-time stream of status, bulk progress & escrow updates |
| `POST` | `/api/orders` | Create a new print order in escrow |
| `PATCH` | `/api/orders/:id` | Update status, bulk progress, delivery method, or escrow state |
| `POST` | `/api/orders/:id/verify-otp` | Server-side verification for Sensitive Doc OTP handover |
| `POST` | `/api/orders/:id/clear-escrow-cash` | Verify cash-clear OTP and release escrow for offline pickup payment |
| `GET` | `/api/shops` | Fetch registered campus print shops |
| `POST` | `/api/shops` | Register a new print shop (requires UPI ID for escrow) |
| `GET` | `/api/shops/:id/reviews` | Fetch submitted reviews for a shop |
| `POST` | `/api/shops/:id/reviews` | Submit clamped 1–5★ review, tags, and comment |
| `GET` | `/api/settlement-summary` | Compute escrow held, cleared, refunded & payout totals |

---

## Getting Started

### Prerequisites

- **Node.js 22+**
- **Bun** (for locked installs via `bun.lock`) or **npm**

### Local Setup

```bash
git clone https://github.com/revankarsushant46-cyber/PaperPal---Campus-Smart-Printing.git
cd PaperPal---Campus-Smart-Printing
bun install --frozen-lockfile
cp .env.example .env
bun run dev
```

Open **http://localhost:3000** in your browser.

### Environment Variables

Copy `.env.example` to `.env` and configure only the providers you need. Never commit secrets.

| Variable | Required | Purpose |
| --- | --- | --- |
| `GEMINI_API_KEY` | Optional | Enables server-side Gemini AI pre-flight analysis (falls back cleanly when unset) |
| `APP_URL` | Optional | Public service URL for links and API references |
| `VITE_APP_MODE` | Optional | `"dev"` enables demo shortcuts; `"production"` hides demo accounts and enforces strict isolation |
| `OTP_SECRET` | Recommended | Server-side HMAC secret for signing OTP receipts and sessions |
| `OTP_FROM_EMAIL` | Optional | Sender email address for verification codes |
| `ENCHARGE_API_KEY` | Optional | Email provider option 1 (Encharge API) |
| `GMAIL_USER` / `GMAIL_APP_PASSWORD` | Optional | Email provider option 2 (Gmail SMTP with App Password) |
| `OTP_EMAIL_API_KEY` | Optional | Email provider option 3 (Resend API) |
| `BREVO_SMTP_HOST` / `PORT` / `USER` / `KEY` / `FROM_EMAIL` | Optional | Automatic SMTP fallback when primary provider fails or hits quota |
| `OTP_SMS_API_KEY` | Optional | Server-side SMS OTP provider key |
| `PORT` | Optional | Overrides default Express port (`3000`) |

### Firebase Setup

For persistent Google Sign-In, saved presets, reviews, and cross-device order sync:

1. Create a test Firebase project and Firestore database (avoid pointing local experiments at production data).
2. Update `firebase-applet-config.json` with your test project's client configuration.
3. Enable **Google Sign-In** in Firebase Authentication and add your authorized domains (`localhost`).
4. Review and deploy `firestore.rules` before testing.

---

## Scripts & Testing

| Command | Description |
| --- | --- |
| `bun run dev` / `npm run dev` | Start Express + Vite dev server on port 3000 (`tsx server.ts`) |
| `bun run build` / `npm run build` | Build production frontend bundle (`vite build`) |
| `bun run start` / `npm start` | Run server entry point (`node server.ts`) |
| `bun run lint` / `npm run lint` | Type-check the entire codebase (`tsc --noEmit`) |
| `npm test` | Run repository unit tests (`tests/*.test.mjs` & `src/utils/documentPreviewModel.test.ts`) |

To run all TypeScript utility tests as well:

```bash
npx --yes tsx --test src/utils/*.test.ts
```

---

## Project Structure

```text
.
├── .github/workflows/ci.yml      # GitHub Actions CI (tests, type-check, build)
├── server.ts                     # Express server, REST API, SSE streams, Vite middleware
├── server/                       # Backend services & unit tests
│   ├── accountStore.ts           # Account & session persistence helpers
│   ├── emailSender.ts            # Multi-provider SMTP / API email sender
│   └── otpService.ts             # HMAC-signed OTP generation & verification
├── src/
│   ├── App.tsx                   # App shell, routing, SSE subscription, Home feedback modal
│   ├── firebase.ts               # Firebase Auth & Firestore client initialization
│   ├── data/                     # Campus shop catalog & niche specialties
│   ├── services/                 # Firestore service layer
│   ├── types/                    # Shared TypeScript interfaces
│   ├── utils/                    # Pure, unit-tested domain logic
│   │   ├── distance.ts           # Haversine distance & walk-time calculations
│   │   ├── documentPreviewModel.ts
│   │   ├── envConfig.ts          # Dev vs. Production mode resolution
│   │   ├── escrow.ts             # CSPRNG OTP, escrow labels, redaction & order classifiers
│   │   ├── feedback.ts           # Rating clamping, rating-aware tags, popup guards
│   │   ├── pricing.ts            # Exact-decimal print & bulk xerox calculator
│   │   ├── printOptions.ts       # Option formatting & summaries
│   │   ├── trendingPresets.ts    # Weekly trending campus specs
│   │   ├── upiLinks.ts           # UPI deep-link & QR URL builders
│   │   └── userOrdersStorage.ts  # Scoped per-user local order cache & merging
│   └── components/               # 40+ modular UI views & dialogs
│       ├── HeroPreferencesCard.tsx
│       ├── PaymentView.tsx       # Escrow checkout, fulfillment choice & live pickup tracker
│       ├── PostOrderRatingModal.tsx
│       ├── PrintJobsModal.tsx    # Ongoing/Past Orders, mini receipt & inline rating overlay
│       ├── PrintPreviewView.tsx  # Real PDF canvas proofing
│       ├── QuickCommerceLiveTrackingView.tsx
│       ├── RegisterShopPage.tsx  # Shop onboarding with mandatory UPI ID
│       ├── ShopOwnerDashboard.tsx# Shop OS queue, bulk split, OTP & Clear Escrow
│       └── UploadPreFlightView.tsx
├── tests/                        # Offline .mjs unit test suites
├── firestore.rules               # Firestore security rules
├── firebase-blueprint.json       # Firestore schema blueprint
└── .env.example                  # Environment variable template
```

---

## CI Workflow

Every push and pull request targeting `main`, `develop`, or `qa/**` runs `.github/workflows/ci.yml`:

1. Installs Node.js 22 and runs offline unit tests (`npm test`).
2. Installs locked dependencies (`bun install --frozen-lockfile`).
3. Type-checks with TypeScript (`bun run lint`).
4. Builds the production bundle (`bun run build`).

---

## Production Readiness Checklist

Before running PaperPal with real students, shops, or funds:

- [ ] Replace simulated escrow, checkout, and 24-hour settlement logic with an audited payment gateway supporting verified escrow/split settlements and webhooks.
- [ ] Enforce authentication, role checks, and strict student/shop ownership authorization on every Express route and Firestore rule.
- [ ] Replace in-memory order/review stores with transactional database persistence.
- [ ] Implement server-side PDF/file validation, encrypted temporary storage, and automated post-print file deletion policies.
- [ ] Remove development/demo fixtures and verify live email/SMS OTP delivery providers with rate limiting.

---

## License & Alignment

Built for students and local campus print operators by the PaperPal Campus Team.  
Designed in alignment with **UN SDGs 8, 9, 11 & 12** (decent work & economic growth for local shops, campus innovation, sustainable cities, and responsible paper consumption).

*SPDX-License-Identifier: Apache-2.0*
