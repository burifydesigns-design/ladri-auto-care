# Ladri Auto Care

A cinematic six-chapter automotive landing page built with Next.js 16, React 19, Three.js / React Three Fiber, and GSAP ScrollTrigger.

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

## Visual assets

The procedural Three.js vehicle, engine and gearbox have been removed. Each of the six chapters now shows licensed photographs or GLB models registered in `public/assets/manifest.json`.

**No assets are bundled yet, so every chapter currently shows a plain backdrop. Do not release to production in this state.** See `public/assets/README.md` to add files, and `public/assets/ASSET-LICENSES.md` for provenance.

## Experience chapters

1. Arrival
2. Disassembly
3. Engine inspection
4. Gearbox
5. Repair and replacement
6. Completed vehicle

Scroll position drives chapter navigation. Only the active chapter mounts a 3D canvas. Without WebGL, or with reduced motion, chapters show their photographs.

## Booking behavior

The booking form validates customer and vehicle details and submits to `/api/booking`. The endpoint sends the request through Resend only when the three documented environment variables are configured. Without them, it returns HTTP 503 with a clear message; it never displays a false booking confirmation.
