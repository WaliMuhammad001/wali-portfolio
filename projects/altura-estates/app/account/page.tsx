"use client";
import { useState, useEffect } from "react";
import { post, useCatalog } from "../useCatalog";
import cfg from "../../schedule.json";
import "../desk/desk.css";
import "../portal.css";
type Booking = {
  day: string;
  time: string;
  resource: number;
  guests: number;
  status: string;
  id: string;
  note?: string;
  selection?: string;
  log?: string;
};
const r = cfg.restaurant,
  brand = r ? "Élan Dining" : "Altura Estates";
function calendar(a: Booking) {
  const local = Date.parse(a.day + "T" + a.time + ":00Z");
  const components = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: cfg.zone,
      hourCycle: "h23",
      hour: "2-digit",
      minute: "2-digit",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    })
      .formatToParts(local)
      .map((p) => [p.type, p.value]),
  );
  const utc =
    2 * local -
    Date.UTC(
      +components.year,
      +components.month - 1,
      +components.day,
      +components.hour,
      +components.minute,
    );
  const format = (ms: number) =>
    new Date(ms)
      .toISOString()
      .replace(/[-:]/g, "")
      .replace(/\.\d+Z/, "Z");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//WALI//Bookings//EN",
    "BEGIN:VEVENT",
    "UID:" + a.id + "@portfolio.local",
    "DTSTAMP:" + format(Date.now()),
    "DTSTART:" + format(utc),
    "DTEND:" + format(utc + (r ? 120 : 60) * 60000),
    "SUMMARY:" + brand + " – " + cfg.resources[a.resource] + " (portfolio)",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ];
  const url = URL.createObjectURL(
    new Blob([lines.join("\r\n")], { type: "text/calendar" }),
  );
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "booking-" + a.id.slice(0, 8) + ".ics";
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export default function Account() {
  const { identity, fault } = useCatalog();
  const [register, join] = useState(false),
    [rows, list] = useState<Booking[]>([]),
    [msg, say] = useState(""),
    [busy, wait] = useState(false),
    [pending, ask] = useState(""),
    [target, setTarget] = useState(""),
    [ready, loaded] = useState(false);
  const user = identity?.account;
  const today = new Date().toLocaleDateString("sv-SE", { timeZone: cfg.zone });
  const [past, archive] = useState(false);
  const shown = rows.filter((a) =>
    past
      ? a.day < today || ["Completed", "Cancelled"].includes(a.status)
      : a.day >= today && !["Completed", "Cancelled"].includes(a.status),
  );
  if (past) shown.reverse();

  async function refresh() {
    try {
      const res = await fetch("/api/schedule?history=1");
      if (!res.ok) throw Error();
      list((await res.json()).filter((v: Booking) => v.id));
      loaded(true);
    } catch {
      say("Could not load bookings. Reload to retry.");
    }
  }
  useEffect(() => {
    if (user) refresh();
    const params = new URLSearchParams(location.search);
    if (params.has("staff")) setTarget("/desk");
    else if (params.has("book"))
      setTarget("/?book=1&pick=" + (Number(params.get("pick")) || 0));
  }, [user]);
  async function auth(action: string, fields = {}) {
    wait(true);
    say("");
    try {
      await post("/api/auth", { action, ...fields });
      if (action === "logout") {
        try {
          localStorage.removeItem(r ? "elan-menu" : "altura-saved");
        } catch {}
        location.replace("/");
      } else location.replace(target || "/account");
    } catch (err) {
      say(err instanceof Error ? err.message : "Please retry.");
      wait(false);
    }
  }
  return (
    <main className={"desk portal " + (r ? "night" : "day")}>
      <div className="dbnav">
        <a href="/">{brand}</a>
        {user && (
          <a href="/?book=1">{r ? "Reserve a table" : "Book a viewing"}</a>
        )}
      </div>
      <div className="portalgrid">
        <div>
          <small>{r ? "PARIS" : "SPAIN"} LOCAL TIME</small>
          <h1>
            {user ? "My bookings" : register ? "Create account" : "Sign in"}
          </h1>
          <p role="status">{fault || msg}</p>
          {!identity ? null : user ? (
            <>
              <p>
                {user.name} {user.email}
              </p>
              <div className="dactions">
                {user.staff ? (
                  <>
                    <a className="underline" href="/desk">
                      Dashboard
                    </a>
                    <a className="underline" href="/manage">
                      {r ? "Edit menu" : "Edit listings"}
                    </a>
                  </>
                ) : (
                  target === "/desk" && (
                    <span>Staff sign-in required for this page.</span>
                  )
                )}
                {identity.portable && (
                  <button disabled={busy} onClick={() => auth("logout")}>
                    Sign out
                  </button>
                )}
              </div>
              <div className="dactions">
                <button aria-pressed={!past} onClick={() => archive(false)}>
                  Upcoming
                </button>
                <button aria-pressed={past} onClick={() => archive(true)}>
                  History
                </button>
              </div>
              {ready && past && !shown.length && (
                <p>No past or cancelled bookings yet.</p>
              )}
              {ready && !past && !shown.length && (
                <p>
                  Your upcoming {r ? "reservations" : "viewings"} will appear
                  here.
                </p>
              )}
              {shown.map((a) => (
                <div className="ticket" key={a.id}>
                  <small>
                    {a.status} · {a.id.slice(0, 8).toUpperCase()}
                  </small>
                  <h3>{cfg.resources[a.resource]}</h3>
                  <p>
                    {a.day} · {a.time} {r && " · " + a.guests + " guests"}
                  </p>
                  {a.selection &&
                    JSON.parse(a.selection).map(
                      (v: {
                        name: string;
                        price: number;
                        quantity: number;
                      }) => (
                        <div key={v.name}>
                          {r ? v.quantity + " × " + v.name : "Listed price"} · €
                          {(v.quantity * v.price).toLocaleString("en-US")}
                        </div>
                      ),
                    )}
                  {a.note && <p>{a.note}</p>}
                  <details>
                    <summary>Booking history</summary>
                    <p>{a.log || "No earlier activity available."}</p>
                  </details>
                  <div className="dactions">
                    {!past && a.status === "Confirmed" && (
                      <button onClick={() => calendar(a)}>
                        Add to calendar
                      </button>
                    )}
                    {!past &&
                      ["Confirmed", "Requested"].includes(a.status) &&
                      (pending === a.id ? (
                        <>
                          <button
                            disabled={busy}
                            onClick={async () => {
                              wait(true);
                              try {
                                await post("/api/schedule", {
                                  action: "cancel",
                                  id: a.id,
                                });
                                ask("");
                                await refresh();
                              } catch {
                                say(
                                  "Could not cancel. Refresh to check the status.",
                                );
                              } finally {
                                wait(false);
                              }
                            }}
                          >
                            Confirm cancellation
                          </button>
                          <button onClick={() => ask("")}>Keep</button>
                        </>
                      ) : (
                        <button onClick={() => ask(a.id)}>Cancel</button>
                      ))}
                  </div>
                </div>
              ))}
            </>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                auth(
                  register ? "register" : "login",
                  Object.fromEntries(new FormData(e.currentTarget)),
                );
              }}
            >
              {target === "/desk" && (
                <p>Sign in with a staff account to manage the schedule.</p>
              )}
              {register && (
                <label>
                  Full name
                  <input
                    name="name"
                    required
                    autoComplete="name"
                    maxLength={80}
                  />
                </label>
              )}
              <label>
                Email
                <input
                  type="email"
                  name="email"
                  required
                  autoComplete="email"
                />
              </label>
              <label>
                Password
                <input
                  type="password"
                  name="password"
                  required
                  minLength={12}
                  maxLength={128}
                  autoComplete={register ? "new-password" : "current-password"}
                />
              </label>
              <small>Use 12–128 characters.</small>
              <div className="dactions">
                <button disabled={busy}>
                  {register ? "Create account" : "Sign in"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    say("");
                    join(!register);
                  }}
                >
                  {register ? "Already registered?" : "Register as customer"}
                </button>
              </div>
            </form>
          )}
        </div>
        <img src={r ? "/p0.webp" : "/room0.webp"} alt="" />
      </div>
    </main>
  );
}
