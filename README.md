# Ladri Auto Care

A cinematic six-chapter automotive landing page built with Next.js 16, React 19, Three.js / React Three Fiber, GSAP ScrollTrigger, and Framer Motion.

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

## 3D asset pipeline

The current experience retains its procedural Three.js vehicle, transmission, and engine as an honest fallback. The procedural exterior has been adjusted to the supplied reference direction: metallic orange bodywork, contrasting black roof, dark glazing, and black wheels.

A GLB loading path is available for the primary SUV. Add a properly licensed/custom-created public/models/ladri-suv.glb and set NEXT_PUBLIC_LADRI_SUV_MODEL=/models/ladri-suv.glb in the environment. The model should use the coordinate system, scale, and node names documented in public/models/README.md. The loader preserves the authored PBR materials and animates recognized exterior panels during the exploded chapter. If the asset fails to load, the procedural fallback remains available.

No production-grade SUV, engine, or gearbox GLB is currently bundled. The supplied reference photograph is a visual guide, not 3D geometry. Do not claim manufacturer accuracy or photorealism until licensed/custom assets have been supplied, integrated, and visually verified.

## Experience chapters

1. Arrival — the SUV enters the workshop.
2. Discovery — the vehicle opens into a separated mechanical overview.
3. Diagnosis — the transmission is isolated and one faulty part is highlighted in red.
4. Restoration — the faulty part moves out and a blue replacement is aligned into the assembly.
5. Performance — the vehicle shell becomes transparent around animated engine internals and lubrication accents.
6. Return — the vehicle transitions to the highway with supporting traffic.

A shared scroll progress value drives the 3D scene and chapter navigation. Reduced-motion preferences use a static visual treatment, and compact screens use a lower rendering pixel ratio.

## Asset fidelity

The current vehicle, transmission, and engine are procedurally assembled Three.js geometry. This gives the experience real 3D depth and scroll-controlled motion, but it is not a photorealistic Range Rover model or a manufacturer-accurate gearbox. To reach the requested premium automotive-commercial fidelity, supply or license a consistent SUV GLB with separated body panels, plus detailed gearbox and engine GLBs with named component meshes. The procedural assets are intentionally disclosed rather than passed off as authentic models.

## Booking behavior

The booking form validates customer and vehicle details and submits to `/api/booking`. The endpoint sends the request through Resend only when the three documented environment variables are configured. Without them, it returns HTTP 503 with a clear message; it never displays a false booking confirmation.
