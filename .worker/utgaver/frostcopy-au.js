// FrostCopy Australia (en-AU). Sider i frostcopy-au/, servert på /frostcopy-au/. Appen åpner /frostcopy-au/activate.
// Uten priser og bestilling (prisene er skjult i alle utgaver utenfor Norge): bare rutene, nedlastingene og API-ets feiltekster. 29.11.2026.
const P = "2026-11-29/au";
export default {
  kode: "au",
  land: "Australia",
  sti: "frostcopy-au",
  alias: ["frostcopy-australia"],
  aktivering: "activate",
  prisSti: "pricing",
  navn: "FrostCopy",
  avsender: { email: "frostcopy@esbjugconsult.com", name: "FrostCopy" },
  prefiks: "FROSTCOPY-",
  pris: null,
  filer: {
    "mac": { key: `${P}/FrostCopy_0.1.0_universal.dmg`, navn: "FrostCopy.dmg" },
    "windows": { key: `${P}/FrostCopy_0.1.0_x64-setup.exe`, navn: "FrostCopy.exe" },
    "linux": { key: `${P}/FrostCopy_0.1.0_amd64.deb`, navn: "FrostCopy_0.1.0_amd64.deb" },
    "linux-arm": { key: `${P}/FrostCopy_0.1.0_arm64.deb`, navn: "FrostCopy_0.1.0_arm64.deb" },
  },
  t: {
    ikkeFunnet: "Not found.",
    feilServer: (eier) => `Something went wrong on our side. Please try again in a moment or write to ${eier}.`,
  },
};
