"use client";
import { useEffect, useRef, useState, ReactNode } from "react";
import config from "../schedule.json";
import "./journey.css";
const dining = config.restaurant;
const chapters = dining
  ? [
      ["The salon", "Saint-Germain · Paris", "Élan", "Dining", ""],
      [
        "The kitchen",
        "At the pass",
        "The final",
        "touch.",
        "The kitchen falls quiet for a moment as the chef finishes each plate.",
      ],
      [
        "The signature",
        "The main course",
        "Duck",
        "breast.",
        "Sour cherry jus, parsnip and wood sorrel.",
      ],
      [
        "Your table",
        "Dinner in Paris",
        "Stay for",
        "the evening.",
        "Tuesday to Saturday · 18:30 and 20:30",
      ],
    ]
  : [
      ["Pool terrace", "Marbella · Spain", "Villa", "Serena", ""],
      [
        "Living room",
        "The living room",
        "Open to",
        "the sea.",
        "Limestone, oak and a wall of glass that slides away into the terrace.",
      ],
      [
        "Main suite",
        "The main suite",
        "Above",
        "the coast.",
        "Soft linen, warm timber and a private view of the Mediterranean.",
      ],
      [
        "Private viewing",
        "Villa Serena · Marbella",
        "See it",
        "in person.",
        "5 bedrooms　 6 baths　 620 m²",
      ],
    ];
const photos = dining
  ? ["arrival", "chef", "duck", "p0"]
  : ["arrival", "room0", "room1", "4"];
