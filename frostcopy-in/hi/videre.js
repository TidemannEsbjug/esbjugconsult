// Resten av siden, under filtypene (videre.css). Det eneste som trenger skript,
// er de to arkene under «Navn blir koder»: de bytter mellom originalen og kopien.
//
// Arkene bytter av seg selv mens de er på skjermen, så den som bare ruller forbi,
// ser navnene bli til koder. Tar noen i bryteren, er det de som bestemmer, og
// byttingen stopper. Har maskinen bedt om mindre bevegelse, står arkene stille
// som kopi til noen trykker.
(function () {
  var scene = document.querySelector("[data-v-bytt]");
  if (!scene) return;

  var knapper = scene.querySelectorAll("[data-v-vis]");
  var rolig = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var synlig = false;
  var styrtSelv = false;
  var klokke = null;

  function vis(hva) {
    scene.setAttribute("data-vis", hva);
    knapper.forEach(function (k) {
      k.setAttribute("aria-pressed", k.getAttribute("data-v-vis") === hva ? "true" : "false");
    });
  }

  function stopp() {
    if (klokke) clearInterval(klokke);
    klokke = null;
  }

  function start() {
    stopp();
    if (rolig || styrtSelv || !synlig) return;
    // Begynn med originalen, så det første man ser, er at navnene blir borte.
    vis("original");
    klokke = setInterval(function () {
      vis(scene.getAttribute("data-vis") === "kopi" ? "original" : "kopi");
    }, 2600);
  }

  knapper.forEach(function (k) {
    k.addEventListener("click", function () {
      styrtSelv = true;
      stopp();
      vis(k.getAttribute("data-v-vis"));
    });
  });

  if (!("IntersectionObserver" in window)) return;
  new IntersectionObserver(
    function (treff) {
      synlig = treff[0].isIntersecting;
      if (synlig) start();
      else stopp();
    },
    { threshold: 0.35 }
  ).observe(scene);

  // Fanen i bakgrunnen: ikke la klokka gå.
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) stopp();
    else start();
  });
})();

