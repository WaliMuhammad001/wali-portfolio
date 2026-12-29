import http from "node:http";
import {
  randomBytes,
  randomUUID,
  createHash,
  scrypt,
  timingSafeEqual,
} from "node:crypto";
import { promisify } from "node:util";
import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import worker from "./dist/server/index.js";
import cfg from "./schedule.json" with { type: "json" };
process.chdir(path.dirname(fileURLToPath(import.meta.url)));
const port = Number(process.env.PORT || (cfg.restaurant ? 3101 : 3102));
const host = process.env.HOST_BIND || "127.0.0.1";
const origin = new URL(process.env.APP_ORIGIN || "http://127.0.0.1:" + port);
if (origin.protocol !== "https:" && host !== "127.0.0.1")
  throw Error(
    "Set APP_ORIGIN to your external HTTPS origin before exposing the server.",
  );
const folder = process.env.DATA_DIR || "data";
fs.mkdirSync(folder, { recursive: true, mode: 0o700 });
const db = new DatabaseSync(path.join(folder, "store.sqlite"));
db.exec(
  "PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=4000; CREATE TABLE IF NOT EXISTS versions(file TEXT PRIMARY KEY);",
);
for (const file of fs
  .readdirSync("drizzle")
  .filter((f) => f.endsWith(".sql"))
  .sort()) {
  db.exec("BEGIN IMMEDIATE");
  try {
    if (!db.prepare("SELECT 1 FROM versions WHERE file=?").get(file)) {
      db.exec(fs.readFileSync("drizzle/" + file, "utf8"));
      db.prepare("INSERT INTO versions VALUES(?)").run(file);
    }
    db.exec("COMMIT");
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}
db.exec(`CREATE TABLE IF NOT EXISTS accounts(id TEXT PRIMARY KEY,email TEXT UNIQUE NOT NULL,name TEXT NOT NULL,salt TEXT NOT NULL,digest TEXT NOT NULL,staff INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS sessions(hash TEXT PRIMARY KEY,account TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,expires INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS expires ON sessions(expires);`);
const DB = {
  prepare(q) {
    return {
      bind(...values) {
        const s = db.prepare(q);
        return {
          run: () => ({ meta: s.run(...values) }),
          all: () => ({ results: s.all(...values) }),
        };
      },
    };
  },
};
const secret = () => randomBytes(32).toString("hex");
const hash = (value) => createHash("sha256").update(value).digest("hex");
const derive = (pass, salt) =>
  promisify(scrypt)(pass, salt, 64, {
    N: 32768,
    r: 8,
    p: 1,
    maxmem: 64 * 1024 * 1024,
  });
const valid = (email) =>
  typeof email === "string" &&
  email.length <= 200 &&
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
const cookie = cfg.restaurant ? "elan_sid" : "altura_sid";
async function create(email, name, password, staff) {
  const salt = secret();
  const digest = (await derive(password, salt)).toString("hex");
  return db
    .prepare("INSERT OR IGNORE INTO accounts VALUES(?,?,?,?,?,?)")
    .run(randomUUID(), email, name, salt, digest, staff).changes;
}
if (process.argv[2] === "staff") {
  const email = (process.argv[3] || "").trim().toLowerCase();
  if (!valid(email)) throw Error("Usage: node server.mjs staff your-email");
  const password = randomBytes(18).toString("base64url");
  if (!(await create(email, "Manager", password, 1)))
    throw Error(
      "Choose a new address. Existing customers are never promoted by this command.",
    );
  console.log(
    "Staff account created. Store this password privately. It is shown once.\n" +
      password,
  );
  db.close();
  process.exit(0);
}
if (process.argv[2] === "reset") {
  const email = (process.argv[3] || "").trim().toLowerCase();
  const row = db.prepare("SELECT id FROM accounts WHERE email=?").get(email);
  if (!row) throw Error("Unknown account");
  const password = randomBytes(18).toString("base64url"),
    salt = secret();
  const digest = (await derive(password, salt)).toString("hex");
  db.exec("BEGIN IMMEDIATE");
  db.prepare("UPDATE accounts SET salt=?,digest=? WHERE id=?").run(
    salt,
    digest,
    row.id,
  );
  db.prepare("DELETE FROM sessions WHERE account=?").run(row.id);
  db.exec("COMMIT");
  console.log(
    "Previous sessions revoked. Replacement password shown once.\n" + password,
  );
  db.close();
  process.exit(0);
}
if (process.argv[2] === "backup") {
  const file = path.join(folder, "backup-" + Date.now() + ".sqlite");
  db.prepare("VACUUM INTO ?").run(file);
  console.log(file);
  db.close();
  process.exit(0);
}
const rates = new Map();
setInterval(() => {
  for (const [key, row] of rates)
    if (row.until <= Date.now()) rates.delete(key);
  db.prepare("DELETE FROM sessions WHERE expires<=?").run(Date.now());
}, 60000).unref();
function limited(key, limit) {
  let hit = rates.get(key);
  if (!hit || hit.until <= Date.now()) {
    hit = { n: 0, until: Date.now() + 60000 };
    rates.set(key, hit);
  }
  return ++hit.n > limit;
}
let deriving = 0;
const app = http.createServer(async (req, res) => {
  const send = (code, message) => {
    res.writeHead(code, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ message }));
  };
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "same-origin");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",
  );
  try {
    const url = new URL(req.url, origin);
    if (
      url.origin !== origin.origin ||
      (!process.env.APP_ORIGIN && req.headers.host !== origin.host)
    )
      return send(403, "Use the server URL printed in your terminal.");
    const isPost = req.method === "POST";
    if (!["GET", "HEAD", "POST"].includes(req.method))
      return send(405, "Unsupported method");
    if (
      isPost &&
      (req.headers.origin !== origin.origin ||
        req.headers["content-type"] !== "application/json" ||
        req.headers["x-schedule"] !== "1")
    )
      return send(403, "Invalid origin or request.");
    const parts = [];
    let size = 0;
    if (isPost)
      for await (const part of req) {
        if ((size += part.length) > 16384)
          return send(413, "Request too large");
        parts.push(part);
      }
    const body = Buffer.concat(parts);
    const token =
      (req.headers.cookie || "")
        .split(";")
        .map((x) => x.trim())
        .find((x) => x.startsWith(cookie + "="))
        ?.slice(cookie.length + 1) || "";
    const session = hash(token);
    const account = db
      .prepare(
        "SELECT a.id,a.name,a.email,a.staff FROM accounts a JOIN sessions s ON s.account=a.id WHERE hash=? AND expires>?",
      )
      .get(session, Date.now());
    const setToken = (t, ttl) =>
      res.setHeader(
        "Set-Cookie",
        cookie +
          "=" +
          t +
          "; Path=/; HttpOnly; SameSite=Lax; Max-Age=" +
          ttl +
          (origin.protocol === "https:" ? "; Secure" : ""),
      );
    if (url.pathname === "/api/auth") {
      if (!isPost) return send(405, "POST required");
      let payload;
      try {
        payload = JSON.parse(body);
      } catch {
        return send(400, "Invalid input");
      }
      const { action, name, password } = payload || {};
      if (action === "logout") {
        db.prepare("DELETE FROM sessions WHERE hash=?").run(session);
        setToken("", 0);
        return send(200, "Signed out");
      }
      const email = String(payload?.email || "")
        .trim()
        .toLowerCase();
      if (
        !valid(email) ||
        typeof password !== "string" ||
        password.length < 12 ||
        password.length > 128
      )
        return send(400, "Use a valid email and 12–128 character password.");
      if (
        limited("email:" + email, 10) ||
        limited("ip:" + req.socket.remoteAddress, 60) ||
        deriving >= 4
      )
        return send(429, "Please wait a minute before trying again.");
      deriving++;
      let person;
      try {
        if (action === "register") {
          if (typeof name !== "string" || !name.trim() || name.length > 80)
            return send(400, "Enter a name.");
          if (!(await create(email, name.trim(), password, 0)))
            return send(409, "Account unavailable. Try signing in.");
        } else if (action !== "login") return send(400, "Unknown action");
        person = db.prepare("SELECT * FROM accounts WHERE email=?").get(email);
        const key = await derive(password, person?.salt || secret());
        if (!person || !timingSafeEqual(key, Buffer.from(person.digest, "hex")))
          return send(401, "Incorrect sign-in details.");
      } finally {
        deriving--;
      }
      const next = secret();
      db.prepare("DELETE FROM sessions WHERE hash=?").run(session);
      db.prepare("INSERT INTO sessions VALUES(?,?,?)").run(
        hash(next),
        person.id,
        Date.now() + 43200000,
      );
      setToken(next, 43200);
      return send(200, "Signed in");
    }
    const request = new Request(url, {
      method: req.method,
      headers: isPost
        ? { "content-type": "application/json", "x-schedule": "1" }
        : {},
      body: isPost ? body : undefined,
    });
    const out = await worker.fetch(request, { DB, portable: true, account });
    res.writeHead(out.status, Object.fromEntries(out.headers));
    res.end(Buffer.from(await out.arrayBuffer()));
  } catch (e) {
    console.error(e.code || "Request failed");
    if (!res.headersSent) send(500, "Unable to complete request.");
    else res.end();
  }
});
app.listen(port, host, () => console.log("Open " + origin.origin));
