(function () {
  var CHAVE = "diafano-pais";
  var NOMES = { ar: "Argentina", cl: "Chile", co: "Colombia" };
  function ler() {
    var g = "";
    try { g = localStorage.getItem(CHAVE) || ""; } catch (e) { g = ""; }
    if (g === "ar" || g === "cl" || g === "co") return g;
    var lang = ((navigator.languages && navigator.languages[0]) || navigator.language || "").toLowerCase();
    if (lang.indexOf("es-cl") === 0) return "cl";
    if (lang.indexOf("es-co") === 0) return "co";
    if (lang.indexOf("es-ar") === 0) return "ar";
    return "ar";
  }
  function aplicar(cc) {
    if (!NOMES[cc]) cc = "ar";
    document.documentElement.setAttribute("data-pais", cc);
    var nome = NOMES[cc];
    var nomes = document.querySelectorAll("[data-pais-nome]");
    for (var i = 0; i < nomes.length; i++) nomes[i].textContent = nome;
    var blocos = document.querySelectorAll("[data-pais-bloco]");
    for (var j = 0; j < blocos.length; j++) blocos[j].hidden = blocos[j].getAttribute("data-pais-bloco") !== cc;
    var links = document.querySelectorAll("[data-dl]");
    for (var k = 0; k < links.length; k++) {
      var tipo = links[k].getAttribute("data-dl");
      var rotulo = links[k].getAttribute("data-rotulo") || tipo;
      links[k].setAttribute("href", "/diafano/download/" + cc + "-" + tipo);
      links[k].setAttribute("aria-label", "Descargar para " + rotulo + " · " + nome);
    }
    var botoes = document.querySelectorAll("[data-pais-btn]");
    for (var n = 0; n < botoes.length; n++) {
      botoes[n].setAttribute("aria-pressed", botoes[n].getAttribute("data-pais-btn") === cc ? "true" : "false");
    }
    try { localStorage.setItem(CHAVE, cc); } catch (e) {}
  }
  var botoes = document.querySelectorAll("[data-pais-btn]");
  for (var i = 0; i < botoes.length; i++) {
    botoes[i].addEventListener("click", function () {
      aplicar(this.getAttribute("data-pais-btn"));
    });
  }
  aplicar(ler());
})();
