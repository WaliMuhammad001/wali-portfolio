"use client";
import { useState } from "react";
import { useCatalog, Item, post } from "../useCatalog";
import cfg from "../../schedule.json";
import "../desk/desk.css";
import "../portal.css";
const r = cfg.restaurant;
function Editor({ value, save }: { value: Item; save: (v: Item) => void }) {
  const [item, set] = useState(value),
    [msg, say] = useState(""),
    [busy, wait] = useState(false);
  const dirty = JSON.stringify(value) !== JSON.stringify(item);
  return (
    <form
      className="editor"
      onChange={() => say("")}
      onSubmit={async (e) => {
        e.preventDefault();
        wait(true);
        try {
          const { version } = await post("/api/catalog", item);
          const next = {
            ...item,
            version,
            description: item.description.trim(),
          };
          set(next);
          save(next);
          say("Saved");
        } catch (err) {
          say(err instanceof Error ? err.message : "Save failed");
        } finally {
          wait(false);
        }
      }}
    >
      <img src={"/" + value.image + ".webp"} alt="" />
      <div>
        <h3>{value.name}</h3>
        <label>
          Description
          <textarea
            maxLength={500}
            required
            value={item.description}
            onChange={(e) => set({ ...item, description: e.target.value })}
          />
        </label>
      </div>
      <div>
        <label>
          Price in euros
          <input
            required
            type="number"
            step={1}
            min={1}
            max={1000000000}
            value={item.price || ""}
            onChange={(e) => set({ ...item, price: Number(e.target.value) })}
          />
        </label>
        <label>
          Status
          <select
            value={item.available}
            onChange={(e) => set({ ...item, available: +e.target.value })}
          >
            <option value={1}>{r ? "On menu" : "Accept viewings"}</option>
            <option value={0}>{r ? "Sold out" : "Pause viewings"}</option>
          </select>
        </label>
        <button disabled={!dirty || busy}>
          {busy ? "Saving…" : "Save changes"}
        </button>
        <span role="status">{msg}</span>
      </div>
    </form>
  );
}
export default function Manage() {
  const { items, update, identity, fault } = useCatalog();
  return (
    <main className={"desk " + (r ? "night" : "day")}>
      <div className="dbnav">
        <a href="/">{r ? "Élan Dining" : "Altura Estates"}</a>
        <a href="/desk">Dashboard</a>
      </div>
      <div className="dtop">
        <h1>{r ? "Menu editor" : "Property editor"}</h1>
      </div>
      <p>
        {fault ||
          "Changes apply to new visits. Existing bookings keep their original selection."}
      </p>
      {identity?.account?.staff &&
        items.map((v) => (
          <Editor
            key={v.item}
            value={v}
            save={(next) =>
              update((list) =>
                list.map((x) => (x.item === next.item ? next : x)),
              )
            }
          />
        ))}
    </main>
  );
}
