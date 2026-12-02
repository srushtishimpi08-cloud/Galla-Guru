# Galla Guru

AI-powered business dashboard and supplier coordination portal for small shopkeepers in India (kirana, clothing, medical, electronics, and general stores).

## Features
- **Multilingual UI & Voice**: Full interface in English, हिंदी, and मराठी with browser speech recognition and speech synthesis.
- **6-Step Passwordless Shopkeeper Onboarding**:
  1. Owner name, validated 10-digit mobile number, and demo OTP check.
  2. Google Maps Places Autocomplete (`AutocompleteSuggestion` & `Place.fetchFields`) + draggable shop pin (`AdvancedMarkerElement`).
  3. Shop type selection (Kirana, Clothing, Medical, Electronics, Other).
  4. **Set Up Your Stock**: Voice speech-to-items (EN/HI/MR/mixed), multi-photo shelf/bill estimation with editable confirmation, and Manual / Starter Item checklists.
  5. Supplier / Wholesaler setup with unique **Invite to Galla Guru** links (`?invite=<token>`) and WhatsApp `wa.me` share drafts.
  6. Confirmation summary before launching the dashboard (supports skipping steps and auto-saved draft progress).
- **Wholesaler / Supplier Portal & Real-Time Sync**:
  - Suppliers open an invite link (`/?invite=<token>` or `/?supplierDemo=1`), enter their name and phone, and connect without heavy signup.
  - Suppliers update order statuses (`Confirmed`, `Dispatched`, `Delivered`, `Delayed` with reasons), dates, or propose partial deliveries & price changes.
  - Real-time updates stream immediately to the Shopkeeper Alerts panel and Delivery Calendar via Server-Sent Events (`/api/realtime/:shopId`) and Firestore `onSnapshot`.
- **Paste-a-Message & Order Chat**:
  - Paste offline WhatsApp/SMS messages (e.g. `"Maal 2 din late aayega"`) and confirm AI-extracted delivery updates before applying.
  - Order-scoped in-app chat between shopkeeper and supplier with quick-reply buttons.
- **Deterministic UPI & Profit Analytics**: CSV statement import, Gemini screenshot/PDF extraction (`responseSchema`), 7×24 busiest-hours heatmap, sales trend chart, and expense/profit tracking.
- **Guru Assistant**: Multilingual Gemini assistant with function calling (`get_sales_summary`, `add_items_from_speech`, `create_order`, `update_delivery_status`, `parse_supplier_message`, etc.) and one-click Undo.
- **Offline Sync & PWA**: Multi-tab Firestore offline persistence + IndexedDB fallback, installable PWA manifest, light/dark mode, and optional 2FA verification.

> **Prototype Notification Note**: Notifications are in-app (plus optional browser push notifications and `wa.me` message drafts) for this prototype; automated SMS and WhatsApp Business API integration is planned as a future step.

## Environment Variables
- `GEMINI_API_KEY` — Server-side Gemini API key (never exposed to browser)
- `VITE_GOOGLE_MAPS_API_KEY` — Google Maps Platform key (Maps JS + Places API New)
- `PORT` — HTTP port (defaults to `3000` locally, injected by Cloud Run in production)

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
