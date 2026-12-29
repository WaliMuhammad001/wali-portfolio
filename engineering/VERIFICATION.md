# Verification and engineering evidence
**Scope:** independently prepared WALI. concept project packages, dated 16 December 2026. The apps are project prototypes, not customer deployments. The public portfolio walkthroughs are browser-only and use no real booking or account service.

## Reproduced tests — 30 December 2026
Node.js v24.24.0. Both original ZIP checksum manifests matched.
Run each package independently using `npm run verify` (Node 24, loopback ports 17301/17302).
| Test suite | Passed | Failed |
|---|---:|---:|
| Élan Dining | 5 | 0 |
| Altura Estates | 5 | 0 |
| Total | 10 | 0 |

Observed test scenarios in both:
- Local delivery, roles, calendar data, shared capacity, pricing and persistent history.
- Bundled handover routes and references.
- Rejection of unauthenticated/invalid/overcapacity/past-date requests.
- Concurrent booking conflict, account isolation and cancellation releases the slot.
- Rescheduling enforces owner and collision rules; a failed move preserves the earlier booking.

This run tests API/standalone delivery, not every browser flow, remote authentication, external email delivery, commercial production readiness or performance benchmarks.

## Architecture
React + Next.js static route build; Three.js guided perspective, camera, orbit and software-renderer fallback; TypeScript UI; Node/SQLite standalone adapter; same-origin HTTP APIs. Hosted private build uses a separate D1-backed storage pathway.
The reservation/viewing domain stores bookings, catalog versions, account/session information and status history. The slot index in `scheduling-schema.ts` uses an active-slot uniqueness constraint.
`elan-catalog.json` and `altura-catalog.json` are the small fictional scheduling/catalog seeds included in the original source. No staff credentials, real bookings, deployment identity or private database are exposed. These are limited review samples, not the entire backend source tree.

## Key technical decisions
An active resource/time slot is unique. Failed reschedules preserve the previous booking; cancellation releases the slot. Catalog edits use version checking. The standalone adapter derives identity on the server and uses salted scrypt password hashing and randomly generated session tokens represented by digests in storage. The guided camera journey provides a photo fallback and reduced-motion handling.
For a complete source or hosted application walkthrough, contact Wali. Live public app deployment is separate from this GitHub Pages portfolio.

## SafeHer
An academic multi-platform team project. Wali's primary contribution is iOS. The portfolio's action walkthrough is a non-networked explanation; this verification run did not test the SafeHer live app.
