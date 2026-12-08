# Ladri Auto Care

A cinematic automotive landing page built with Next.js, React, Three.js / React Three Fiber, and GSAP ScrollTrigger.

## Development

```bash
npm install
npm run dev
```

## Production checks

```bash
npm run lint
npm run typecheck
npm run build
npm run start
```

## Booking email configuration

The booking endpoint validates submissions and sends them through Resend. Configure all three environment variables in the deployment environment before enabling production booking:

- `RESEND_API_KEY`
- `BOOKING_TO_EMAIL` — the workshop's confirmed booking inbox
- `BOOKING_FROM_EMAIL` — a sender address verified with Resend

Until these values are configured, the endpoint returns an explicit service-unavailable response. It does not pretend to accept or store bookings.

## 3D asset note

The initial experience uses procedurally assembled Three.js geometry for the SUV, transmission, and engine internals. It is a coherent interactive 3D implementation, not a supplied photogrammetric or manufacturer-grade Range Rover / gearbox asset. Replace or augment the procedural models with licensed, production-grade GLB assets when they are available. No external model is silently represented as an authentic vehicle asset.
