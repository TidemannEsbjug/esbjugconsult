// Límpido México (es-MX). Sider i limpido/, servert på /limpido/. Appen åpner /limpido/activar.
// Uten priser og bestilling (prisene er skjult i alle utgaver utenfor Norge): bare rutene, nedlastingene og API-ets feiltekster. 29.11.2026.
const P = "2026-11-29/mx";
export default {
  kode: "mx",
  land: "México",
  sti: "limpido",
  alias: ["limpido-mx", "límpido"],
  aktivering: "activar",
  prisSti: "precios",
  navn: "Límpido",
  avsender: { email: "limpido@esbjugconsult.com", name: "Límpido" },
  prefiks: "LIMPIDO-",
  pris: null,
  filer: {
    "mac": { key: `${P}/Limpido_0.1.0_universal.dmg`, navn: "Límpido.dmg" },
    "windows": { key: `${P}/Limpido_0.1.0_x64-setup.exe`, navn: "Límpido.exe" },
    "linux": { key: `${P}/Limpido_0.1.0_amd64.deb`, navn: "Limpido_0.1.0_amd64.deb" },
    "linux-arm": { key: `${P}/Limpido_0.1.0_arm64.deb`, navn: "Limpido_0.1.0_arm64.deb" },
  },
  t: {
    ikkeFunnet: "No encontrado.",
    feilServer: (eier) => `Algo salió mal de nuestro lado. Intente de nuevo en un momento o escriba a ${eier}.`,
  },
};
