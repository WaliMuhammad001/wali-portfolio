# Operating the standalone edition

## Start locally

Use Node.js 24 LTS. Unzip the whole folder before running anything. The built server contains the frontend, fonts and images. A local start requires no cloud credentials, npm download or separate database service. Use the URL printed by the process, including the numeric loopback address. Stop with Ctrl+C.

Commands run in the project root. Keep the data directory private.

| Command | Outcome |
| --- | --- |
| `node server.mjs` | Start the local service and apply pending SQL migrations |
| `node server.mjs staff manager@example.test` | Provision a new staff address and print a random password once |
| `node server.mjs reset manager@example.test` | Replace the password and revoke all sessions for that existing account |
| `node server.mjs backup` | Write a timestamped SQLite snapshot inside the data directory |
| `npm run verify` | Exercise the bundled application with disposable databases |
| `npm ci` then `npm run build` | Install pinned dependencies and rebuild after source changes |

The staff command never upgrades an existing account. Use a different email when creating a customer. Passwords must be 12–128 characters. Do not put passwords in screenshots, commits or shell commands. The administrator should independently verify identity before any reset. An account does not prove control of an email address. There is no automated email verification or mail provider.

## Storage and recovery

The default database is `data/store.sqlite`. The first start applies ordered migrations from `drizzle` and records filenames in `versions`. Startup also installs account and session tables. For an upgrade, back up first and retain the data directory. Never edit an applied migration. Change the schema in `db/schema.ts`, generate a new migration with `npm run db:generate`, inspect the SQL, test against a copy, then restart the service. Keep the migration journal under source control.

Copy backups to protected storage outside the application host. Backups contain personal data and session state. To restore, stop all writers, preserve the entire existing data folder, create a fresh folder and copy the chosen snapshot into it as `store.sqlite`. Never mix old WAL or SHM files with a new snapshot. Restart using the matching application version. Verify a known booking, an account and catalog pricing before accepting traffic. Rotate credentials if a backup may have been exposed.

## Deployment

Run one server process with one persistent local volume. Never publish the database directory. Use a TLS reverse proxy and a dedicated hostname per project. Set `APP_ORIGIN` to the browser-visible HTTPS origin, `HOST_BIND` to the internal interface, `PORT` to the internal port and `DATA_DIR` to a writable persistent folder. Proxy all routes to this service. Keep the internal port inaccessible from the internet. The origin must match browser POSTs. Sessions last 12 hours and use HttpOnly cookies with SameSite=Lax and Secure on HTTPS.

The Dockerfile builds the application from source and runs the tests during build. Example for a machine with its own TLS reverse proxy, replacing the domain and volume name as appropriate:

```sh
docker build -t portfolio-app .
docker run -d --name portfolio-app -p 127.0.0.1:8080:3000 -e APP_ORIGIN=https://example.org -v portfolio-data:/app/data portfolio-app
docker exec -it portfolio-app node server.mjs staff manager@example.test
```

Give each project its own container name, host port and volume. The server refuses a non-loopback bind without an HTTPS origin. Docker commands are provided for deployment and have not been executed here. The release tests run directly on Node. For a hosted deployment use `GET /api/me` to check the service and `GET /api/catalog` to check database reads. Add proxy-level throttling, monitoring, encrypted backups, dependency review and a tested incident process before real customer use. In-process throttling is per email and socket address, so users behind a proxy can share limits.

## Scope

This is an independent portfolio build. Images are synthetic and inventory is fictional. No payment collection, third-party availability, outbound email, identity verification or calendar synchronisation is configured. Calendar downloads are snapshots. Re-download after a change. The standalone installation has its own records. It never imports private hosted data. The hosted preview uses platform identity in an isolated workspace, with both roles available to demonstrate the product. The local edition enforces separate roles. Keep `preview.mjs` restricted to local UI development if present. It uses a simulated platform identity and an in-memory database.
