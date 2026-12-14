// Spiller for direktesendingen fra Efficient (Mac-appen).
// Hovedvei: rammene kommer urørt over WebSocket fra .worker/direkte.js og dekodes med WebCodecs (full kvalitet).
// Reserve: HLS fra Cloudflare Stream for nettlesere uten WebCodecs.
// Med «fjern bakgrunn» er bildet dobbelt så bredt: farge til venstre, maske (hvit = person) til høyre.
// WebGL setter dem sammen igjen, så personen står rett på sidens bakgrunn.
"use strict";
(() => {
  const BUFFER_MS = 2000;   // forsinkelse vi godtar for jevn avspilling
  const lerret = document.getElementById("lerret");
  const tom = document.getElementById("tom");
  const merke = document.getElementById("merke");
  const merketekst = document.getElementById("merketekst");
  const tomtekst = document.getElementById("tomtekst");
  let live = false;

  function settLive(på) {
    if (på === live) return;
    live = på;
    merke.classList.toggle("live", på);
    merketekst.textContent = på ? "Live" : "Offline";
    lerret.hidden = !på;
    tom.hidden = på;
  }

  // --- WebGL ------------------------------------------------------------
  const gl = lerret.getContext("webgl", { premultipliedAlpha: true, alpha: true, antialias: false });
  let uPakket, tex;
  if (gl) {
    const vs = `attribute vec2 p; varying vec2 uv; void main(){ uv = vec2(p.x*.5+.5, .5-p.y*.5); gl_Position = vec4(p,0.,1.); }`;
    const fs = `precision mediump float; varying vec2 uv; uniform sampler2D t; uniform float pakket;
      void main(){
        if (pakket > .5) {
          vec3 c = texture2D(t, vec2(uv.x*.5, uv.y)).rgb;
          float a = smoothstep(.08, .92, texture2D(t, vec2(uv.x*.5+.5, uv.y)).r);
          gl_FragColor = vec4(c*a, a);
        } else {
          gl_FragColor = vec4(texture2D(t, uv).rgb, 1.);
        }
      }`;
    const lag = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const prog = gl.createProgram();
    gl.attachShader(prog, lag(gl.VERTEX_SHADER, vs));
    gl.attachShader(prog, lag(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(prog);
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    uPakket = gl.getUniformLocation(prog, "pakket");
    tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]])
      gl.texParameteri(gl.TEXTURE_2D, k, v);
  }

  // Tegner et bilde (VideoFrame eller <video>) med bredde w og høyde h.
  function tegnBilde(kilde, w, h) {
    if (!gl || !w || !h) return;
    const pakket = w / h > 0.8;            // 2160×1920 med maske, 1080×1920 uten
    const bw = pakket ? w / 2 : w;
    if (lerret.width !== bw || lerret.height !== h) { lerret.width = bw; lerret.height = h; }
    gl.viewport(0, 0, bw, h);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, kilde);
    gl.uniform1f(uPakket, pakket ? 1 : 0);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  // --- Hovedvei: relé + WebCodecs ------------------------------------------
  function relé(adresse) {
    let ws = null, dekoder = null, oppsettNøkkel = "", venterPåNøkkel = true;
    let kø = [];            // kodede rammer som venter: {key, ts, data}
    let bilder = [];        // dekodede VideoFrame-er
    let base = null;        // performance.now() - base = avspillingstid i strømmens millisekunder

    const spilletid = () => performance.now() - base;

    function nullstill() {
      kø = [];
      for (const b of bilder) b.close();
      bilder = [];
      base = null;
      venterPåNøkkel = true;
    }

    function lagDekoder(cfg) {
      if (dekoder && dekoder.state !== "closed") { try { dekoder.close(); } catch {} }
      dekoder = new VideoDecoder({
        output: f => bilder.push(f),
        error: () => { oppsettNøkkel = ""; nullstill(); },
      });
      dekoder.configure(cfg);
    }

    function påOppsett(b) {
      const v = new DataView(b.buffer, b.byteOffset);
      const avcC = b.slice(5);
      const nøkkel = Array.from(b).join(",");
      if (nøkkel === oppsettNøkkel && dekoder && dekoder.state === "configured") return;
      const hex = x => x.toString(16).padStart(2, "0");
      const codec = "avc1." + hex(avcC[1]) + hex(avcC[2]) + hex(avcC[3]);
      oppsettNøkkel = nøkkel;
      nullstill();
      lagDekoder({ codec, description: avcC, codedWidth: v.getUint16(1), codedHeight: v.getUint16(3), hardwareAcceleration: "prefer-hardware" });
    }

    function påRamme(b) {
      const v = new DataView(b.buffer, b.byteOffset);
      const key = b[1] === 1, ts = v.getUint32(2);
      if (venterPåNøkkel && !key) return;
      venterPåNøkkel = false;
      if (base === null) base = performance.now() - ts + BUFFER_MS;
      // Kom vi for sent (nettet hikket): legg på litt ekstra forsinkelse heller enn å hakke.
      const sent = spilletid() - ts;
      if (sent > 0) base += sent + 250;
      kø.push({ key, ts, data: b.subarray(6) });
    }

    function koble() {
      ws = new WebSocket(adresse);
      ws.binaryType = "arraybuffer";
      ws.onmessage = e => {
        if (typeof e.data === "string") {
          try { const m = JSON.parse(e.data); settLive(!!m.live); if (!m.live) { oppsettNøkkel = ""; nullstill(); } } catch {}
          return;
        }
        const b = new Uint8Array(e.data);
        if (b[0] === 1) påOppsett(b);
        else if (b[0] === 2 && dekoder && dekoder.state === "configured") påRamme(b);
      };
      ws.onclose = () => { settLive(false); oppsettNøkkel = ""; nullstill(); setTimeout(koble, 3000); };
    }

    function steg() {
      if (base !== null && dekoder && dekoder.state === "configured") {
        const t = spilletid();
        // Ligger vi langt etter (fanen var skjult): hopp fram til siste nøkkelramme.
        if (kø.length && kø[kø.length - 1].ts - t > BUFFER_MS * 2.5) {
          let i = kø.length - 1;
          while (i > 0 && !kø[i].key) i--;
          if (kø[i].key) { kø = kø.slice(i); base = performance.now() - kø[0].ts + BUFFER_MS; for (const f of bilder) f.close(); bilder = []; }
        }
        while (kø.length && kø[0].ts <= t + 150) {
          const c = kø.shift();
          dekoder.decode(new EncodedVideoChunk({ type: c.key ? "key" : "delta", timestamp: c.ts * 1000, data: c.data }));
        }
        // Vis det nyeste bildet som er forfalt, og slipp de eldre.
        let vis = null;
        while (bilder.length && bilder[0].timestamp / 1000 <= t) { if (vis) vis.close(); vis = bilder.shift(); }
        if (vis) { tegnBilde(vis, vis.displayWidth, vis.displayHeight); vis.close(); }
      }
      requestAnimationFrame(steg);
    }

    koble();
    requestAnimationFrame(steg);
  }

  // --- Reserve: HLS ---------------------------------------------------------
  function hlsSpiller(kilde) {
    const video = document.createElement("video");
    video.muted = true; video.playsInline = true; video.autoplay = true; video.crossOrigin = "anonymous";
    video.style.cssText = "position:fixed;width:1px;height:1px;opacity:0;pointer-events:none";
    document.body.appendChild(video);
    let hls = null, nyttForsøk = null;
    const prøvIgjen = (ms = 8000) => { settLive(false); clearTimeout(nyttForsøk); nyttForsøk = setTimeout(start, ms); };
    const lastHls = () => window.Hls ? Promise.resolve() : new Promise((ok, feil) => {
      const s = document.createElement("script");
      s.src = "https://cdn.jsdelivr.net/npm/hls.js@1/dist/hls.min.js"; s.onload = ok; s.onerror = feil;
      document.head.appendChild(s);
    });
    async function start() {
      if (hls) { hls.destroy(); hls = null; }
      const nativ = video.canPlayType("application/vnd.apple.mpegurl");
      try { if (!nativ) await lastHls(); } catch { return prøvIgjen(); }
      if (!nativ && window.Hls && Hls.isSupported()) {
        hls = new Hls({ liveSyncDurationCount: 4 });
        hls.on(Hls.Events.ERROR, (_, d) => { if (d.fatal) prøvIgjen(); });
        hls.loadSource(kilde); hls.attachMedia(video);
      } else video.src = kilde;
      video.play().catch(() => {});
    }
    video.addEventListener("playing", () => settLive(true));
    video.addEventListener("ended", () => prøvIgjen());
    video.addEventListener("error", () => prøvIgjen());
    const tegn = () => {
      if (video.readyState >= 2) tegnBilde(video, video.videoWidth, video.videoHeight);
      video.requestVideoFrameCallback ? video.requestVideoFrameCallback(tegn) : requestAnimationFrame(tegn);
    };
    tegn();
    start();
  }

  (async () => {
    const q = new URLSearchParams(location.search);
    let k = {};
    try { k = await (await fetch("kilde.json", { cache: "no-store" })).json(); } catch {}
    const reléAdresse = q.get("relay") || k.relay || new URL("/videotest/ws", location.href).href.replace(/^http/, "ws");
    const hls = q.get("hls") || k.hls;
    if (!gl) { tomtekst.textContent = "Nettleseren din støtter ikke WebGL."; return; }
    if ("VideoDecoder" in window && !q.has("hls")) relé(reléAdresse);
    else if (hls) hlsSpiller(hls);
    else tomtekst.textContent = "Nettleseren din kan ikke spille av denne sendingen.";
  })();
})();
