// FrostCopy India (en-IN). Pages in frostcopy-in/, served at /frostcopy-in/. The app opens /frostcopy-in/activate.
// No prices or orders yet (prices are hidden in every edition outside Norway): only routes, downloads and the API's error texts.
const P = "2026-11-29/in";
export default {
  kode: "in",
  land: "India",
  sti: "frostcopy-in",
  alias: ["frostcopy-india", "frost-copy-in", "frostcopyin"],
  aktivering: "activate",
  prisSti: "pricing",
  navn: "FrostCopy",
  avsender: { email: "frostcopy@esbjugconsult.com", name: "FrostCopy" },
  prefiks: "FROSTCOPY-",
  pris: null,
  filer: {
    mac: { key: `${P}/FrostCopy_0.1.0_universal.dmg`, navn: "FrostCopy.dmg" },
    windows: { key: `${P}/FrostCopy_0.1.0_x64-setup.exe`, navn: "FrostCopy.exe" },
    linux: { key: `${P}/FrostCopy_0.1.0_amd64.deb`, navn: "FrostCopy_0.1.0_amd64.deb" },
    "linux-arm": { key: `${P}/FrostCopy_0.1.0_arm64.deb`, navn: "FrostCopy_0.1.0_arm64.deb" },
  },
  t: {
    ikkeFunnet: "Not found.",
    feilServer: (eier) => `Something went wrong on our side. Please try again in a moment or write to ${eier}.`,
  },
};
