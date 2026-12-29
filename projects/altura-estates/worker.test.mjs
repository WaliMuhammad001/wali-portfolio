import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import worker from "./worker.mjs";
import config from "./schedule.json" with { type: "json" };
const db = new DatabaseSync(":memory:");
for(const file of fs.readdirSync('drizzle').filter(n=>n.endsWith('.sql')).sort())db.exec(fs.readFileSync('drizzle/'+file,'utf8'))
const DB = {
  prepare(q) {
    return {
      bind(...args) {
        const s = db.prepare(q);
        return {
          run: () => ({ meta: s.run(...args) }),
          all: () => ({ results: s.all(...args) }),
        };
      },
    };
  },
};
const call = (body, user = "a") =>
  worker.fetch(
    new Request("https://demo.invalid/api/schedule", {
      headers: {
        "oai-authenticated-user-id": user,
        "x-schedule": "1",
        "Content-Type": "application/json",
      },
      method: body ? "POST" : "GET",
      body: JSON.stringify(body),
    }),
    { DB },
  );
const day = [2, 3, 4]
  .map((n) => new Date(Date.now() + n * 86400000))
  .find((d) => d.getUTCDay() > 1)
  .toISOString()
  .slice(0, 10);
const data = {
  day,
  time: config.slots[0],
  action: "create",
  resource: 0,
  guests: 1,
};
test("reject unauthenticated, invalid resource, overcapacity and past date", async () => {
  assert.equal((await call(undefined, "")).status, 401);
  for (const patch of [
    { guests: 10 },
    { day: "2020-01-01" },
    { resource: 42 },
    { time: "03:00" },
  ])
    assert.equal((await call({ ...data, ...patch })).status, 400);
});
test("concurrent requests cannot take the same slot, owner isolation, cancellation releases it", async () => {
  const [a, b] = await Promise.all([call(data), call(data)]);
  assert.deepEqual([a.status, b.status], [201, 409]);
  const { id } = await a.json();
  assert.equal((await (await call()).json()).length, 1);
  assert.deepEqual(await (await call(undefined, "b")).json(), []);
  assert.equal((await call({ id, action: "cancel" }, "b")).status, 409);
  if (!config.restaurant)
    assert.equal((await call({ id, action: "confirm" })).status, 200);
  assert.equal((await call({ id, action: "cancel" })).status, 200);
  assert.equal((await call({ id, action: "confirm" })).status, 409);
  assert.equal((await call(data)).status, 201);
});
test("reschedule respects owner, prevents collisions and keeps original slot on failure", async () => {
  const moving = await (await call(data, "demo")).json();
  const second = { ...data, time: config.slots[1] };
  const move = { ...second, action: "move", id: moving.id };
  assert.equal((await call(move, "outsider")).status, 409);
  const other = await (await call(second, "demo")).json();
  assert.equal((await call(move, "demo")).status, 409);
  assert.equal((await call(data, "demo")).status, 409);
  assert.equal(
    (await call({ id: other.id, action: "cancel" }, "demo")).status,
    200,
  );
  assert.equal((await call(move, "demo")).status, 200);
  assert.equal((await call(data, "demo")).status, 201);
});
