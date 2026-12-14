// Direktesending for /videotest: Efficient-appen på Mac-en sender ferdig kodet H.264 hit over WebSocket,
// og ett Durable Object sender hver ramme videre urørt til alle som ser på. Ingen omkoding, så full kvalitet.
//
// Meldinger (binære) fra appen, videre til seerne uendret:
//   1 | bredde u16 | høyde u16 | avcC            oppsett (sendes før første ramme og ved hver nøkkelramme)
//   2 | nøkkel u8  | tid ms u32 | AVCC-ramme      én videoramme
// Tekst til seerne: {"live":true|false}.
//
// GET /videotest/ws                  seer
// GET /videotest/ws?rolle=pub        appen, med «Authorization: Bearer <DIREKTE_TOKEN>»

export function handleDirekte(request, env) {
  if (request.headers.get("Upgrade") !== "websocket") return new Response("Forventet WebSocket", { status: 426 });
  return env.DIREKTE.get(env.DIREKTE.idFromName("videotest")).fetch(request);
}

async function likeNøkler(a, b) {
  if (!a || !b) return false;
  const [x, y] = await Promise.all([a, b].map(s => crypto.subtle.digest("SHA-256", new TextEncoder().encode(s))));
  return crypto.subtle.timingSafeEqual(x, y);
}

const MAKS_GOP = 24 * 1024 * 1024;

export class DirekteRele {
  constructor(state, env) {
    this.state = state;
    this.env = env;
    this.oppsett = null;   // siste oppsettsmelding
    this.gop = [];         // nøkkelrammen og rammene etter den, så nye seere får bilde med en gang
    this.gopBytes = 0;
  }

  async fetch(request) {
    const url = new URL(request.url);
    const pub = url.searchParams.get("rolle") === "pub";
    if (pub) {
      const token = (request.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
      if (!(await likeNøkler(token, this.env.DIREKTE_TOKEN))) return new Response("Forbidden", { status: 403 });
    }
    const [klient, tjener] = Object.values(new WebSocketPair());
    if (pub) {
      for (const gammel of this.state.getWebSockets("pub")) { try { gammel.close(1000, "Ny sender"); } catch {} }
      this.oppsett = null; this.gop = []; this.gopBytes = 0;
      this.state.acceptWebSocket(tjener, ["pub"]);
      this.kringkast(JSON.stringify({ live: true }));
    } else {
      this.state.acceptWebSocket(tjener, ["seer"]);
      const live = this.state.getWebSockets("pub").length > 0;
      tjener.send(JSON.stringify({ live }));
      if (live && this.oppsett) {
        tjener.send(this.oppsett);
        for (const m of this.gop) tjener.send(m);
      }
    }
    return new Response(null, { status: 101, webSocket: klient });
  }

  kringkast(melding) {
    for (const ws of this.state.getWebSockets("seer")) { try { ws.send(melding); } catch {} }
  }

  webSocketMessage(ws, melding) {
    if (!this.state.getTags(ws).includes("pub") || typeof melding === "string") return;
    const b = new Uint8Array(melding);
    if (b[0] === 1) this.oppsett = melding;
    else if (b[0] === 2) {
      if (b[1] === 1) { this.gop = []; this.gopBytes = 0; }
      if (this.gopBytes + b.byteLength <= MAKS_GOP) { this.gop.push(melding); this.gopBytes += b.byteLength; }
    } else return;
    this.kringkast(melding);
  }

  webSocketClose(ws) { this.avsluttet(ws); }
  webSocketError(ws) { this.avsluttet(ws); }

  avsluttet(ws) {
    if (!this.state.getTags(ws).includes("pub")) return;
    if (this.state.getWebSockets("pub").some(w => w !== ws && w.readyState === 1)) return;
    this.oppsett = null; this.gop = []; this.gopBytes = 0;
    this.kringkast(JSON.stringify({ live: false }));
  }
}
