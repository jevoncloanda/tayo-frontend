# TAYO frontend

Next.js passenger and admin UI for the TAYO Go/Gin API. Passengers search trips,
choose route segments, hold seats, and manage booking history. Admins manage
routes, buses, trips, and booking confirmation. Seat availability is specific to
the selected segment.

## Local development

Use Node.js 24 and npm. Start the API from the separate `tayo-booking` repository
using its README, then create `.env.local` here:

```dotenv
NEXT_PUBLIC_API_URL=http://localhost:8080
```

This is also the API client's default URL. Run:

```sh
npm ci
npm run dev
```

Open `http://localhost:3000`. Set the API's `FRONTEND_URL` to the same browser
origin, including its port. The API uses HttpOnly cookies; the browser client
includes credentials and retries after a successful session refresh.

## Validation

```sh
npm run lint
npm run typecheck
npm run build
```

[GitHub Actions](.github/workflows/ci.yml) runs `npm ci` and these checks.
There is no frontend unit-test framework. Browser verification covers seat
selection, countdown/expiration, conflicts, confirmation, history/detail, and
admin/cancellation flows. Backend tests and the engineering docs live in
`tayo-booking`.
