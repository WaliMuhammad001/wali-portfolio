"use client";
import { useEffect, useState } from "react";
import cfg from "../../schedule.json";
import "./desk.css";
import "../portal.css";
const { restaurant: r, zone, resources, slots, capacity } = cfg;
type Row = {
  contact?: string;
  note?: string;
  selection?: string;
  log?: string;
  id: string;
  day: string;
  time: string;
  status: string;
  guests: number;
  resource: number;
};
const brand = r ? "Élan Dining" : "Altura Estates";
function local(offset: number) {
  const now = new Date().toLocaleDateString("sv-SE", { timeZone: zone });
  return new Date(Date.parse(now) + offset * 86400000)
    .toISOString()
    .slice(0, 10);
}
const dayLabel = (day: string) =>
  new Date(day + "T12:00Z").toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    weekday: "short",
    timeZone: "UTC",
  });
const closed = (day: string) =>
  r && [0, 1].includes(new Date(day + "T12:00Z").getUTCDay());
function examples() {
  const list: Row[] = [];
  for (let i = 1; i <= 7; i++) {
    const day = local(i);
    if (closed(day)) continue;
    for (let k = 0; k < ((i * 3) % 7) + 2; k++) {
      const resource = k % resources.length;
      list.push({
        id: "D" + i + "00" + k,
        day,
        time: slots[k % slots.length],
        resource,
        guests: r ? Math.min((k % 5) + 1, capacity[resource]) : 1,
        status: !r && k % 3 === 0 ? "Requested" : "Confirmed",
      });
    }
  }
  return list;
}
export default function Desk() {
  const [rows, setRows] = useState<Row[]>([]),
    [sample, demo] = useState<Row[] | null>(null),
    [filter, status] = useState("All"),
    [date, focus] = useState(""),
    [query, search] = useState(""),
    [notice, tell] = useState(""),
    [busy, setBusy] = useState(true),
    [edit, select] = useState(""),
    [day, setDay] = useState(""),
    [time, setTime] = useState(""),
    [cancel, ask] = useState("");
  const data = sample ?? rows;
  const active = data.filter(
    (a) => !["Cancelled", "Completed"].includes(a.status),
  );
  const sorted = data
    .filter(
      (a) =>
        (!date || date === a.day) &&
        (filter === "All" || filter === a.status) &&
        (
          resources[a.resource] +
          " " +
          a.id +
          " " +
          a.time +
          " " +
          (a.contact || "")
        )
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
    )
    .sort((a, b) => (a.day + a.time).localeCompare(b.day + b.time));
  const dates = Array.from({ length: 7 }, (_, i) => local(i + 1));
  const count = (d: string) => active.filter((a) => a.day === d).length;
  function clear() {
    focus("");
    search("");
    status("All");
    select("");
    ask("");
  }
  async function sync(action = "", row?: Row) {
    setBusy(true);
    tell("");
    select("");
    ask("");
    try {
      if (row && action) {
        const payload = { ...row, action, day, time };
        if (sample) {
          demo(
            sample.map((a) =>
              a.id !== row.id
                ? a
                : {
                    ...a,
                    ...(action === "move"
                      ? { day, time, status: r ? "Confirmed" : "Requested" }
                      : {
                          status:
                            action === "cancel" || action === "decline"
                              ? "Cancelled"
                              : action === "complete"
                                ? "Completed"
                                : "Confirmed",
                        }),
                  },
            ),
          );
        } else {
          const res = await fetch("/api/schedule", {
            method: "POST",
            headers: { "Content-Type": "application/json", "x-schedule": "1" },
            body: JSON.stringify(payload),
          });
          if (!res.ok) {
            tell((await res.json()).message);
            return;
          }
        }
        clear();
        tell(
          (sample ? "Sample · " : "") +
            (action === "complete"
              ? "Completed"
              : action === "decline"
                ? "Declined"
                : action === "cancel"
                  ? "Cancelled"
                  : action === "confirm"
                    ? "Approved"
                    : "Rescheduled for " + dayLabel(day) + " at " + time),
        );
      }
      if (!sample) {
        const res = await fetch("/api/schedule?desk=1", { cache: "no-store" });
        if (!res.ok) throw Error();
        setRows(await res.json());
      }
    } catch {
      tell(
        "Could not verify the latest schedule. Refresh to check the status.",
      );
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    sync();
  }, []);
  function download() {
    const lines = [
      [
        "Reference",
        "Date",
        "Time",
        r ? "Table" : "Property",
        ...(r ? ["Guests"] : []),
        "Status",
      ],
      ...sorted.map((a) => [
        a.id,
        a.day,
        a.time,
        resources[a.resource],
        ...(r ? [String(a.guests)] : []),
        a.status,
      ]),
    ];
    const url = URL.createObjectURL(
      new Blob(["\ufeff" + lines.map((x) => x.join(",")).join("\r\n")], {
        type: "text/csv;charset=utf-8",
      }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = (sample ? "sample-" : "") + "schedule.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }
  const occupied = (a: Row, t: string) =>
    data.some(
      (b) =>
        b.status !== "Cancelled" &&
        b.id !== a.id &&
        a.resource === b.resource &&
        b.day === day &&
        b.time === t,
    );
  return (
    <main className={"desk " + (r ? "night" : "day")}>
      <div className="dbnav">
        <a href="/">{brand}</a>
        <a href="/account">Account</a>
        <a href="/manage">{r ? "Edit menu" : "Edit listings"}</a>
        <a href="/?book=1">{r ? "New reservation" : "New viewing"}</a>
      </div>
      <div className="dtop">
        <div>
          <small>{r ? "PARIS" : "SPAIN"} LOCAL TIME · OPERATIONS</small>
          <h1>{r ? "Service book" : "Viewing desk"}</h1>
        </div>
        <div className="dactions">
          <button
            disabled={busy}
            onClick={() => {
              clear();
              tell("");
              demo(sample ? null : examples());
            }}
          >
            {sample ? "Return to my bookings" : "Try sample week"}
          </button>
          {sample ? (
            <button
              onClick={() => {
                clear();
                demo(examples());
                tell("Sample reset");
              }}
            >
              Reset sample
            </button>
          ) : (
            <button disabled={busy} onClick={() => sync()}>
              Refresh
            </button>
          )}
        </div>
      </div>
      {sample && (
        <p>Practice schedule · Changes to examples stay on this page.</p>
      )}
      <div role="status">{busy ? "Syncing…" : notice}</div>
      <div className="dgrid">
        <div className="stats">
          {[
            [r ? "Reservations" : "Viewings", active.length],
            [
              r ? "Guests" : "Pending",
              r
                ? active.reduce((n, a) => n + a.guests, 0)
                : active.filter((a) => a.status === "Requested").length,
            ],
            [
              r ? "Tables tomorrow" : "Confirmed",
              r
                ? count(local(1))
                : active.filter((a) => a.status === "Confirmed").length,
            ],
            ["Cancelled", data.length - active.length],
          ].map(([title, n]) => (
            <div key={title}>
              <span>{title}</span>
              <b>{n}</b>
            </div>
          ))}
        </div>
        <div className="week">
          <b>Next seven days</b>
          <div>
            {dates.map((d) => (
              <button
                disabled={closed(d)}
                key={d}
                onClick={() => {
                  clear();
                  focus(date === d ? "" : d);
                }}
                aria-pressed={date === d}
                aria-label={dayLabel(d) + " · " + count(d) + " bookings"}
              >
                <span>{closed(d) ? "–" : count(d)}</span>
                <i
                  style={{
                    height: Math.max(
                      2,
                      (count(d) * 65) / Math.max(1, ...dates.map(count)),
                    ),
                  }}
                />
                <span>{dayLabel(d).slice(0, 3)}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="dfilters">
        <input
          type="search"
          aria-label="Search bookings"
          placeholder={
            r ? "Table, time or reference" : "Property, time or reference"
          }
          value={query}
          onChange={(e) => search(e.target.value)}
        />
        <input
          aria-label="Filter date"
          type="date"
          value={date}
          onChange={(e) => focus(e.target.value)}
        />
        <select
          aria-label="Status"
          value={filter}
          onChange={(e) => status(e.target.value)}
        >
          {[
            "All",
            ...(r ? [] : ["Requested"]),
            "Confirmed",
            "Completed",
            "Cancelled",
          ].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <button onClick={clear}>Clear</button>
        <button disabled={!sorted.length} onClick={download}>
          Export CSV
        </button>
      </div>
      {sorted.length === 0 && !busy && (
        <div className="empty">
          {data.length
            ? "No bookings match your filters."
            : "No bookings yet. Explore a sample week or create a booking."}
        </div>
      )}
      {sorted.map((a) => (
        <div className="drecord" key={a.id}>
          <div className="drow">
            <div>
              {dayLabel(a.day)}
              <small>{a.time}</small>
            </div>
            <div>
              {resources[a.resource]}
              <small>
                {r
                  ? a.guests + (a.guests === 1 ? " guest · " : " guests · ")
                  : ""}
                {a.id.slice(0, 8).toUpperCase()}
              </small>
            </div>
            <span className={"tag " + a.status}>{a.status}</span>
            <div className="dactions">
              {a.status === "Confirmed" && !sample && (
                <button disabled={busy} onClick={() => sync("complete", a)}>
                  Complete
                </button>
              )}
              {a.status === "Requested" && !sample && (
                <button disabled={busy} onClick={() => sync("decline", a)}>
                  Decline
                </button>
              )}
              {!["Cancelled", "Completed"].includes(a.status) &&
                (cancel === a.id ? (
                  <>
                    <button disabled={busy} onClick={() => sync("cancel", a)}>
                      Confirm cancellation
                    </button>
                    <button onClick={() => ask("")}>Keep</button>
                  </>
                ) : (
                  <>
                    {a.status === "Requested" && (
                      <button
                        disabled={busy}
                        onClick={() => sync("confirm", a)}
                      >
                        Approve
                      </button>
                    )}
                    <button
                      onClick={() => {
                        select(edit === a.id ? "" : a.id);
                        setDay(a.day);
                        setTime(a.time);
                        ask("");
                      }}
                    >
                      {edit === a.id ? "Close" : "Reschedule"}
                    </button>
                    <button
                      onClick={() => {
                        ask(a.id);
                        select("");
                      }}
                    >
                      Cancel
                    </button>
                  </>
                ))}
            </div>
          </div>
          {a.contact && (
            <details>
              <summary>{a.contact}</summary>
              <p>{a.note}</p>
              {a.selection &&
                JSON.parse(a.selection).map(
                  (v: { name: string; price: number; quantity: number }) => (
                    <div key={v.name}>
                      {v.quantity} × {v.name} · €
                      {(v.quantity * v.price).toLocaleString("en-US")}
                    </div>
                  ),
                )}
              <p>{a.log}</p>
            </details>
          )}
          {edit === a.id && (
            <div className="move">
              <input
                type="date"
                aria-label="New date"
                value={day}
                min={local(1)}
                max={local(90)}
                onChange={(e) => setDay(e.target.value)}
              />
              <select
                aria-label="New time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
              >
                {slots.map((t) => (
                  <option key={t} disabled={occupied(a, t)} value={t}>
                    {t}
                    {occupied(a, t) ? " · Taken" : ""}
                  </option>
                ))}
              </select>
              <button
                disabled={
                  busy ||
                  !day ||
                  day <= local(0) ||
                  day > local(90) ||
                  closed(day) ||
                  occupied(a, time) ||
                  (a.day === day && a.time === time)
                }
                onClick={() => sync("move", a)}
              >
                Save change
              </button>
              <small>
                {closed(day)
                  ? "Closed Sundays and Mondays"
                  : occupied(a, time)
                    ? "Slot taken"
                    : r
                      ? "Choose a new sitting."
                      : "New times require approval."}
              </small>
            </div>
          )}
        </div>
      ))}
    </main>
  );
}
