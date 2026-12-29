"use client";
import { useState, useRef, useEffect } from "react";

import { useCatalog } from "./useCatalog";
import Schedule from "./Schedule";
import Journey from "./Journey";

function Dinner({ reserve }: { reserve: () => void }) {
  const { items, fault } = useCatalog();
  const dishes = items.map((v) => [v.name, v.description, v.price]),
    images = items.map((v) => v.image);
  const courses = [dishes.slice(0, 3), dishes.slice(3, 6), dishes.slice(6)];
  const [course, select] = useState(1),
    [plan, update] = useState<number[]>(Array(9).fill(0)),
    [ready, init] = useState(false);
  useEffect(() => {
    try {
      const data = JSON.parse(localStorage.getItem("elan-menu") || "null");
      if (
        Array.isArray(data) &&
        data.length === 9 &&
        data.every((n) => Number.isInteger(n) && n >= 0 && n <= 12)
      )
        update(data);
    } catch {}
    init(true);
  }, []);
  useEffect(() => {
    if (ready)
      try {
        localStorage.setItem("elan-menu", JSON.stringify(plan));
      } catch {}
  }, [plan, ready]);
  const total = plan.reduce((n, q, i) => n + q * Number(dishes[i][2]), 0);
  const change = (idx: number, x: number) =>
    update((prev) =>
      prev.map((n, i) => (i === idx ? Math.min(12, Math.max(0, n + x)) : n)),
    );
  const [feature, focus] = useState(0);
  const detail = useRef<HTMLDialogElement>(null);
  const notes = [
    "Fine slices of raw scallop with cold apple and bright beads of citrus.",
    "Earthy roots, creamy goat cheese and a little crunch from toasted walnuts.",
    "A clear broth of slowly caramelised onions, finished with a crisp cheese toast.",
    "The duck rests while its pan juices reduce with sour cherries.",
    "Crisp skin, tender leeks and a warm emulsion of lemon and butter.",
    "Hand-folded pasta with a smooth celeriac filling and toasted sage.",
    "Break the chocolate shell to release the warm centre into cold vanilla cream.",
    "Caramelised pear baked under pastry, turned out while warm.",
    "A crisp meringue shell filled with whipped cream and winter citrus.",
  ];
  function step(i: number) {
    return (
      <div className="step">
        {!items[i].available && <span>Sold out</span>}
        {plan[i] > 0 && (
          <>
            <button
              aria-label={"Remove one " + dishes[i][0]}
              onClick={() => change(i, -1)}
            >
              −
            </button>
            {plan[i]}
          </>
        )}
        <button
          aria-label={"Add " + dishes[i][0]}
          disabled={plan[i] >= 12 || !items[i].available}
          onClick={() => change(i, 1)}
        >
          +
        </button>
      </div>
    );
  }
  return (
    <section id="menu">
      {fault && <p>{fault}</p>}
      <div className="menuheading">
        <div>
          <span className="micro">À la carte</span>
          <h2>Plan your dinner</h2>
        </div>
        <div className="flex gap-6 tabs">
          {["Starters", "Mains", "Desserts"].map((t, i) => (
            <button
              aria-pressed={course === i}
              onClick={() => select(i)}
              key={t}
            >
              {t}
            </button>
          ))}
        </div>
      </div>
      <div className="dishgrid" key={course}>
        {courses[course].map(([name, desc, price], k) => {
          const i = 3 * course + k;
          return (
            <article key={name}>
              <button
                className="dishpic"
                aria-label={"Discover " + name}
                onClick={() => {
                  focus(i);
                  detail.current?.showModal();
                }}
              >
                <img src={"/" + images[i] + ".webp"} alt={String(name)} />
                <span>View dish</span>
              </button>
              <div className="flex justify-between items-center gap-2 mt-6">
                <h3>{name}</h3>€{price}
              </div>
              <p>{desc}</p>
              {step(i)}
            </article>
          );
        })}
      </div>
      <dialog
        className="dishdetail"
        ref={detail}
        aria-label="Dish details"
        onClick={(e) => {
          if (e.target === detail.current) detail.current.close();
        }}
      >
        <div>
          <button
            className="close"
            aria-label="Close dish"
            onClick={() => detail.current?.close()}
          >
            ×
          </button>
          <img
            alt={String(dishes[feature][0])}
            src={"/" + images[feature] + ".webp"}
          />
          <div>
            <span className="micro">€{dishes[feature][2]}</span>
            <h2>{dishes[feature][0]}</h2>
            <p>{notes[feature]}</p>
            <div className="flex items-center gap-4 justify-between">
              {step(feature)}
              <button className="link" onClick={() => detail.current?.close()}>
                Back to menu
              </button>
            </div>
          </div>
        </div>
      </dialog>
      <div className="bill">
        <div className="flex justify-between gap-5 items-center">
          <h3>Your selection</h3>
          <h3 aria-live="polite">€{total}</h3>
        </div>
        {total === 0 ? (
          <p>Use + to build a menu and see the total for your table.</p>
        ) : (
          <>
            {plan.map(
              (q, i) =>
                q > 0 && (
                  <div key={i} className="lineitem">
                    <span>{dishes[i][0]}</span>
                    {step(i)}
                    <span>€{Number(dishes[i][2]) * q}</span>
                  </div>
                ),
            )}
            <p>
              Included with your reservation for planning. No order is placed.
            </p>
            <div className="flex gap-5 flex-wrap">
              <button className="solid" onClick={reserve}>
                Reserve a table
              </button>
              <button onClick={() => update(Array(9).fill(0))}>
                Clear menu
              </button>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
import Tour from "./Tour";
export default function Page() {
  const [table, prefer] = useState(-1);
  const [open, toggle] = useState(false),
    [booking, show] = useState(false);
  const modal = useRef<HTMLDialogElement>(null);
  function reserve() {
    prefer(-1);
    toggle(false);
    show(true);
    modal.current?.showModal();
  }
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.has("book")) {
      reserve();
      if (/^[0-7]$/.test(params.get("pick") || ""))
        prefer(Number(params.get("pick")));
    }
  }, []);
  return (
    <main id="home">
      <Journey
        book={reserve}
        more={() => document.getElementById("menu")?.scrollIntoView()}
        tour={
          <Tour
            book={(i) => {
              reserve();
              prefer(i);
            }}
          />
        }
      >
        <header className="flex justify-between items-center">
          <a className="logo" href="#home" onClick={() => toggle(false)}>
            ÉLAN<small>DINING</small>
          </a>
          <nav className={open ? "expanded" : ""}>
            {["Home", "Menu", "Our story", "Account"].map((t, i) => (
              <a
                href={["#home", "#menu", "#story", "/account"][i]}
                key={t}
                onClick={() => toggle(false)}
              >
                {t}
              </a>
            ))}
          </nav>
          <button className="outlineBtn" onClick={reserve}>
            Reserve a table
          </button>
          <button
            className="hamb"
            aria-label="Toggle navigation"
            aria-expanded={open}
            onClick={() => toggle(!open)}
          >
            {open ? (
              "×"
            ) : (
              <>
                <i />
                <i />
              </>
            )}
          </button>
        </header>
      </Journey>

      <Dinner reserve={reserve} />
      <section id="story" className="blockrow">
        <div className="atelier">
          <img src="/p0.webp" alt="Candlelit tables in Saint-Germain" />
          <img src="/b3.webp" alt="A chef finishing the scallops" />
        </div>
        <div>
          <span className="micro">Our story</span>
          <h2>At our table</h2>
          <p>
            Élan began with a Sunday ritual. We would walk the market in
            Saint-Germain, choose what looked best and invite friends over for
            dinner.
          </p>
          <p>
            We still write the menu that way. When the first sour cherries
            arrive, we simmer them down for the duck. When pears come into
            season, they go straight into the tarte Tatin.
          </p>
          <button className="link" onClick={reserve}>
            Reserve a table
          </button>
        </div>
      </section>
      <footer id="visit" className="text-center">
        <span className="micro">Visit us</span>
        <h2>Saint-Germain-des-Prés</h2>
        <p>Paris, France · 6th arrondissement</p>
        <p>
          Tuesday to Saturday · 18:30 – 23:00
          <br />
          Dinner sittings at 18:30 and 20:30
        </p>
        <button className="solid" onClick={reserve}>
          Reserve a table
        </button>
        <div>
          <a href="/desk" className="underline">
            Staff dashboard
          </a>{" "}
          · A fictional restaurant by WALI.{" "}
          <a href="/project" className="underline">
            Case study
          </a>
        </div>
      </footer>
      <dialog
        ref={modal}
        aria-label="Reserve a table"
        onClose={() => show(false)}
        onClick={(e) => {
          if (e.target === modal.current) modal.current.close();
        }}
      >
        <div>
          <button
            className="close"
            aria-label="Close"
            onClick={() => modal.current?.close()}
          >
            ×
          </button>
          {booking && <Schedule initial={table} />}
        </div>
      </dialog>
    </main>
  );
}
