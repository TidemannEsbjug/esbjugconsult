// Spiller for strømmen fra Efficient (Mac-appen) via Cloudflare Stream.
// Med «fjern bakgrunn» sendes bildet dobbelt så bredt: farge til venstre, maske (hvit = person) til høyre.
// Her settes de sammen igjen i WebGL, så personen står rett på sidens bakgrunn.
"use strict";
(() => {
  const video = document.getElementById("video");
  const lerret = document.getElementById("lerret");
  const tom = document.getElementById("tom");
  const merke = document.getElementById("merke");
  const merketekst = document.getElementById("merketekst");
  let hls = null, kilde = null, live = false;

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
  let prog, uPakket, tex;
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
    prog = gl.createProgram();
    gl.attachShader(prog, lag(gl.VERTEX_SHADER, vs));
    gl.attachShader(prog, lag(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(prog);
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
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

  function tegn() {
    const w = video.videoWidth, h = video.videoHeight;
    if (gl && w && h && video.readyState >= 2) {
      const pakket = w / h > 0.8;            // 2160×1920 med maske, 1080×1920 uten
      const bw = pakket ? w / 2 : w;
      if (lerret.width !== bw || lerret.height !== h) { lerret.width = bw; lerret.height = h; }
      gl.viewport(0, 0, bw, h);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, video);
      gl.uniform1f(uPakket, pakket ? 1 : 0);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    if (video.requestVideoFrameCallback) video.requestVideoFrameCallback(tegn); else requestAnimationFrame(tegn);
  }

  // --- Avspilling ----------------------------------------------------------
  function lastHls() {
    if (window.Hls) return Promise.resolve();
    return new Promise((ok, feil) => {
      const s = document.createElement("script");
      s.src = "https://cdn.jsdelivr.net/npm/hls.js@1/dist/hls.min.js";
      s.onload = ok; s.onerror = feil;
      document.head.appendChild(s);
    });
  }

  let nyttForsøk = null;
  function prøvIgjen(ms = 8000) {
    settLive(false);
    clearTimeout(nyttForsøk);
    nyttForsøk = setTimeout(start, ms);
  }

  async function start() {
    if (!kilde) return;
    if (hls) { hls.destroy(); hls = null; }
    const nativ = video.canPlayType("application/vnd.apple.mpegurl");
    try {
      if (!nativ) await lastHls();
    } catch { return prøvIgjen(); }
    if (!nativ && window.Hls && Hls.isSupported()) {
      hls = new Hls({ lowLatencyMode: true, liveSyncDurationCount: 2 });
      hls.on(Hls.Events.ERROR, (_, d) => { if (d.fatal) prøvIgjen(); });
      hls.loadSource(kilde);
      hls.attachMedia(video);
    } else {
      video.src = kilde;
    }
    video.play().catch(() => {});
  }

  video.addEventListener("playing", () => settLive(true));
  video.addEventListener("ended", () => prøvIgjen());
  video.addEventListener("error", () => prøvIgjen());
  video.addEventListener("waiting", () => { clearTimeout(nyttForsøk); nyttForsøk = setTimeout(() => { if (video.paused || video.readyState < 3) prøvIgjen(1000); }, 15000); });

  (async () => {
    const q = new URLSearchParams(location.search).get("hls");
    if (q) kilde = q;
    else {
      try { kilde = (await (await fetch("kilde.json", { cache: "no-store" })).json()).hls || null; } catch {}
    }
    if (!kilde) { document.getElementById("tomtekst").textContent = "Strømmen er ikke satt opp ennå."; return; }
    if (gl) tegn(); else { video.style.cssText = "position:fixed;inset:auto 0 0 0;margin:auto;width:auto;height:92svh;opacity:1"; }
    start();
  })();
})();
