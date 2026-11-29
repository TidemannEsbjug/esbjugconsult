// FrostCopy Canada (en-CA, fr-CA). Sider i frostcopy-ca/, servert på /frostcopy-ca/. Appen åpner /frostcopy-ca/activate (fransk: /frostcopy-ca/activer).
// Uten priser og bestilling (prisene er skjult i alle utgaver utenfor Norge): bare rutene, nedlastingene og API-ets feiltekster. 29.11.2026.
// 29.11. formiddag: bygd på nytt med den franske setningsleseren og fransk Tesseract (Klart-ca 25ab62e0). Filene er over
// 300 MiB og ligger i R2 som tre deler hver (klart.js nedlastingIDeler).
const P = "2026-11-29b/ca";
const deler = (f) => [0, 1, 2].map((i) => `${P}/${f}.part${i}`);
export default {
  kode: "ca",
  land: "Canada",
  sti: "frostcopy-ca",
  alias: ["frostcopy-canada"],
  aktivering: "activate",
  prisSti: "pricing",
  navn: "FrostCopy",
  avsender: { email: "frostcopy@esbjugconsult.com", name: "FrostCopy" },
  prefiks: "FROSTCOPY-",
  pris: null,
  filer: {
    "mac": { key: `${P}/FrostCopy_0.1.0_universal.dmg`, deler: deler("FrostCopy_0.1.0_universal.dmg"), navn: "FrostCopy.dmg" },
    "windows": { key: `${P}/FrostCopy_0.1.0_x64-setup.exe`, deler: deler("FrostCopy_0.1.0_x64-setup.exe"), navn: "FrostCopy.exe" },
    "linux": { key: `${P}/FrostCopy_0.1.0_amd64.deb`, deler: deler("FrostCopy_0.1.0_amd64.deb"), navn: "FrostCopy_0.1.0_amd64.deb" },
    "linux-arm": { key: `${P}/FrostCopy_0.1.0_arm64.deb`, deler: deler("FrostCopy_0.1.0_arm64.deb"), navn: "FrostCopy_0.1.0_arm64.deb" },
  },
  t: {
    ikkeFunnet: "Not found.",
    feilServer: (eier) => `Something went wrong on our side. Please try again in a moment or write to ${eier}.`,
  },
};
