# CrowdLens

**Know Before You Go.**

CrowdLens is a community-powered crowd intelligence mobile application built with **React Native (Expo SDK 58)**, **Node.js / Express**, **MongoDB Atlas**, and **Socket.io**. Users can discover nearby places, inspect live crowd status, submit 10-second crowd updates, view hourly historical patterns and estimates, find less-crowded alternatives, and receive real-time place updates.

---

## Project Structure

```text
CrowdLens/
├── mobile/                  # Expo SDK 58 React Native app (JavaScript / JSX only)
│   ├── app/                 # Expo Router file-based navigation
│   │   ├── (auth)/          # Login and Registration screens
│   │   ├── (tabs)/          # Discover, Live Map, Report, Activity, Profile
│   │   ├── place/[id].jsx   # Place Details, history chart, predictions, alternatives
│   │   ├── _layout.jsx      # Root layout, auth guard, GPS initialization
│   │   └── index.jsx        # Splash & session route resolver
│   ├── components/          # Reusable UI components (common, navigation, places)
│   ├── constants/           # Design tokens (colors.js) & configuration (config.js)
│   ├── services/            # API client, auth, places, reports, location, notifications, socket
│   ├── store/               # Zustand state stores (authStore.js, appStore.js)
│   ├── utils/               # Distance, time-ago, normalization, and tier helpers
│   ├── eas.json             # EAS Build profiles (Android APK & production AAB)
│   └── .env.example
├── backend/                 # Express REST API, Crowd Intelligence & Socket.io
│   ├── config/db.js         # MongoDB Atlas connection
│   ├── controllers/         # Request handlers (auth, user, place, report, savedPlace, activity)
│   ├── middleware/          # JWT protect, express-validator, centralized error handling
│   ├── models/              # Mongoose schemas (User, Place, CrowdReport, SavedPlace, Notification)
│   ├── routes/              # Express route definitions
│   ├── services/            # crowdService, predictionService, recommendationService
│   ├── sockets/socket.js    # Place-specific Socket.io rooms
│   ├── seed/seedPlaces.js   # Initial Bengaluru places & 2dsphere index sync
│   ├── API_DOCS.md          # Complete REST & Socket.io documentation
│   ├── .env.example
│   └── server.js
└── .gitignore
```

---

## Technology Stack

- **Mobile**: React Native (`0.88`), Expo SDK 58 (`~58.0.0`), JavaScript/JSX, Expo Router, StyleSheet, Zustand, React Native Maps, Expo Location, Expo Notifications, Expo SecureStore, AsyncStorage, Socket.io Client, Lucide React Native.
- **Backend**: Node.js, Express.js, MongoDB Atlas, Mongoose (`2dsphere` geospatial index), JWT, bcryptjs, Socket.io, express-validator, Helmet, CORS, express-rate-limit.

---

## Setup & Running Locally

### 1. Backend Setup

```powershell
cd backend
npm install
copy .env.example .env
```

Edit `backend/.env` and set your real values:
- `MONGODB_URI`: Your MongoDB Atlas connection string.
- `JWT_SECRET`: A strong random secret key.

Seed the initial places (and sync `2dsphere` geospatial indexes):

```powershell
npm run seed
```

Start the backend server:

```powershell
npm run dev
```

Verify health endpoint at `http://localhost:5000/api/health`.

### 2. Mobile Setup (Expo Go on Android)

```powershell
cd mobile
npm install
npx expo start --clear
```

- When running in **Expo Go** on the same Wi-Fi network as your PC, `mobile/constants/config.js` automatically reads Metro's LAN host IP (`Constants.expoConfig.hostUri`) and connects to port `5000`.
- For an Android emulator, it defaults to `http://10.0.2.2:5000/api`.
- To target a deployed backend URL, copy `mobile/.env.example` to `mobile/.env` and set `EXPO_PUBLIC_API_URL` and `EXPO_PUBLIC_SOCKET_URL`.

---

## How Crowd Intelligence Works

1. **Time-Weighted Aggregation (`backend/services/crowdService.js`)**:
   - Scores map to `Quiet = 1`, `Moderate = 2`, `Busy = 3`, `Packed = 4`.
   - Reports older than `CROWD_VALIDITY_MINUTES` (default `120` minutes) automatically expire.
   - Fresh reports receive higher decay weights (`weight = max(0.2, 1 - ageMinutes / validityMinutes)`).
   - At least `2` valid recent reports are required before publishing a crowd status; otherwise the app displays *"Not enough recent reports to determine crowd conditions."*
   - **Confidence** (`High`, `Medium`, `Low`, `Insufficient`) depends on report count, agreement (standard deviation), and recency.
2. **Historical Predictions (`backend/services/predictionService.js`)**:
   - Groups past reports by day of week and hour of day.
   - Predictions are only shown when sufficient historical buckets exist (`>= 4` reports across `>= 2` hours) and are always labeled as non-guaranteed estimates.
3. **Smart Alternatives (`backend/services/recommendationService.js`)**:
   - Searches nearby places (`$near`) in the same category with live crowd data, prioritizing less-crowded venues and shorter distance.
4. **Real-Time Rooms (`backend/sockets/socket.js`)**:
   - Clients join `place:<placeId>` rooms so crowd updates broadcast only to users viewing that place.

---

## Building an Android APK with EAS Build

`mobile/eas.json` is preconfigured with a `preview` profile that builds a shareable `.apk`:

1. **Add a Google Maps Android API Key** in `mobile/app.json` under `expo.android.config.googleMaps.apiKey` (required by `react-native-maps` in standalone Android APK builds).
2. **Set your deployed backend URL** in `mobile/.env` (`EXPO_PUBLIC_API_URL` and `EXPO_PUBLIC_SOCKET_URL`) so the APK does not point to a local LAN IP.
3. Log in and build:
   ```powershell
   cd mobile
   eas login
   eas build --platform android --profile preview
   ```
