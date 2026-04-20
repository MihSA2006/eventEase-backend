# Reservation API Test Scenarios for Postman

Use these steps to test the full reservation flow in Postman.

### 1. Authenticate
Ensure you have a valid JWT token from `/auth/login`. In all subsequent requests, add the `Authorization: Bearer <your_token>` header.

---

### Step 2: Check Availability
Verify if a venue is available before trying to reserve.

- **Method**: `GET`
- **URL**: `{{base_url}}/reservation/check-availability?venueId=65f...&start=2026-05-01T10:00:00Z&end=2026-05-01T12:00:00Z`
- **Expectation**: `{ "available": true }`

---

### Step 3: Create Draft Reservation
Initialize the reservation process.

- **Method**: `POST`
- **URL**: `{{base_url}}/reservation/draft`
- **Body** (JSON):
```json
{
  "venueId": "65f...",
  "start": "2026-05-01T10:00:00Z",
  "end": "2026-05-01T12:00:00Z"
}
```
- **Expectation**: A reservation object with status `DRAFT` and an `id`.

---

### Step 4: Initiate Payment
Transition the reservation to `PENDING_PAYMENT`.

- **Method**: `POST`
- **URL**: `{{base_url}}/reservation/{{reservation_id}}/initiate-payment`
- **Expectation**: A reservation with status `PENDING_PAYMENT` and a `payment` reference.

---

### Step 5: Confirm Payment (Simulation)
Finalize the reservation to `CONFIRMED`.

- **Method**: `POST`
- **URL**: `{{base_url}}/reservation/payment/{{payment_id}}/confirm`
- **Body** (JSON):
```json
{
  "providerRef": "SIMULATED_REF_12345"
}
```
- **Expectation**: A confirmed reservation status.

---

### Step 6: Verify User History
Check if the reservation appears in the user's history.

- **Method**: `GET`
- **URL**: `{{base_url}}/reservation/history`
- **Expectation**: List of all user reservations including the new one.

---

### Notes:
- **Constraints**: If you set `start` less than 2 hours from now, or duration less than 1 hour, or more than 24 hours, you will get a `400 Bad Request`.
- **Background Cleanup**: If you don't call the confirm endpoint within 15 minutes of Step 3 or 30 minutes of Step 4, the cron job will automatically cancel the reservation.

---

### Step 7: Get Venue Details (with Reservations)
Retrieve all details of a specific venue, including its full reservation history.

- **Method**: `GET`
- **URL**: `{{base_url}}/venues/{{venue_id}}`
- **Expectation**: Venue object including an array of `reservations`.
