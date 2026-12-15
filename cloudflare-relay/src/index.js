import { DurableObject } from "cloudflare:workers";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Upgrade, Connection",
};

const SNAPSHOT_MAX_AGE_MS = 10 * 60 * 1000; // 10 minutes
const MAX_CACHED_BYTES = 256 * 1024; // 256 KB guard

function sanitizeRoomCode(raw) {
  const cleaned = String(raw || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "");
  return cleaned.slice(0, 64);
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const url = new URL(request.url);
    const upgradeHeader = request.headers.get("Upgrade");

    if (!upgradeHeader || upgradeHeader.toLowerCase() !== "websocket") {
      return new Response(
        JSON.stringify({
          ok: true,
          service: "baseball-scoreboard-relay",
          usage: "Connect via wss://<host>/ws?room=<roomCode>&role=host|client",
        }),
        {
          status: 200,
          headers: {
            "Content-Type": "application/json; charset=utf-8",
            ...CORS_HEADERS,
          },
        }
      );
    }

    const room = sanitizeRoomCode(url.searchParams.get("room"));
    if (!room) {
      return new Response("Missing or invalid room code", {
        status: 400,
        headers: CORS_HEADERS,
      });
    }

    const id = env.ROOMS.idFromName(room);
    const stub = env.ROOMS.get(id);
    return stub.fetch(request);
  },
};

export class ScoreboardRoom extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.lastStateEnvelope = null;
    this.lastStateAt = 0;

    // Edge auto-reply for keepalive "ping" frames without waking Durable Object from hibernation
    this.ctx.setWebSocketAutoResponse(
      new WebSocketRequestResponsePair("ping", "pong")
    );
  }

  async fetch(request) {
    const url = new URL(request.url);
    const role = url.searchParams.get("role") === "host" ? "host" : "client";
    const clientId = String(url.searchParams.get("clientId") || "").slice(0, 64);

    const pair = new WebSocketPair();
    const client = pair[0];
    const server = pair[1];

    const tags = [role];
    if (clientId) {
      tags.push(`cid:${clientId}`);
    }

    this.ctx.acceptWebSocket(server, tags);
    server.serializeAttachment({
      role,
      clientId,
      connectedAt: Date.now(),
    });

    if (
      role === "client" &&
      this.lastStateEnvelope &&
      Date.now() - this.lastStateAt <= SNAPSHOT_MAX_AGE_MS
    ) {
      try {
        server.send(this.lastStateEnvelope);
      } catch {}
    }

    return new Response(null, {
      status: 101,
      webSocket: client,
    });
  }

  webSocketMessage(ws, message) {
    if (typeof message !== "string") return;

    const attachment = ws.deserializeAttachment() || {};
    const senderRole = attachment.role === "host" ? "host" : "client";

    let parsed = null;
    try {
      parsed = JSON.parse(message);
    } catch {
      return;
    }

    if (!parsed || typeof parsed !== "object") return;

    if (senderRole === "host") {
      if (
        parsed.type === "SYNC_STATE" &&
        parsed.state &&
        message.length <= MAX_CACHED_BYTES
      ) {
        try {
          this.lastStateEnvelope = JSON.stringify({
            ...parsed,
            __relayCached: true,
          });
          this.lastStateAt = Date.now();
        } catch {}
      }

      const clients = this.ctx.getWebSockets("client");
      for (const peer of clients) {
        if (peer === ws) continue;
        try {
          peer.send(message);
        } catch {}
      }
    } else {
      const hosts = this.ctx.getWebSockets("host");
      for (const hostWs of hosts) {
        if (hostWs === ws) continue;
        try {
          hostWs.send(message);
        } catch {}
      }
    }
  }

  webSocketClose(ws, code, reason) {
    const safeCode = code === 1000 || (code >= 3000 && code <= 4999) ? code : 1000;
    try {
      ws.close(safeCode, typeof reason === "string" ? reason : "Normal closure");
    } catch {}
  }

  webSocketError(ws) {
    try {
      ws.close(1011, "WebSocket error");
    } catch {}
  }
}
