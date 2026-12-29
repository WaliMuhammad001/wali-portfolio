import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { once } from "node:events";
import { spawn, execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import cfg from "./schedule.json" with { type: "json" };
test(
  "standalone delivery • roles, calendar data, shared capacity, pricing and persistent history",
  { timeout: 30000 },
  async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "wali-check-"));
    const port = cfg.restaurant ? 17301 : 17302;
    const origin = "http://127.0.0.1:" + port;
    const env = {
      ...process.env,
      PORT: String(port),
      APP_ORIGIN: origin,
      HOST_BIND: "127.0.0.1",
      DATA_DIR: dir,
    };
    let server;
    const start = async () => {
      server = spawn(process.execPath, ["server.mjs"], {
        env,
        stdio: ["ignore", "pipe", "inherit"],
      });
      await Promise.race([
        once(server.stdout, "data"),
        once(server, "exit").then(() => {
          throw Error("Startup failed");
        }),
      ]);
    };
    const stop = async () => {
      if (server && server.exitCode === null && !server.killed) {
        const stopped = once(server, "exit");
        server.kill();
        await stopped;
      }
    };
    const client = () => {
      let cookie = "";
      return async (endpoint, data, expected = 200) => {
        const response = await fetch(origin + "/api/" + endpoint, {
          headers: {
            origin,
            cookie,
            "content-type": "application/json",
            "x-schedule": "1",
          },
          method: data ? "POST" : "GET",
          body: JSON.stringify(data),
        });
        assert.equal(response.status, expected, endpoint + " status");
        if (response.headers.get("set-cookie"))
          cookie = response.headers.get("set-cookie").split(";")[0];
        return await response.json();
      };
    };
    const staff = client(),
      alice = client(),
      bob = client();
    const email = "manager@example.test";
    const cli = (...args) =>
      execFileSync(process.execPath, ["server.mjs", ...args], {
        env,
        encoding: "utf8",
      });
    try {
      const password = cli("staff", email).trim().split("\n").pop();
      await start();
      for (const route of ["/", "/account", "/project"])
        assert.equal((await fetch(origin + route)).status, 200);
      assert.equal(
        (await fetch(origin + "/desk", { redirect: "manual" })).status,
        303,
      );
      await alice("schedule", undefined, 401);
      await staff("auth", { action: "login", email, password });
      for (const [c, name] of [
        [alice, "Alice"],
        [bob, "Bob"],
      ])
        await c("auth", {
          action: "register",
          name,
          email: name + "@example.test",
          password: randomBytes(16).toString("hex"),
          staff: true,
        });
      assert.equal((await alice("me")).account.staff, 0);
      await alice("schedule?desk=1", undefined, 403);
      const first = (await staff("catalog"))[0];
      const patch = { ...first, price: first.price + 1, available: 0 };
      await bob("catalog", patch, 403);
      await staff("catalog", patch);
      await staff("catalog", patch, 409);
      const day = [2, 3, 4]
        .map((n) => new Date(Date.now() + n * 86400000))
        .find((d) => d.getUTCDay() > 1)
        .toISOString()
        .slice(0, 10);
      const booking = {
        action: "create",
        day,
        time: cfg.slots[0],
        resource: 0,
        guests: 1,
        note: "Example note",
        plan: cfg.restaurant ? [2] : [],
      };
      await alice("schedule", booking, 409);
      await staff("catalog", { ...patch, available: 1, version: 1 });
      const { id } = await alice("schedule", booking, 201);
      await bob("schedule", booking, 409);
      const blocks = await bob("schedule");
      assert.deepEqual(Object.keys(blocks[0]).sort(), [
        "day",
        "resource",
        "status",
        "time",
      ]);
      await bob("schedule", { action: "cancel", id }, 409);
      await alice("schedule", { action: "confirm", id }, 403);
      const row = (await staff("schedule?desk=1"))[0];
      assert.equal(JSON.parse(row.selection)[0].price, patch.price);
      assert.match(row.contact, /Alice/);
      if (!cfg.restaurant) await staff("schedule", { action: "confirm", id });
      await staff("schedule", {
        ...booking,
        id,
        action: "move",
        time: cfg.slots[1],
      });
      await stop();
      await start();
      const saved = (await alice("schedule"))[0];
      assert.equal(saved.id, id);
      assert.equal(saved.time, cfg.slots[1]);
      assert.equal(saved.status, cfg.restaurant ? "Confirmed" : "Requested");
      assert.match(saved.log, /Moved/);
      if (!cfg.restaurant) await staff("schedule", { action: "confirm", id });
      await staff("schedule", { action: "complete", id });
      assert.equal((await alice("schedule"))[0].status, "Completed");
      await alice("auth", { action: "logout" });
      await alice("schedule", undefined, 401);
      assert.ok(fs.statSync(cli("backup").trim()).size > 0);
    } finally {
      await stop();
      fs.rmSync(dir, { recursive: true, force: true });
    }
  },
);

test("all handover routes and references are bundled", async () => {
  const { default: worker } = await import("./dist/server/index.js");
  const paths = new Set([
    "/",
    "/account",
    "/project",
    "/manage",
    "/desk",
    ...fs.readdirSync("public").map((n) => "/" + n),
  ]);
  for (const p of paths) {
    const res = await worker.fetch(new Request("https://localhost" + p), {});
    assert.equal(res.status, 200, p);
    if (res.headers.get("content-type").startsWith("text/html")) {
      const html = await res.text();
      for (const [, href] of html.matchAll(/(?:src|href)="(\/[^"]+)"/g))
        paths.add(href);
    } else assert.ok((await res.arrayBuffer()).byteLength > 0);
  }
});