export default function Journey({
  children,
  book,
  more,
  tour,
}: {
  children: ReactNode;
  book: () => void;
  more: () => void;
  tour: ReactNode;
}) {
  const root = useRef<HTMLDivElement>(null),
    jump = useRef<(n: number) => void>(() => {});
  const [index, set] = useState(0);
  useEffect(() => {
    const host = root.current!,
      stage = host.querySelector<HTMLElement>(".theatre")!,
      canvas = host.querySelector("canvas")!,
      still = host.querySelector<HTMLElement>(".poster")!,
      pages = Array.from(host.querySelectorAll<HTMLElement>(".caption"));
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const clamp = (s: number) => Math.max(0, Math.min(1, s)),
      smooth = (s: number) => {
        const t = clamp(s);
        return t * t * (3 - 2 * t);
      };
    let renderer: ReturnType<typeof import("./camera").createStage> | undefined;
    let p = 0,
      px = 0,
      py = 0,
      mx = 0,
      my = 0,
      frame = 0,
      last = 0,
      active = -1,
      disposed = false;
    function range() {
      return Math.max(1, host.offsetHeight - stage.offsetHeight);
    }
    function progress() {
      return clamp(-host.getBoundingClientRect().top / range()) * 3;
    }
    function go(n: number) {
      if (n === 4) {
        window.scrollBy({
          top: host.getBoundingClientRect().bottom - (dining ? 0 : 54),
          behavior: reduced.matches ? "instant" : "smooth",
        });
        return;
      }
      window.scrollBy({
        top: host.getBoundingClientRect().top + (n * range()) / 3,
        behavior: reduced.matches ? "instant" : "smooth",
      });
    }
    jump.current = go;
    function request() {
      if (!disposed && !frame) frame = requestAnimationFrame(draw);
    }
    function draw(now: number) {
      frame = 0;
      const rect = host.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > innerHeight) return;
      const k = reduced.matches
        ? 1
        : 1 - Math.exp(-Math.min(130, now - last) / 85);
      last = now;
      const t = reduced.matches ? Math.round(progress()) : progress();
      p += (t - p) * k;
      mx += (px - mx) * k;
      my += (py - my) * k;
      const i = Math.round(p),
        delta = p - i,
        edge = Math.abs(delta),
        cut = smooth((edge - 0.315) / 0.167);
      const motion =
        Math.abs(t - p) + Math.abs(px - mx) + Math.abs(py - my) > 0.001;
      if (i !== active) {
        active = i;
        set(i);
        stage.dataset.scene = String(i);
        still.style.backgroundImage = "url(/" + photos[i] + ".webp)";
        pages.forEach((page, j) => {
          page.inert = j !== i;
          page.style.visibility = j === i ? "visible" : "hidden";
        });
      }
      const page = pages[i];
      page.style.opacity = String(1 - smooth((edge - 0.22) / 0.215));
      page.style.transform =
        "translate3d(0,calc(-50% - " + delta * 86 + "px),0)";
      // A physical folding screen passes the lens at each cut.
      const screen = stage.style;
      screen.setProperty("--rail", String((p + 0.3) / 3.3));
      screen.setProperty("--wipe", String(cut));
      const transition = Math.min(2, Math.floor(p));
      stage.dataset.transition = String(transition);
      screen.setProperty("--pass", String(p - transition));
      screen.setProperty("--iris", 78 * (1 - cut) + "vmax");
      screen.setProperty("--incline", (1 - cut) * -27 + "deg");
      screen.setProperty("--distance", -360 + 720 * (p - transition) + "px");
      screen.setProperty("--slide", 100 * (1 - cut) + "%");
      screen.setProperty("--turn", 71 * (1 - cut) + "deg");
      screen.setProperty("--lift", String(1 - smooth(p * 3)));
      screen.setProperty("--tone", String(0.85 + 0.08 * Math.cos(p * 9)));
      renderer?.render(i, p, mx, my, motion);
      if (motion) request();
    }
    let timer: ReturnType<typeof setTimeout>;
    function scroll() {
      request();
      clearTimeout(timer);
      timer = setTimeout(() => {
        const x = progress();
        if (Math.abs(Math.round(x) - x) > 0.33 && !reduced.matches)
          go(Math.round(x));
      }, 350);
    }
    function pointer(e: PointerEvent) {
      if (
        e.pointerType !== "mouse" ||
        reduced.matches ||
        document.querySelector("dialog[open]")
      )
        return;
      px = e.clientX / innerWidth - 0.5;
      py = e.clientY / innerHeight - 0.5;
      request();
    }
    function reset() {
      px = py = 0;
      request();
    }
    function keyboard(e: KeyboardEvent) {
      if (
        document.querySelector("dialog[open]") ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        e.target instanceof HTMLSelectElement
      )
        return;
      const r = host.getBoundingClientRect();
      if (r.top > 2 || r.bottom < stage.offsetHeight - 2) return;
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        go(Math.max(0, active + (e.key === "ArrowRight" ? 1 : -1)));
      }
    }
    p = progress();
    request();
    import("./camera")
      .then((m) => {
        if (!disposed) {
          renderer = m.createStage(canvas, request);
          request();
        }
      })
      .catch(() => {
        canvas.style.opacity = "0";
      });
    addEventListener("scroll", scroll, { passive: true });
    addEventListener("resize", request);
    addEventListener("keydown", keyboard);
    stage.addEventListener("pointermove", pointer);
    stage.addEventListener("pointerleave", reset);
    reduced.addEventListener("change", reset);
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      renderer?.dispose();
      removeEventListener("scroll", scroll);
      removeEventListener("resize", request);
      removeEventListener("keydown", keyboard);
      stage.removeEventListener("pointermove", pointer);
      stage.removeEventListener("pointerleave", reset);
      reduced.removeEventListener("change", reset);
    };
  }, []);
  return (
    <div
      ref={root}
      className={"journey " + (dining ? "paris" : "marbella")}
      id={dining ? "evening" : "residence"}
    >
      <div className="theatre" data-scene="0">
        <div className="poster" />
        <canvas className="lens" aria-hidden="true" />
        <div className="grade" />
        <div className="ambience" aria-hidden="true" />
        <div className="transitionLight" aria-hidden="true" />
        <div className="threshold" aria-hidden="true">
          {[0, 1].map((n) => (
            <div key={n} className="wing">
              <div className="leaves">
                {Array.from({ length: 12 }, (_, j) => (
                  <i key={j} />
                ))}
              </div>
            </div>
          ))}
        </div>
        {children}
        {chapters.map(([name, kicker, title, em, desc], i) => (
          <section
            key={i}
            className={"caption shot" + i}
            aria-label={name}
            inert={i !== index}
          >
            <div className="place">{kicker}</div>
            {i === 0 ? (
              <h1>
                {title} <em>{em}</em>
              </h1>
            ) : (
              <h2>
                {title} <em>{em}</em>
              </h2>
            )}
            {desc && <p>{desc}</p>}
            {i === 0 ? (
              <button className="enterStory" onClick={() => jump.current(1)}>
                {dining ? "Begin the evening" : "Enter the villa"}
                <span>↓</span>
              </button>
            ) : null}
            {i === 2 && (
              <button className="quiet" onClick={more}>
                {dining ? "Explore the menu" : "Residence details"}　→
              </button>
            )}
            {i === 3 && (
              <div className="endActions">
                <button className="featureAction" onClick={book}>
                  {dining ? "Reserve a table" : "Book a viewing"}
                </button>
                {tour}
              </div>
            )}
          </section>
        ))}
        <div className="transport">
          <div className="timeline">
            <span>0{index + 1}</span>
            <div>
              <i />
            </div>
            <span>04</span>
          </div>
          <div className="stops">
            {chapters.map(([name], i) => (
              <button
                key={i}
                aria-current={index === i}
                onClick={() => jump.current(i)}
              >
                {name}
              </button>
            ))}
          </div>
          <div className="direction">
            <button
              aria-label="Previous scene"
              onClick={() => jump.current(index === 0 ? 3 : index - 1)}
            >
              ←
            </button>
            <button
              aria-label={index === 3 ? "Continue below" : "Next scene"}
              onClick={() => jump.current(index + 1)}
            >
              {index === 3 ? "↓" : "→"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