// «Går Klart på maskinen din?» Feltet spør GET /klart/api/maskin?q=… mens man skriver, og
// viser de maskinene som passer, med svaret ved siden av. Svaret kommer fra listen hos oss
// (.worker/klart-maskin.js). Alt bygges med createElement og textContent: siden tillater ikke
// innerHTML (CSP), og navnene skal uansett aldri tolkes som noe annet enn tekst.
(function () {
  var boks = document.querySelector("[data-v-maskin]");
  if (!boks) return;

  var felt = boks.querySelector("input");
  var liste = boks.querySelector("[data-v-svar]");
  var melding = boks.querySelector("[data-v-melding]");
  var ORD = { ja: "हाँ", usikkert: "पक्का नहीं", nei: "नहीं" };
  // The lookup (/klart/api/maskin) is shared with the Norwegian site and answers in Norwegian. The answers are a
  // small fixed set, so they are matched here and shown in Hindi: [pattern, answer to show instead (or null),
  // Hindi text]. A sentence that is not in the list is left out, never shown in Norwegian. This edition has a
  // Linux on ARM package at /frostcopy-in/download/linux-arm. The mapped sentence says it has not been tried on that model.
  var SLAG = { "Bærbar": "लैपटॉप", "Stasjonær": "डेस्कटॉप", "Nettbrett": "टैबलेट", "Telefon": "फ़ोन" };
  var TEKST = [
    [/^Alle Mac-er med Apple-prosessor/, null, "Apple प्रोसेसर वाला हर Mac पर FrostCopy चलता है।"],
    [/^Med macOS (\d+) eller nyere/, null, "macOS $1 या उसके बाद वाले वर्शन पर।"],
    [/^Den kan ikke få macOS (\d+)/, null, "इस पर macOS $1 नहीं आ सकता, और FrostCopy को वही चाहिए।"],
    [/^Med Windows 10 eller 11\. Vi anbefaler (\d+) GB/, null, "Windows 10 या 11 पर। हम $1 GB मेमोरी रखते हैं।"],
    [/^Med en nyere Linux\. Vi anbefaler (\d+) GB/, null, "हाल के Linux पर। हम $1 GB मेमोरी रखते हैं।"],
    [/^Den har ARM-prosessor\. Klart er laget for Intel og AMD/, null, "इसमें ARM प्रोसेसर है। Windows वाला FrostCopy Intel और AMD के लिए बना है, और इस कंप्यूटर पर आज़माया नहीं गया है।"],
    [/^Den har ARM-prosessor\. Klart for Linux/, "usikkert", "इसमें ARM प्रोसेसर है। arm64 पैकेज डाउनलोड पेज पर है। इस मॉडल पर आज़माया नहीं गया है।"],
    [/^Klart trenger Windows/, null, "FrostCopy को Windows 10 या 11 चाहिए।"],
    [/Chromebook/, null, "Chromebook पर FrostCopy नहीं चलता।"],
    [/^Klart er et program for Mac, Windows og Linux/, null, "FrostCopy Mac, Windows और Linux का प्रोग्राम है।"],
  ];
  function engelsk(m) {
    for (var i = 0; i < TEKST.length; i++) {
      var t = TEKST[i], treff = t[0].exec(m.tekst || "");
      if (treff) return { svar: t[1] || m.svar, tekst: t[2].replace("$1", treff[1] || "") };
    }
    return { svar: m.svar, tekst: "" };
  }
  var venter = null;
  var runde = 0;

  function si(tekst) {
    melding.textContent = tekst || "";
    melding.hidden = !tekst;
  }

  function tom() {
    while (liste.firstChild) liste.removeChild(liste.firstChild);
  }

  function el(navn, klasse, tekst) {
    var e = document.createElement(navn);
    if (klasse) e.className = klasse;
    if (tekst) e.textContent = tekst;
    return e;
  }

  function vis(svar) {
    tom();
    if (!svar || !svar.treff) return si("");
    if (!svar.treff.length) {
      // Verken modellen, merket eller systemet er kjent: be om det, i stedet for å gjette.
      return si(svar.generelt ? "यह कंप्यूटर नहीं मिला। कंपनी और मॉडल लिखें, जैसे ThinkPad T14।" : "");
    }
    if (svar.generelt && svar.merke) si("यह मॉडल ठीक-ठीक नहीं मिला। " + svar.merke + " के कंप्यूटर के लिए यह लागू होता है:");
    else if (svar.generelt) si("यह मॉडल ठीक-ठीक नहीं मिला। इस तरह के कंप्यूटर पर यह लागू होता है:");
    else if (svar.naer) si("यह मॉडल ठीक-ठीक नहीं मिला। सबसे पास ये हैं:");
    else if (svar.flere) si(svar.treff.length + " दिख रहे हैं, कुल " + (svar.treff.length + svar.flere) + " में से। अपना मॉडल पाने के लिए थोड़ा और लिखें।");
    else si("");
    svar.treff.forEach(function (m) {
      var li = el("li");
      var e = engelsk(m);
      li.appendChild(el("span", "v-svar " + (ORD[e.svar] ? e.svar : "usikkert"), ORD[e.svar] || ORD.usikkert));
      var navn = el("span", "v-sjekk-navn", m.navn);
      navn.appendChild(el("small", "", [m.merke, SLAG[m.slag] || ""].filter(Boolean).join(" · ")));
      li.appendChild(navn);
      li.appendChild(el("span", "v-sjekk-hvorfor", e.tekst));
      liste.appendChild(li);
    });
  }

  function sok() {
    var q = felt.value.trim();
    var min = ++runde;
    if (q.length < 2) {
      tom();
      return si("");
    }
    fetch("/klart/api/maskin?q=" + encodeURIComponent(q))
      .then(function (r) {
        if (!r.ok) throw new Error(String(r.status));
        return r.json();
      })
      .then(function (svar) {
        // Et eldre svar skal ikke skrive over et nyere.
        if (min === runde) vis(svar);
      })
      .catch(function () {
        if (min !== runde) return;
        tom();
        si("अभी यह खोज नहीं हो सकी। थोड़ी देर में फिर कोशिश करें।");
      });
  }

  felt.addEventListener("input", function () {
    clearTimeout(venter);
    venter = setTimeout(sok, 180);
  });
  felt.form.addEventListener("submit", function (e) {
    e.preventDefault();
    clearTimeout(venter);
    sok();
  });
  boks.querySelectorAll("[data-v-prov]").forEach(function (k) {
    k.addEventListener("click", function () {
      felt.value = k.getAttribute("data-v-prov");
      felt.focus({ preventScroll: true });
      sok();
    });
  });
})();
