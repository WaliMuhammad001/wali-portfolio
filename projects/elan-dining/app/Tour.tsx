"use client";
import { useState, useEffect, useRef } from "react";
import config from "../schedule.json";
import "./tour.css";
const dining = config.restaurant;
const places = dining
  ? config.resources
  : ["Living room", "Pool deck", "Main suite"];
const captions = [
  "Glass doors open onto the terrace.",
  "A shaded lounge beside the infinity pool.",
  "An upper retreat with a private balcony.",
];
export default function Tour({ book }: { book: (i: number) => void }) {
  const modal = useRef<HTMLDialogElement>(null),
    canvas = useRef<HTMLCanvasElement>(null),
    pins = useRef<HTMLDivElement>(null);
  const api = useRef<ReturnType<typeof import("./model").start> | null>(null);
  const [on, set] = useState(false),
    [pick, select] = useState(-1),
    [mode, toggle] = useState(false),
    [split, lift] = useState(false),
    [status, report] = useState("Loading model…");
  useEffect(() => {
    if (!on) return;
    modal.current!.showModal();
    let done = false;
    const fail = () => {
      if (!done) report("Photo view · 3D unavailable on this device");
    };
    import("./model")
      .then(({ start }) => {
        if (done) return;
        api.current = start(canvas.current!, pins.current!, fail);
        report("");
      })
      .catch(fail);
    return () => {
      done = true;
      api.current?.dispose();
      api.current = null;
    };
  }, [on]);
  function visit(i: number) {
    select(i);
    api.current?.visit(i);
  }
  function enter() {
    select(-1);
    toggle(false);
    lift(false);
    report("Loading model…");
    set(true);
  }
  const fallback = status.startsWith("Photo");
  return (
    <>
      <button className="tourLaunch" onClick={enter}>
        <svg
          width="23"
          height="23"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.35"
          aria-hidden
        >
          <path d="m12 2 9 5v10l-9 5-9-5V7ZM3 7l9 5 9-5m-9 5v10" />
        </svg>
        {dining ? "Choose a table" : "Floor plan"}
      </button>
      <dialog
        ref={modal}
        className={
          "tourWorld " + (dining ? "salon" : "estate") + (mode ? " late" : "")
        }
        onClose={() => set(false)}
        aria-label={dining ? "Élan table tour" : "Villa Serena tour"}
      >
        {on && (
          <article>
            <div className="tourTop">
              <div>
                <small>
                  {dining ? "ÉLAN DINING   /   PARIS" : "ALTURA   /   MARBELLA"}
                </small>
                <h2>{dining ? "The dining room" : "Villa Serena"}</h2>
              </div>
              <button
                aria-label="Close tour"
                onClick={() => modal.current?.close()}
              >
                ×
              </button>
            </div>
            <div
              className="tourStage"
              style={
                fallback
                  ? {
                      background:
                        "center / cover url(/" +
                        (dining ? "p0" : "4") +
                        ".webp)",
                    }
                  : {}
              }
            >
              <canvas
                ref={canvas}
                aria-label="Drag to rotate the scale model"
                onContextMenu={(e) => e.preventDefault()}
              />
              <div ref={pins} hidden={!!status} className="tourPins">
                {places.map((name, i) => (
                  <button
                    key={i}
                    aria-label={name}
                    aria-pressed={pick === i}
                    onClick={() => visit(i)}
                  >
                    {i + 1}
                  </button>
                ))}
              </div>
              {status && <span role="status">{status}</span>}
            </div>
            <div className="tourDock">
              {!status && (
                <div className="tourTools">
                  <button
                    aria-label="Rotate left"
                    onClick={() => api.current?.rotate(-0.45)}
                  >
                    ↶
                  </button>
                  <button
                    aria-label="Zoom out"
                    onClick={() => api.current?.zoom(1.2)}
                  >
                    −
                  </button>
                  <button onClick={() => visit(-1)}>Overview</button>
                  <button
                    aria-label="Zoom in"
                    onClick={() => api.current?.zoom(0.82)}
                  >
                    +
                  </button>
                  <button
                    aria-label="Rotate right"
                    onClick={() => api.current?.rotate(0.45)}
                  >
                    ↷
                  </button>
                  <button
                    aria-pressed={mode}
                    onClick={() => {
                      api.current?.light(!mode);
                      toggle(!mode);
                    }}
                  >
                    {dining
                      ? mode
                        ? "Dinner"
                        : "Candlelight"
                      : mode
                        ? "Day"
                        : "Dusk"}
                  </button>
                  {!dining && (
                    <button
                      aria-pressed={split}
                      onClick={() => {
                        api.current?.split(!split);
                        lift(!split);
                        select(-1);
                      }}
                    >
                      {split ? "Join floors" : "Lift floors"}
                    </button>
                  )}
                </div>
              )}
              <div className="tourInfo">
                <div aria-live="polite">
                  <strong>
                    {pick < 0
                      ? dining
                        ? "Choose a table"
                        : "Explore the villa"
                      : places[pick]}
                  </strong>
                  <div>
                    {pick < 0
                      ? "Concept model · " +
                        (fallback
                          ? "Choose a view below"
                          : "Drag to orbit or select a number")
                      : dining
                        ? config.capacity[pick] +
                          " seats · Availability checked next"
                        : captions[pick]}
                  </div>
                </div>
                <div className="tourList">
                  {places.map((p, i) => (
                    <button
                      key={i}
                      aria-label={p}
                      aria-pressed={pick === i}
                      onClick={() => visit(i)}
                    >
                      {dining ? i + 1 : p}
                    </button>
                  ))}
                </div>
                <button
                  className="tourBook"
                  onClick={() => {
                    modal.current?.close();
                    book(Math.max(-1, pick));
                  }}
                >
                  {dining ? "Check availability" : "Book a viewing"}　↗
                </button>
              </div>
            </div>
          </article>
        )}
      </dialog>
    </>
  );
}
