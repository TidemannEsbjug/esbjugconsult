// Kopier-knapper på tekstene og HTML-koden (samme oppførsel som på til-it.html).
(function () {
  var melding = document.getElementById("melding");

  function medMarkering(tekst) {
    var felt = document.createElement("textarea");
    felt.value = tekst;
    felt.setAttribute("readonly", "");
    felt.className = "s-skjult";
    document.body.appendChild(felt);
    felt.select();
    var gikk = false;
    try { gikk = document.execCommand("copy"); } catch (e) {}
    document.body.removeChild(felt);
    return gikk;
  }

  function tilUtklipp(tekst) {
    var api = navigator.clipboard && window.isSecureContext
      ? navigator.clipboard.writeText(tekst)
      : Promise.reject();
    return api.catch(function () {
      if (!medMarkering(tekst)) throw new Error("kopiering nektet");
    });
  }

  function kopier(blokk) {
    var knapp = blokk.querySelector(".kopier");
    var tekst = blokk.querySelector("pre").textContent.replace(/\s+$/, "");
    tilUtklipp(tekst).then(
      function () {
        knapp.textContent = "Kopiert ✓";
        knapp.classList.add("kopiert");
        melding.textContent = "Teksten er kopiert.";
      },
      function () {
        knapp.textContent = "Marker selv";
        melding.textContent = "Kunne ikke kopiere. Marker teksten og kopier den selv.";
      }
    );
    clearTimeout(knapp._tid);
    knapp._tid = setTimeout(function () {
      knapp.textContent = "Kopier";
      knapp.classList.remove("kopiert");
    }, 2200);
  }

  var blokker = document.querySelectorAll(".cmd");
  for (var i = 0; i < blokker.length; i++) {
    (function (blokk) {
      var knapp = document.createElement("button");
      knapp.type = "button";
      knapp.className = "kopier";
      knapp.textContent = "Kopier";
      knapp.setAttribute("aria-label", "Kopier: " + blokk.getAttribute("data-hvor"));
      knapp.addEventListener("click", function () { kopier(blokk); });
      var bar = document.createElement("div");
      bar.className = "cmd-bar";
      var hvor = document.createElement("span");
      hvor.textContent = blokk.getAttribute("data-hvor") || "";
      bar.appendChild(hvor);
      bar.appendChild(knapp);
      blokk.insertBefore(bar, blokk.firstChild);
    })(blokker[i]);
  }
})();
