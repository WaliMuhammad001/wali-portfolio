"use client";
import { useState, useEffect, useRef } from "react";
import { useCatalog } from "./useCatalog";
import Schedule from "./Schedule";
import Tour from "./Tour";
import Journey from "./Journey";

const baseHomes = [
  {
    name: "Villa Serena",
    city: "Marbella",
    type: "Villa",
    price: 4850000,
    bed: 5,
    bath: 6,
    size: 620,
    id: 4,
    desc: "An infinity pool follows the edge of the hillside. Inside, sliding glass walls open the living room to a shaded terrace overlooking the coast.",
  },
  {
    name: "Casa Vedrà",
    city: "Ibiza",
    type: "Penthouse",
    price: 2450000,
    bed: 3,
    bath: 3,
    size: 210,
    id: 0,
    desc: "Spend long afternoons on a private rooftop terrace with views of Es Vedrà. A pergola shades the outdoor dining area.",
  },
  {
    name: "Finca Oliva",
    city: "Mallorca",
    type: "Finca",
    price: 3650000,
    bed: 4,
    bath: 4,
    size: 405,
    id: 1,
    desc: "A traditional stone farmhouse with sage shutters and a garden of lavender and cypress. The kitchen opens onto a courtyard beside the pool.",
  },
  {
    name: "Villa Luna",
    city: "Marbella",
    type: "Villa",
    price: 5950000,
    bed: 6,
    bath: 7,
    size: 710,
    id: 2,
    desc: "Curved balconies frame the mountains above Marbella. Two floors of glass bring the evening light into the main suite and living spaces.",
  },
  {
    name: "Palma Marina",
    city: "Mallorca",
    type: "Penthouse",
    price: 1850000,
    bed: 2,
    bath: 2,
    size: 165,
    id: 3,
    desc: "A waterfront home with broad views across the marina. Warm walnut cabinetry and pale stone floors carry through to the two bedroom suites.",
  },
];
const paths = {
  heart:
    "M12 21C8 17 2 13 2 7.8A5.4 5.4 0 0 1 12 5a5.4 5.4 0 0 1 10 2.8C22 13 16 17 12 21Z",
  pin: "M12 22S4 14 4 9a8 8 0 1 1 16 0c0 5-8 13-8 13Z M15 9a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z",
  house: "M2 11 12 2l10 9M5 9v12h5v-7h4v7h5V9",
  price: "M3 3h10l9 9-10 10-9-9Z M10 8a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z",
  search: "M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0ZM16 16l6 6",
  down: "M6 9l6 6 6-6",
  prev: "M15 5l-7 7 7 7",
  next: "M9 5l7 7-7 7",
  menu: "M2 8h20M2 16h20",
  close: "M5 5l14 14M19 5 5 19",
};
function Icon({ n, fill = false }: { n: keyof typeof paths; fill?: boolean }) {
  return (
    <svg
      aria-hidden
      width="22"
      height="22"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth="1.55"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill={fill ? "currentColor" : "none"}
    >
      <path d={paths[n]} />
    </svg>
  );
}
const euros = (n: number) => "€" + n.toLocaleString("en-US");
const filters = [
  ["Location", "All locations", "Marbella", "Mallorca", "Ibiza"],
  ["Property type", "All types", "Villa", "Penthouse", "Finca"],
  [
    "Max price",
    "No limit",
    "€2,000,000",
    "€3,000,000",
    "€4,000,000",
    "€5,000,000",
  ],
];
const rooms = [
  ["Pool terrace", "Living room", "Main suite"],
  ["Roof terrace", "Living room", "Main suite"],
  ["Courtyard", "Kitchen", "Main suite"],
  ["Villa exterior", "Pool lounge", "Main suite"],
  ["Living room", "Kitchen", "Main suite"],
];
const blank = ["", "", ""];
function Brand() {
  return (
    <a href="#top" className="brand">
      <svg
        width="49"
        height="45"
        viewBox="0 0 54 48"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        aria-hidden
      >
        <path d="M2 44 23 4l21 40H24l10-19M12 44 33 4l20 40M17 34h21" />
      </svg>
      <span>
        ALTURA<small>ESTATES</small>
      </span>
    </a>
  );
}
export default function Page() {
  const { items, identity, fault } = useCatalog();
  const homes = baseHomes.map((h, i) => ({
    ...h,
    desc: items[i].description,
    price: items[i].price,
    available: items[i].available,
  }));
  const [fav, setFav] = useState<number[]>([]),
    [saved, only] = useState(false),
    [form, edit] = useState(blank),
    [query, apply] = useState(blank),
    [sort, order] = useState("Featured"),
    [index, slide] = useState(0),
    [pick, choose] = useState(0),
    [view, mode] = useState(""),
    [nav, toggle] = useState(false),
    [pair, setPair] = useState([0, 1]),
    [copied, copy] = useState(""),
    [link, setLink] = useState("");
  const [photo, showPhoto] = useState(0);
  const touch = useRef(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const current = homes[pick];
  useEffect(() => {
    try {
      const ids = JSON.parse(localStorage.getItem("altura-saved") || "[]");
      if (Array.isArray(ids)) setFav(ids);
    } catch {}
    const url = new URL(location.href);
    const values = filters.map((f, i) => {
      const value = url.searchParams.get("f" + i) || "";
      return f.slice(2).includes(value) ? value : "";
    });
    if (url.searchParams.has("book"))
      open(
        /^[0-4]$/.test(url.searchParams.get("pick") || "")
          ? Number(url.searchParams.get("pick"))
          : 0,
        "book",
      );
    const ref = url.searchParams.get("home");
    if (ref && /^[0-4]$/.test(ref)) {
      slide(+ref);
      open(+ref);
    }
    const ids = url.searchParams.get("compare");
    if (ids && /^[0-4],[0-4]$/.test(ids) && ids[0] !== ids[2]) {
      setPair(ids.split(",").map(Number));
      open(0, "compare");
    } else if (values.some(Boolean) || url.searchParams.has("results")) {
      const sortKey = url.searchParams.get("sort");
      if (
        sortKey &&
        ["Price low to high", "Price high to low"].includes(sortKey)
      )
        order(sortKey);
      search(values);
    }
  }, []);
  function heart(id: number) {
    const selected = fav.includes(id);
    return (
      <button
        className="heart"
        aria-pressed={selected}
        aria-label={(selected ? "Unsave " : "Save ") + homes[id].name}
        onClick={() => {
          const ids = selected ? fav.filter((x) => x !== id) : [...fav, id];
          setFav(ids);
          try {
            localStorage.setItem("altura-saved", JSON.stringify(ids));
          } catch {}
        }}
      >
        <Icon n="heart" fill={selected} />
      </button>
    );
  }
  function open(id: number, step = "details") {
    toggle(false);
    choose(id);
    showPhoto(0);
    mode(step);
    copy("");
    setLink("");
    dialog.current?.showModal();
    dialog.current?.scrollTo(0, 0);
  }
  function search(values = blank, likes = false) {
    toggle(false);
    copy("");
    setLink("");
    edit(values);
    apply(values);
    only(likes);
    document.getElementById("properties")?.scrollIntoView();
  }
  const results = homes
    .map((h, i) => ({ ...h, i }))
    .filter(
      (h) =>
        (!saved || fav.includes(h.i)) &&
        (!query[0] || h.city === query[0]) &&
        (!query[1] || h.type === query[1]) &&
        (!query[2] || h.price <= Number(query[2].replace(/\D/g, ""))),
    )
    .sort((a, b) =>
      sort === "Featured"
        ? 0
        : (a.price - b.price) * (sort === "Price low to high" ? 1 : -1),
    );
  async function share(compare: boolean) {
    const url = new URL(location.pathname, location.origin);
    if (view === "details") url.searchParams.set("home", String(pick));
    else if (compare) url.searchParams.set("compare", pair.join(","));
    else {
      url.searchParams.set("results", "1");
      query.forEach((x, i) => {
        if (x) url.searchParams.set("f" + i, x);
      });
      url.searchParams.set("sort", sort);
    }
    try {
      await navigator.clipboard.writeText(url.href);
      copy("Link copied");
    } catch {
      setLink(url.href);
    }
  }
  const shareUI = (
    <>
      <button className="underline" onClick={() => share(view === "compare")}>
        {copied || "Copy link"}
      </button>
      {link && (
        <input
          readOnly
          aria-label="Share link"
          value={link}
          onFocus={(e) => e.target.select()}
        />
      )}
    </>
  );
  function compareHome(i: number) {
    setPair([i, results.find((h) => h.i !== i)?.i ?? (i === 0 ? 1 : 0)]);
    open(i, "compare");
  }
  return (
    <main id="top">
      <Journey
        book={() => open(0, "book")}
        more={() => open(0)}
        tour={<Tour book={() => open(0, "book")} />}
      >
        <header className="flex items-center justify-between">
          <Brand />
          <nav className={nav ? "show" : ""}>
            <button onClick={() => search()}>Properties</button>
            <button onClick={() => open(0, "compare")}>Compare</button>
            <a href="#locations" onClick={() => toggle(false)}>
              Locations
            </a>
            <a href="/account" onClick={() => toggle(false)}>
              Account
            </a>
          </nav>
          <div className="flex items-center tools">
            <button
              aria-label={"Saved homes, " + fav.length}
              className="flex items-center gap-2"
              onClick={() => search(blank, true)}
            >
              <Icon n="heart" fill={fav.length > 0} />
              <span>Saved</span>
              {fav.length > 0 && fav.length}
            </button>
            <button className="primary" onClick={() => open(0, "book")}>
              Book a viewing
            </button>
            <button
              aria-label="Toggle menu"
              aria-expanded={nav}
              className="mobile"
              onClick={() => toggle(!nav)}
            >
              <Icon n={nav ? "close" : "menu"} />
            </button>
          </div>
        </header>
      </Journey>
      <form
        className="finder"
        onSubmit={(e) => {
          e.preventDefault();
          search(form);
        }}
      >
        {filters.map(([label, ...options], i) => (
          <label key={label}>
            <Icon n={(["pin", "house", "price"] as const)[i]} />
            <span>
              {label}
              <select
                value={form[i]}
                onChange={(e) =>
                  edit(form.map((v, j) => (j === i ? e.target.value : v)))
                }
              >
                {options.map((x, k) => (
                  <option key={x} value={k ? x : ""}>
                    {x}
                  </option>
                ))}
              </select>
            </span>
            <Icon n="down" />
          </label>
        ))}
        <button className="primary">
          <Icon n="search" />
          Search homes
        </button>
      </form>
      <section id="properties" className="wrap">
        {fault && <p>{fault}</p>}
        <div className="flex justify-between items-center flex-wrap gap-4">
          <h2>
            {saved
              ? "Saved homes"
              : query.some(Boolean)
                ? "Search results"
                : "Featured properties"}
          </h2>
          <div className="flex items-center gap-5">
            {!saved && shareUI}
            <select
              className="sort"
              aria-label="Sort by"
              value={sort}
              onChange={(e) => {
                order(e.target.value);
                copy("");
                setLink("");
              }}
            >
              {["Featured", "Price low to high", "Price high to low"].map(
                (s) => (
                  <option key={s}>{s}</option>
                ),
              )}
            </select>
          </div>
        </div>
        {(saved || query.some(Boolean)) && (
          <div className="mt-5" aria-live="polite">
            {results.length} {results.length === 1 ? "home" : "homes"}{" "}
            {query.some(Boolean) && "· "} {query.filter(Boolean).join(" · ")}{" "}
            <button className="underline ml-4" onClick={() => search()}>
              Show all homes
            </button>
          </div>
        )}
        {!results.length && (
          <p className="my-10">
            {saved
              ? "Tap the heart on a home to save it on this device."
              : "No homes match these filters. Try a higher budget or a different location."}
          </p>
        )}
        <div className="cards" data-count={results.length}>
          {results.map((h) => (
            <article key={h.id}>
              <button className="text-left w-full" onClick={() => open(h.i)}>
                <div className="crop">
                  <img src={"/" + h.id + ".webp"} alt="" />
                  <img
                    loading="lazy"
                    className="peek"
                    src={"/room" + h.i * 2 + ".webp"}
                    alt=""
                  />
                </div>
                <div className="meta">
                  {h.city} · {h.type}
                  {!h.available && " · Viewings paused"}
                </div>
                <h3>{h.name}</h3>
                <p>
                  {h.bed} beds　{h.bath} baths　{h.size} m²
                </p>
                <div className="mt-3">{euros(h.price)}</div>
              </button>
              {heart(h.i)}
              <button
                className="compareBtn"
                onClick={() => compareHome(h.i)}
                aria-label={"Compare " + h.name}
              >
                Compare
              </button>
            </article>
          ))}
        </div>
      </section>
      <section className="edit">
        <div>
          <div className="eyebrow">Inside the collection</div>
          <h2>
            Rooms with
            <br />
            <em>a view.</em>
          </h2>
          <p>Select a home to explore the interiors.</p>
          {homes.map((h, i) => (
            <button
              key={i}
              onClick={() => open(i)}
              onMouseEnter={() => slide(i)}
              onFocus={() => slide(i)}
              aria-current={index === i}
            >
              {h.name}
              <small>{h.city}</small>
            </button>
          ))}
        </div>
        <div className="spread" key={index}>
          <img
            loading="lazy"
            src={"/room" + 2 * index + ".webp"}
            alt={rooms[index][1]}
          />
          <img
            loading="lazy"
            src={"/room" + (2 * index + 1) + ".webp"}
            alt={rooms[index][2]}
          />
        </div>
      </section>
      <section id="locations" className="wrap">
        <h2>Explore by location</h2>
        <div className="places">
          {["Marbella", "Mallorca", "Ibiza"].map((c, i) => (
            <button key={c} onClick={() => search([c, "", ""])}>
              <img src={"/" + [2, 1, 0][i] + ".webp"} alt="" />
              <strong>{c}</strong>
              <span>
                {
                  [
                    "Hillside villas above the Costa del Sol",
                    "Stone farmhouses and marina views",
                    "Terraces overlooking the Balearic Sea",
                  ][i]
                }
              </span>
              <u>
                {homes.filter((h) => h.city === c).length}{" "}
                {i === 2 ? "home" : "homes"}
              </u>
            </button>
          ))}
        </div>
      </section>
      <footer id="about" className="wrap">
        <Brand />
        <p>
          Altura Estates brings together coastal homes across southern Spain and
          the Balearic Islands. Compare locations, save a shortlist and plan a
          private viewing.
        </p>
        <p>
          A portfolio concept by WALI. All listings, images and prices are
          illustrative. Viewing requests stay in this project.{" "}
          {identity?.account?.staff && (
            <a className="underline" href="/desk">
              Agent desk
            </a>
          )}{" "}
          <a className="underline" href="/project">
            Case study
          </a>
        </p>
      </footer>
      <dialog
        className={
          view === "compare" ? "wide" : view === "details" ? "residence" : ""
        }
        onKeyDown={(e) => {
          if (view === "details" && ["ArrowLeft", "ArrowRight"].includes(e.key))
            showPhoto((p) => (p + (e.key === "ArrowLeft" ? 2 : 1)) % 3);
        }}
        onClose={() => {
          mode("");
          copy("");
          setLink("");
        }}
        ref={dialog}
        aria-label="Property and viewing"
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current?.close();
        }}
      >
        <div>
          <button
            className="close"
            aria-label="Close"
            onClick={() => dialog.current?.close()}
          >
            <Icon n="close" />
          </button>
          {view === "compare" ? (
            <div className="pad">
              <div className="meta">Property comparison</div>
              <h2>Side by side</h2>
              <div className="twin">
                {pair.map((i, j) => {
                  const h = homes[i],
                    other = homes[pair[1 - j]];
                  return (
                    <div key={j}>
                      <select
                        aria-label={"Property " + (j + 1)}
                        value={i}
                        onChange={(e) => {
                          setPair(
                            pair.map((v, k) => (j === k ? +e.target.value : v)),
                          );
                          copy("");
                          setLink("");
                        }}
                      >
                        {homes.map((item, k) => (
                          <option
                            key={k}
                            disabled={pair[1 - j] === k}
                            value={k}
                          >
                            {item.name}
                          </option>
                        ))}
                      </select>
                      <img src={"/" + h.id + ".webp"} alt={h.name} />
                      <small>
                        {h.city} · {h.type}
                        {!h.available && " · Viewings paused"}
                      </small>
                      {[
                        "Price",
                        "Price / m²",
                        "Floor area",
                        "Bedrooms",
                        "Bathrooms",
                      ].map((label, k) => {
                        const metric = (v: typeof h) =>
                          [
                            v.price,
                            Math.round(v.price / v.size),
                            v.size,
                            v.bed,
                            v.bath,
                          ][k];
                        const n = metric(h),
                          max = Math.max(n, metric(other));
                        return (
                          <div className="metric" key={label}>
                            <small>{label}</small>
                            <strong>
                              {k < 2 ? euros(n) : n + (k === 2 ? " m²" : "")}
                            </strong>
                            <div>
                              <i style={{ width: (n / max) * 100 + "%" }} />
                            </div>
                          </div>
                        );
                      })}
                      <button
                        className="primary"
                        onClick={() => open(i, "book")}
                      >
                        Book a viewing
                      </button>
                    </div>
                  );
                })}
              </div>
              <p>
                {homes[pair[0]].price < homes[pair[1]].price
                  ? homes[pair[0]].name
                  : homes[pair[1]].name}{" "}
                costs{" "}
                {euros(Math.abs(homes[pair[0]].price - homes[pair[1]].price))}{" "}
                less.
              </p>
              {shareUI}
            </div>
          ) : view === "details" ? (
            <>
              <div
                className="room"
                onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
                onTouchEnd={(e) => {
                  const dx = e.changedTouches[0].clientX - touch.current;
                  if (Math.abs(dx) > 55)
                    showPhoto((p) => (p + (dx > 0 ? 2 : 1)) % 3);
                }}
              >
                <img
                  key={photo}
                  src={
                    photo
                      ? "/room" + (2 * pick + photo - 1) + ".webp"
                      : "/" + current.id + ".webp"
                  }
                  alt={current.name + " · " + rooms[pick][photo]}
                />
                <div className="roomBar">
                  <button
                    aria-label="Previous room"
                    onClick={() => showPhoto((photo + 2) % 3)}
                  >
                    <Icon n="prev" />
                  </button>
                  <span aria-live="polite">
                    {rooms[pick][photo]} · {photo + 1}/3
                  </span>
                  <button
                    aria-label="Next room"
                    onClick={() => showPhoto((photo + 1) % 3)}
                  >
                    <Icon n="next" />
                  </button>
                </div>
              </div>
              <div className="pad">
                <div className="meta">
                  {current.city} · {current.type}
                  {!current.available && " · Viewings paused"}
                </div>
                <h2>{current.name}</h2>
                <p>
                  {current.bed} beds · {current.bath} baths · {current.size} m²
                </p>
                <p>{current.desc}</p>
                <h3>{euros(current.price)}</h3>
                <p>{euros(Math.round(current.price / current.size))} per m²</p>
                <div className="mt-4 flex flex-wrap gap-5">
                  <button
                    onClick={() => compareHome(pick)}
                    className="underline"
                  >
                    Compare
                  </button>
                  {shareUI}
                </div>
                <div className="flex gap-4 mt-5">
                  <button
                    className="primary"
                    onClick={() => open(pick, "book")}
                  >
                    Book a viewing
                  </button>
                  {heart(pick)}
                </div>
              </div>
            </>
          ) : view === "book" ? (
            <div className="pad">
              <Schedule initial={pick} />
            </div>
          ) : null}
        </div>
      </dialog>
    </main>
  );
}
