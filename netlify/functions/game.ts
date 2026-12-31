import { getStore } from "@netlify/blobs";
import { createRoomService, RoomError } from "../lib/room-service.mjs";
import { getRtcConfig } from "../lib/rtc-config-service.mjs";
import { reserveRoomAction, clientIp } from "../lib/room-rate-limit.mjs";

const headers = {
  "content-type": "application/json; charset=utf-8",
  "cache-control": "no-store, max-age=0",
  pragma: "no-cache",
  vary: "origin",
};

function respond(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers });
}

export default async function handler(request: Request) {
  if (request.method !== "POST") return respond({ error: { code: "METHOD_NOT_ALLOWED", message: "Usa POST." } }, 405);
  let body: any;
  try { body = await request.json(); } catch { return respond({ error: { code: "INVALID_JSON", message: "El cuerpo debe ser JSON." } }, 400); }
  if (!body || typeof body !== "object" || Array.isArray(body)) return respond({ error: { code: "INVALID_BODY", message: "Solicitud no válida." } }, 400);

  try {
    const rooms = getStore("ohana-multiplayer-rooms");
    // Unauthenticated actions get a per-IP budget (create spam / code guessing).
    if (body.action === "create" || body.action === "join") {
      await reserveRoomAction(rooms, body.action, clientIp(request));
    }
    const service = createRoomService(rooms);
    let data;
    switch (body.action) {
      case "create": data = await service.create(body.mode,body.arenaId); break;
      case "retry": data=await service.retry(body.roomId,body.identity,body); break;
      case "role": data=await service.role(body.roomId,body.identity,body.characterId,body.roleEpoch,body.attemptEpoch); break;
      case "travel": data = await service.travel(body.roomId,body.identity,body); break;
      case "join": data = await service.join(body.roomId, body.identity); break;
      case "choose": data = await service.choose(body.roomId, body.identity, body.characterId); break;
      case "ready": data = await service.ready(body.roomId, body.identity, body.ready); break;
      case "move": data = await service.move(body.roomId, body.identity, body); break;
      case "signal": data = await service.signal(body.roomId, body.identity, body); break;
      case "attack": data = await service.action(body.roomId, body.identity, body, "attack"); break;
      case "ability": data = await service.action(body.roomId, body.identity, body, "ability"); break;
      case "dodge": data = await service.action(body.roomId, body.identity, body, "dodge"); break;
      case "rtc-config": {
        // Authenticate against an existing room before minting a relay credential.
        // Do not disclose TURN_SHARED_SECRET, including in error responses.
        // Older clients share the same cache and global issuance quota.
        data = await getRtcConfig({service,store:getStore("ohana-rtc-credentials"),body,env:process.env});
        break;
      }
      case "poll": data = await service.poll(body.roomId, body.identity); break;
      case "disconnect": data = await service.disconnect(body.roomId, body.identity); break;
      default: return respond({ error: { code: "UNKNOWN_ACTION", message: "Acción desconocida." } }, 400);
    }
    return respond({ data });
  } catch (error) {
    if (error instanceof RoomError) {
      const extra = error.status === 429 ? { "retry-after": "60" } : {};
      return new Response(JSON.stringify({ error: { code: error.code, message: error.message } }), { status: error.status, headers: { ...headers, ...extra } });
    }
    console.error("[ohana-multiplayer] game function error", error);
    return respond({ error: { code: "SERVER_ERROR", message: "No se pudo actualizar la sala." } }, 500);
  }
}
