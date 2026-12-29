"use client";
import { useEffect, useState } from "react";
import { useCatalog } from "./useCatalog";
import cfg from "../schedule.json";
type Entry = {
  id: string;
  resource: number;
  day: string;
  time: string;
  guests: number;
  status: string;
};
const { restaurant: r, zone, slots, resources, capacity } = cfg;
const local = (offset: number) =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: zone }).format(
    new Date(Date.now() + offset * 86400000),
  );
const closed = (s: string) =>
  r && [0, 1].includes(new Date(s + "T12:00Z").getUTCDay());
const display = (s: string) =>
  new Date(s + "T12:00Z").toLocaleDateString("en-GB", {
    day: "numeric",
    weekday: "short",
    month: "short",
  });
export default function Schedule({ initial = -1 }: { initial?: number }) {
  const { items, identity, fault } = useCatalog();
  const [noteText, write] = useState(""),
    [plan, updatePlan] = useState<number[]>([]);
  useEffect(() => {
    if (r)
      try {
        const x = JSON.parse(localStorage.getItem("elan-menu") || "[]");
        if (
          Array.isArray(x) &&
          x.length === 9 &&
          x.every((n) => Number.isInteger(n) && n >= 0 && n <= 12)
        )
          updatePlan(x);
      } catch {}
  }, []);
  const [day, date] = useState(
      () => [1, 2, 3].map(local).find((s) => !closed(s))!,
    ),
    [guests, count] = useState(r ? 2 : 1),
    [time, slot] = useState(slots[0]),
    [resource, choose] = useState(initial);
  const [rows, setRows] = useState<Entry[]>([]),
    [busy, wait] = useState(true),
    [error, warn] = useState(""),
    [board, manage] = useState(false),
    [message, note] = useState(""),
    [cancel, ask] = useState("");
  async function sync(action = "", id = "") {
    wait(true);
    warn("");
    note("");
    ask("");
    try {
      if (action) {
        const res = await fetch("/api/schedule", {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-schedule": "1" },
          body: JSON.stringify({
            day,
            guests,
            time,
            resource,
            action,
            id,
            note: noteText,
            plan,
          }),
        });
        const data = await res.json();
        if (!res.ok) warn(data.message);
        else {
          manage(true);
          write("");
          note(
            action === "create"
              ? (r ? "Table reserved" : "Viewing requested") +
                  " · " +
                  data.id.slice(0, 8).toUpperCase()
              : action === "confirm"
                ? "Viewing confirmed"
                : "Cancelled successfully",
          );
        }
      }
      const res = await fetch("/api/schedule", { cache: "no-store" });
      if (!res.ok) throw Error();
      const list = await res.json();
      if (!Array.isArray(list)) throw Error();
      setRows(list);
    } catch {
      warn("Could not verify your schedule. Refresh before trying again.");
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    if (identity?.account) sync();
  }, [identity]);
  const own = rows.filter((a) => a.id);
  const active = own.filter(
    (a) => !["Cancelled", "Completed"].includes(a.status),
  );
  const booked = (idx: number, t: string) =>
    rows.some(
      (a) =>
        a.status !== "Cancelled" &&
        a.resource === idx &&
        a.day === day &&
        a.time === t,
    );
  const unavailable = (t: string) =>
    r
      ? capacity.every((n, i) => n < guests || booked(i, t))
      : booked(resource, t);
  const invalid = closed(day) || !day || day < local(1) || day > local(90);
  const reset = () => {
    if (r) choose(-1);
    warn("");
    note("");
  };
  if (!identity || fault)
    return (
      <div className="schedule">
        <p>{fault || "Checking availability…"}</p>
      </div>
    );
  if (!identity.account)
    return (
      <div className="schedule">
        <h2>{r ? "Your table" : "Your viewing"}</h2>
        <p>
          Sign in or register to see current availability and manage bookings.
        </p>
        <a
          className={r ? "solid inline-flex items-center" : "primary"}
          href={"/account?book=1&pick=" + initial}
        >
          Continue to sign in
        </a>
      </div>
    );
  return (
    <div className="schedule">
      <small>
        {identity.portable ? "Bookings" : "Private preview"} ·{" "}
        {r ? "Paris" : "Spain"} time
      </small>
      <h2>
        {board
          ? r
            ? "Service book"
            : "Viewing desk"
          : r
            ? "Reserve a table"
            : "Book a viewing"}
      </h2>
      <div className="switches">
        <button
          aria-pressed={!board}
          onClick={() => {
            reset();
            manage(false);
          }}
        >
          {r ? "Reserve" : "Request"}
        </button>
        <button
          aria-pressed={board}
          onClick={() => {
            manage(true);
            ask("");
          }}
        >
          My bookings
        </button>
        <button disabled={busy} onClick={() => sync()}>
          Refresh
        </button>
      </div>
      <div role="status">{busy ? "Updating…" : error || message}</div>
      {board ? (
        <>
          <p>
            {active.length} active ·{" "}
            {r
              ? active.reduce((n, a) => n + a.guests, 0) + " guests"
              : active.filter((x) => x.status === "Requested").length +
                " awaiting approval"}
          </p>
          {!own.length && !busy && !error && (
            <p>No bookings yet. Choose a date to get started.</p>
          )}
          {own.map((a) => (
            <div className="bookingRow" key={a.id}>
              <b>
                {display(a.day)} · {a.time} · {resources[a.resource]}
              </b>
              <div>
                {r && a.guests + " guests · "}
                {a.status} · {a.id.slice(0, 8).toUpperCase()}
              </div>
              {!["Completed", "Cancelled"].includes(a.status) &&
                (cancel === a.id ? (
                  <>
                    <button
                      disabled={busy}
                      onClick={() => sync("cancel", a.id)}
                    >
                      Confirm cancellation
                    </button>
                    <button onClick={() => ask("")}>Keep</button>
                  </>
                ) : (
                  <>
                    <button disabled={busy} onClick={() => ask(a.id)}>
                      Cancel
                    </button>
                  </>
                ))}
            </div>
          ))}
        </>
      ) : (
        <>
          <div className="fields">
            <label>
              Date
              <input
                type="date"
                min={local(1)}
                max={local(90)}
                value={day}
                onChange={(e) => {
                  date(e.target.value);
                  reset();
                }}
              />
            </label>
            {r ? (
              <label>
                Guests
                <select
                  value={guests}
                  onChange={(e) => {
                    count(+e.target.value);
                    reset();
                  }}
                >
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <option key={n}>{n}</option>
                  ))}
                </select>
              </label>
            ) : (
              <label>
                Property
                <select
                  value={resource}
                  onChange={(e) => {
                    choose(+e.target.value);
                    reset();
                  }}
                >
                  {resources.map((s, i) => (
                    <option value={i} key={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
          {invalid ? (
            <p>
              {closed(day)
                ? "Closed Sundays and Mondays."
                : "Choose a date in the next 90 days, starting tomorrow."}
            </p>
          ) : (
            <>
              <div className="times">
                {slots.map((t) => (
                  <button
                    key={t}
                    disabled={busy || unavailable(t)}
                    aria-pressed={time === t}
                    onClick={() => {
                      slot(t);
                      reset();
                    }}
                  >
                    {t}
                  </button>
                ))}
              </div>
              {unavailable(time) && (
                <p>Fully booked. Please change the time or day.</p>
              )}
              {r && (
                <>
                  <small>Choose your table</small>
                  {resource >= 0 && booked(resource, time) && (
                    <p role="status">
                      {resources[resource]} is booked. Choose another table or
                      time.
                    </p>
                  )}
                  <div className="floor">
                    {resources.map((name, i) => (
                      <button
                        key={name}
                        disabled={
                          busy || booked(i, time) || capacity[i] < guests
                        }
                        aria-pressed={resource === i}
                        onClick={() => choose(i)}
                      >
                        <span aria-hidden className="chairs">
                          {Array.from({ length: capacity[i] }, (_, idx) => (
                            <i key={idx} />
                          ))}
                        </span>
                        {name}
                        <small>
                          {booked(i, time) ? "Booked" : capacity[i] + " seats"}
                        </small>
                      </button>
                    ))}
                  </div>
                </>
              )}
              {r && plan.some(Boolean) && (
                <div className="hint">
                  Dinner plan ·{" "}
                  {items
                    .filter((v) => plan[v.item])
                    .map(
                      (v) =>
                        plan[v.item] +
                        " × " +
                        v.name +
                        (v.available ? "" : " (sold out)"),
                    )
                    .join(", ")}{" "}
                  · €
                  {items.reduce((n, v) => n + v.price * (plan[v.item] || 0), 0)}
                  <button
                    className="underline ml-2"
                    onClick={() => {
                      updatePlan([]);
                      warn("");
                    }}
                  >
                    Exclude plan
                  </button>
                </div>
              )}
              {!r && !items[resource].available && (
                <p>Viewings are paused for this property.</p>
              )}
              <label>
                {r
                  ? "Occasion or seating request"
                  : "What would you like to see?"}{" "}
                (optional)
                <textarea
                  maxLength={350}
                  value={noteText}
                  onChange={(e) => write(e.target.value)}
                />
              </label>
              <button
                className={r ? "solid" : "primary"}
                disabled={
                  busy ||
                  (!r && !items[resource].available) ||
                  plan.some((q, i) => q && !items[i]?.available) ||
                  resource < 0 ||
                  booked(resource, time) ||
                  !!error
                }
                onClick={() => sync("create")}
              >
                {r ? "Confirm table" : "Request viewing"}
              </button>
            </>
          )}
        </>
      )}
      <a className="desklink" href="/account">
        Account and calendar
      </a>
      {identity.account.staff && (
        <a className="desklink" href="/desk">
          {r ? "Staff dashboard" : "Agent dashboard"}
        </a>
      )}
      <p className="fine">
        Portfolio project ·{" "}
        {identity.portable
          ? "Saved to this installation."
          : "Saved to your private workspace."}{" "}
        No external booking is made.
      </p>
    </div>
  );
}
