import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { makeRoomCode } from "../netlify/lib/room-service.mjs";

test("room codes are six chars from the unambiguous alphabet", () => {
  for (let i = 0; i < 200; i++) assert.match(makeRoomCode(), /^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/);
});

test("room code generation defaults to a CSPRNG, not Math.random", () => {
  const source = readFileSync(new URL("../netlify/lib/room-service.mjs", import.meta.url), "utf8");
  assert.match(source, /crypto\.getRandomValues\(new Uint32Array\(1\)\)/);
  assert.doesNotMatch(source, /makeRoomCode\(random = Math\.random\)/);
  assert.equal(makeRoomCode(() => 0), "AAAAAA");
});
