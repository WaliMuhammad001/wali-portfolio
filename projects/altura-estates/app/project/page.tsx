import cfg from "../../schedule.json";
import "./case.css";
const r = cfg.restaurant;
const title = r ? "Élan Dining" : "Altura Estates";
export const metadata = { title: title + " · WALI. Case study" };
export default function Project() {
  return (
    <main className={"project " + (r ? "dinner" : "coast")}>
      <div className="mast">
        <b>WALI.</b>
        <span>Selected work　/　{r ? "Hospitality" : "Real estate"}</span>
        <a href="/">Visit site</a>
      </div>
      <h1>{title}</h1>
      <p className="lede">
        {r
          ? "From a candlelit Paris salon to a seat by the window."
          : "From the edge of a Mediterranean pool to a private viewing."}
      </p>
      <img
        className="cover"
        src="/arrival.webp"
        alt={r ? "The dining room at Élan" : "Villa Serena at sunset"}
      />
      <div className="credits">
        <div>
          Project<small>Independent concept</small>
        </div>
        <div>
          Scope<small>Product design and full-stack development</small>
        </div>
        <div>
          Built with<small>Next.js, TypeScript, Three.js, SQLite / D1</small>
        </div>
      </div>
      <section>
        <h2>{r ? "A seat at the table" : "A walk through Villa Serena"}</h2>
        <div>
          <p>
            {r
              ? "The opening follows a dinner from the salon to the kitchen. The camera moves over the signature duck dish before it settles on a table for the evening."
              : "The opening moves from the pool terrace to the living room and main suite. At the end, a visitor can explore the floor plan or request a private viewing."}
          </p>
          <p>
            Each scene combines custom geometry with AI-generated imagery mapped
            to its surfaces. Scrolling drives a perspective camera. A software
            renderer keeps the same camera path available on devices without
            WebGL. Visitors can jump between scenes and use their system setting
            to reduce motion.
          </p>
          <a href="/">Replay the opening</a>
        </div>
      </section>
      <section>
        <h2>{r ? "Choosing a table" : "Comparing homes"}</h2>
        <div>
          <p>
            {r
              ? "Most reservation forms ask for a time and a party size. Here, a guest can also choose where to sit. The table layout shows which spots fit the group and which are already taken."
              : "At €2.45 million, Casa Vedrà costs almost half as much as Villa Serena. But it costs more per square metre. Putting the two figures side by side makes that trade-off visible."}
          </p>
          <p>
            {r
              ? "The dinner planner keeps a running total as guests move between courses. Their selection survives a reload and can be attached to the reservation."
              : "A saved shortlist stays in the browser. A comparison link carries the two property IDs, so another authorised viewer can open the same pair without needing access to the shortlist."}
          </p>
          <a href={r ? "/#menu" : "/?compare=0,1"}>
            {r ? "Build a dinner menu" : "Compare the two homes"}
          </a>
        </div>
      </section>
      <div className="spreadcase">
        <img
          src={r ? "/a0.webp" : "/room2.webp"}
          alt={r ? "Scallop crudo" : "Casa Vedrà lounge"}
        />
        <img
          src={r ? "/p0.webp" : "/room0.webp"}
          alt={r ? "Window seating" : "Villa Serena lounge"}
        />
      </div>
      <section>
        <h2>{r ? "Behind service" : "At the agent desk"}</h2>
        <div>
          <p>
            {r
              ? "A table can have only one active booking per sitting in each workspace. A unique database index enforces that rule even when two requests arrive together."
              : "Each viewing starts as a request. Once an agent approves it, the booking becomes confirmed. Changing the time returns it to the approval queue."}
          </p>
          <p>
            The server moves a booking in a single database update. If the new
            slot is taken, the original survives. Automated tests cover that
            conflict, invalid requests and account isolation.
          </p>
          <a href="/desk">Explore the dashboard</a>
        </div>
      </section>
      <div className="endnote">
        A fictional concept with AI-generated imagery. The hosted preview
        provides both perspectives in a private workspace. The standalone
        edition separates staff and customer accounts.
      </div>
    </main>
  );
}
