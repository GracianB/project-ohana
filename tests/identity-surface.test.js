import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { canonId, ID_LEGACY } from "../systems/save.js";
import { reserveRoomAction, clientIp, ROOM_RATE_LIMITS } from "../netlify/lib/room-rate-limit.mjs";

test("legacy hero ids from old saves still canonize to own names", () => {
  assert.deepEqual(ID_LEGACY, { lilo: "kilo", stitch: "stitcho", pikachu: "chispin" });
  assert.equal(canonId("lilo"), "kilo");
  assert.equal(canonId("stitch"), "stitcho");
  assert.equal(canonId("pikachu"), "chispin");
  assert.equal(canonId("kilo"), "kilo");
});

test("hero art lives under own names, not inherited ones", async () => {
  for (const name of ["kilo", "stitcho", "chispin"]) {
    assert.ok(fs.existsSync(`characters/art/${name}.js`), name);
    const art = (await import(`../characters/art/${name}.js`)).default;
    assert.equal(art.id, name);
  }
  for (const legacy of ["lilo", "stitch", "pikachu"]) {
    assert.ok(!fs.existsSync(`characters/art/${legacy}.js`), legacy);
  }
});

test("runtime innerHTML never interpolates untrusted sources", () => {
  // Authored/static/numeric interpolation is the established pattern; what
  // must never reach innerHTML is URL, network or player-controlled data.
  const banned = /innerHTML\s*=[^;]*(location\.|URLSearchParams|playerName|displayName|identity\.|body\.|snapshot\.)/;
  const roots = ["game.js", "gallery.html", "systems", "characters", "multiplayer", "worlds", "engine"];
  const files = [];
  for (const root of roots) {
    if (!fs.existsSync(root)) continue;
    if (fs.statSync(root).isFile()) files.push(root);
    else for (const e of fs.readdirSync(root, { recursive: true })) {
      if (/\.(js|mjs|html)$/.test(e)) files.push(`${root}/${e}`);
    }
  }
  for (const file of files) {
    assert.ok(!banned.test(fs.readFileSync(file, "utf8")), file);
  }
  assert.ok(!fs.readFileSync("gallery.html", "utf8").includes("innerHTML"));
});

class Store {
  entries = new Map(); i = 0;
  async getWithMetadata(key) { const e = this.entries.get(key); return e ? structuredClone(e) : null; }
  async setJSON(key, data, options = {}) {
    const old = this.entries.get(key);
    if (options.onlyIfNew && old || options.onlyIfMatch && old?.etag !== options.onlyIfMatch) return { modified: false };
    const etag = String(++this.i); this.entries.set(key, { data: structuredClone(data), etag });
    return { modified: true, etag };
  }
}

test("room create/join are rate limited per IP per minute", async () => {
  const store = new Store();
  const at = 1800000000000;
  for (let n = 0; n < ROOM_RATE_LIMITS.create; n++) await reserveRoomAction(store, "create", "203.0.113.7", at);
  await assert.rejects(reserveRoomAction(store, "create", "203.0.113.7", at),
    (e) => e.code === "ROOM_RATE_LIMIT" && e.status === 429);
  // Another IP and the next window are unaffected; join has its own budget.
  await reserveRoomAction(store, "create", "198.51.100.9", at);
  await reserveRoomAction(store, "create", "203.0.113.7", at + 60000);
  await reserveRoomAction(store, "join", "203.0.113.7", at);
  // The raw IP is never persisted.
  assert.ok(![...store.entries.keys()].some((k) => k.includes("203.0.113.7")));
});

test("clientIp prefers the first forwarded hop", () => {
  const req = (h) => ({ headers: { get: (k) => h[k] || null } });
  assert.equal(clientIp(req({ "x-forwarded-for": "203.0.113.7, 10.0.0.1" })), "203.0.113.7");
  assert.equal(clientIp(req({ "x-nf-client-connection-ip": "198.51.100.9" })), "198.51.100.9");
  assert.equal(clientIp(req({})), "unknown");
});
