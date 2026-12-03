# Galla Guru (गल्ला गुरू)

> **तुमचा गल्ला, तुमचा गुरू** — Clean, calm AI-powered business dashboard and supplier sync portal for small shopkeepers in India (kirana, clothing, medical, electronics, and general stores).

## Features
- **Multilingual UI & Voice**: Full interface in English, Hinglish, हिंदी, and मराठी with speech recognition and read-aloud support.
- **Dynamic "Puneri Tadka" Store Themes**:
  - **Puneri Kirana** (for Kirana / Grocery stores): Warm *Kesari*, *Haldi* yellow (`#F2A900`), *Kunku* red (`#C1272D`), and *Khata* cream ledger surfaces.
  - **Sleek Paithani** (for Clothing / Saree stores): Royal Peacock Teal (`#0F4C5C`), Paithani Plum/Magenta (`#6B21A8`), and Antique *Zari* Gold (`#D4AF37`).
  - Switchable live via the **Store Theme** selector in the top bar.
- **Passwordless Onboarding & Google Maps Pinning**:
  - Owner name + 10-digit mobile number with on-screen demo verification (`Demo code: 123456`).
  - Google Maps Places Autocomplete (`AutocompleteSuggestion` & `Place.fetchFields`) + draggable store/warehouse pin (`AdvancedMarkerElement`) and manual fallback.
  - Zero-typing **Set Up Your Stock**: Voice speech-to-items, multi-photo/PDF shelf & invoice scan, and Manual / Starter checklists.
- **Decluttered 4-Card Shopkeeper Dashboard**:
  - Greeting header + KPI strip including **Sales protected by Galla Guru this month** (with transparent calculation breakdown).
  - **4 Core Interactive Cards**: Notifications drawer, Inventory & Stock Health, Today's Deliveries (`Arriving Today`, `Postponed / Delayed`, `Preponed / Early`), and direct **Wholesaler Stock Request**.
  - **3-Tip Guru Advice Card** powered by Gemini (`POST /api/guru/tips`).
- **Dual-Sided Wholesaler / Supplier Portal & Live Sync**:
  - Invite links (`/?invite=<token>`), one-tap status updates (`Confirmed`, `Packed`, `Out for Delivery`, `Delayed`), order chat, and real-time Server-Sent Events (`/api/realtime/:shopId`) + Firestore persistence.
- **Detailed Pages**: Dedicated `Sales (UPI)` analytics & 7×24 heatmap, `Inventory` with Bill/Shelf Vision & UPI auto-depletion, `Suppliers & POs`, `Hyperlocal Guru Growth AI`, and `Settings`.

## Important Security & Prototype Notes
- **Demo OTP vs. Real SMS**: For this prototype, phone verification displays an on-screen code (`Demo code: 123456`). Real SMS OTP in production requires **Firebase Phone Authentication** with a Blaze billing plan enabled on your Firebase project.
- **API Keys & Security**:
  - `GEMINI_API_KEY` is used **only on the server** inside Express routes (`/api/*`) and must never be exposed in client bundles or `VITE_*` variables.
  - `VITE_GOOGLE_MAPS_API_KEY` should be restricted in Google Cloud Console by **HTTP referrer** and limited to Maps JavaScript API + Places API (New).

## Environment Variables
- `GEMINI_API_KEY` — Server-side Gemini API key
- `VITE_GOOGLE_MAPS_API_KEY` — Google Maps Platform key (Maps JS + Places API New)
- `PORT` — HTTP port (defaults to `3000` locally, `8080` on Cloud Run)

## Local Development
```bash
npm install
npm run dev
```

## Deploy to Google Cloud Run
```bash
gcloud run deploy galla-guru \
  --source . \
  --region asia-south1 \
  --allow-unauthenticated \
  --set-env-vars "GEMINI_API_KEY=YOUR_GEMINI_API_KEY" \
  --set-build-env-vars "VITE_GOOGLE_MAPS_API_KEY=YOUR_MAPS_API_KEY"
```
