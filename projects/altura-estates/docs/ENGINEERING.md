# Engineering notes

The Next.js app exports static routes. TypeScript React components load current data from same-origin APIs. The build script assembles HTML, scripts, local fonts, images and the request handler into one worker. The Node adapter in `server.mjs` supplies authenticated principals and persistent SQLite. It never accepts caller-provided account headers. A hosted deployment can instead use Sites identity and D1. The ZIP excludes the private deployment identity.

## Interfaces

| Method | Route | Behaviour |
| --- | --- | --- |
| GET | /api/me | Returns the current role and account, or a null account |
| POST | /api/auth | Standalone register, login or logout. Staff accounts are issued from the CLI |
| GET | /api/catalog | Current price, description, availability and edit version per item |
| POST | /api/catalog | Staff update of one record. A stale version returns 409 |
| GET | /api/schedule | Personal bookings and anonymous occupied slots |
| GET | /api/schedule?history=1 | Personal activity including past bookings |
| GET | /api/schedule?desk=1 | Current and upcoming staff schedule |
| POST | /api/schedule | Create, move, confirm, decline, complete or cancel |

Write requests are JSON with the `x-schedule` header set to `1`. The standalone adapter validates the browser Origin and caps body size. Registration accepts name, email and password. Login accepts email and password. Send the action field with each request. Cookies carry a random session token. The database stores its digest. Passwords use a distinct salt and scrypt.

A create request supplies day (YYYY-MM-DD), time (HH:mm), zero-based resource, guests, optional note and an optional quantity array for the restaurant. The server derives the customer, contact, state and prices. Move supplies the reference ID, original resource and guest count, new date and time. Other transitions use action and ID. Dates start tomorrow and extend 90 days in the venue time zone. The database prevents simultaneous active records for one resource and slot. An unsuccessful move preserves the earlier appointment. Cancelled records release the slot. Completed records retain it. Activity timestamps are UTC. The displayed appointment time is local to the venue.

## Data model

| Table | Purpose |
| --- | --- |
| accounts | Unique email, name, password salt and digest, staff flag |
| sessions | Hashed token, account foreign key and expiry |
| appointments | Workspace, customer, contact, resource, sitting, guests, state, selection snapshot, request note, activity log |
| catalog | Workspace and item key, price, description, availability and optimistic version |
| versions | SQLite migration history |

Stable IDs and images are seeded from `schedule.json` and the page components. Edit prices, descriptions and availability in the management UI. Adding new inventory or changing capacities and hours requires corresponding source changes, updated imagery and a rebuild. Preserve resource ordering when old bookings exist. The catalog editor does not upload images. The case study is at `/project`. The operational dashboard is at `/desk`. Its sample week is temporary and is never written to the real schedule.

## Verification

The worker tests cover malformed bookings, identities, duplicate slot protection, cancellation and reschedule conflicts. The integration suite provisions temporary staff and customer accounts, checks isolation, edits inventory, restarts the server, checks history, backs up the test database and checks bundled references. Use Node 24 with ports 17301 and 17302 free. The test suite writes only temporary records. Rebuild before verification after changes to app or worker source. Remote sign-in, actual delivery of email and container hosting are outside the suite.
