# CrowdLens API Documentation

Base URL (local): `http://localhost:5000/api`

Protected routes require header:
`Authorization: Bearer <jwt_token>`

---

## 1. Health Check

### `GET /api/health`
Returns server status and timestamp.

**Response (`200`)**
```json
{
  "success": true,
  "service": "CrowdLens API",
  "timestamp": "2026-11-26T10:30:00.000Z"
}
```

---

## 2. Authentication (`/api/auth`)

### `POST /api/auth/register`
Registers a new user and returns a JWT token.

**Body**
```json
{
  "name": "Aarav Mehta",
  "email": "aarav@example.com",
  "password": "password123",
  "confirmPassword": "password123"
}
```
- `201 Created`: `{ success: true, token, user }`
- `400 Bad Request`: Validation error
- `409 Conflict`: Email already exists

### `POST /api/auth/login`
Authenticates an existing user.

**Body**
```json
{
  "email": "aarav@example.com",
  "password": "password123"
}
```
- `200 OK`: `{ success: true, token, user }`
- `401 Unauthorized`: Invalid credentials

### `GET /api/auth/me` (Protected)
Returns the currently authenticated user profile.

---

## 3. Users (`/api/users`)

### `GET /api/users/profile` (Protected)
Returns profile data including `reputation`, `reportsSubmitted`, `helpfulContributions`, `notificationsEnabled`, and `savedPlacesCount`.

### `PUT /api/users/profile` (Protected)
Updates user fields (`name`, `email`, `avatar`, `notificationsEnabled`).

---

## 4. Places (`/api/places`)

### `GET /api/places`
Lists places with optional filters: `?search=`, `?category=`, `?lat=`, `?lng=`, `?limit=`.

### `GET /api/places/nearby`
Geospatial query using MongoDB `2dsphere` `$near`.
- Query params: `lat` (required), `lng` (required), `radiusKm` (default `10`, max `50`), `category` (optional).

### `POST /api/places` (Protected)
Creates a new community place in the user's locality (or returns an existing match if the same name exists within 150 m).
- Body: `{ name, category, address, latitude, longitude, description? }`

### `GET /api/places/search-external` (Protected)
Searches real places near `(lat, lng)` via OpenStreetMap Nominatim (`?q=&lat=&lng=`) so users can quickly import their local gym, market, or cafe.

### `GET /api/places/:id`
Returns full details for a place (`?lat=` and `?lng=` optional for distance calculation).

### `GET /api/places/:id/crowd`
Recalculates and returns live time-weighted crowd status, confidence, and wait time (or insufficient-data notice).

### `GET /api/places/:id/history`
Returns hourly historical scores and `busiestHours` for the Crowd History chart.

### `GET /api/places/:id/prediction`
Returns day-of-week & hourly crowd estimates (`isEstimate: true`) when sufficient historical reports exist.

### `GET /api/places/:id/alternatives`
Returns nearby same-category less-crowded alternatives sorted by crowd score and distance.

---

## 5. Crowd Reports (`/api/reports`)

### `POST /api/reports` (Protected)
Submits a new crowd report, updates the place's live crowd aggregation, awards reputation points (`+10` up to hourly cap), and emits a Socket.io `crowd:updated` event to `place:<placeId>`.

**Body**
```json
{
  "placeId": "<place_object_id>",
  "crowdLevel": "moderate",
  "waitingTime": "Under 5 minutes"
}
```
- `crowdLevel`: `"quiet" | "moderate" | "busy" | "packed"`
- `waitingTime`: `"No waiting" | "Under 5 minutes" | "5–15 minutes" | "15–30 minutes" | "More than 30 minutes"`
- `429 Too Many Requests`: Returned if user submits for the same place within 5 minutes or exceeds hourly cap.

### `GET /api/reports/my-reports` (Protected)
Returns the authenticated user's submitted reports.

### `GET /api/reports/place/:placeId`
Returns recent reports for a specific place.

---

## 6. Saved Places (`/api/saved-places`)

- `GET /api/saved-places` (Protected): Lists bookmarked places.
- `POST /api/saved-places/:placeId` (Protected): Saves a place (`201`).
- `DELETE /api/saved-places/:placeId` (Protected): Removes a saved place (`200`).

---

## 7. Activity (`/api/activity`)

### `GET /api/activity/summary` (Protected)
Returns `{ summary: { reputation, reportsSubmitted, helpfulContributions, contributionTier }, recentReports }`.

---

## 8. Socket.io Real-Time Events

Connect to `http://<host>:5000`.

- Client emits `join:place` with `<placeId>` to subscribe to updates for a place.
- Client emits `leave:place` with `<placeId>` when closing Place Details.
- Server emits `crowd:updated` to room `place:<placeId>` whenever a new report recalculates that place's crowd status:
  ```json
  {
    "placeId": "...",
    "averageCrowdLevel": 2.4,
    "currentCrowdStatus": "moderate",
    "crowdPercentage": 55,
    "estimatedWaitTime": "Under 5 minutes",
    "recentReportsCount": 4,
    "confidence": "Medium",
    "lastReportedAt": "2026-11-26T10:35:00.000Z"
  }
  ```
