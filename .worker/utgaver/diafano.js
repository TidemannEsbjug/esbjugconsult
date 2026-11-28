// Diáfano (Brasil em pt-BR em /diafano/; Argentina, Chile e Colômbia em es-419 em /diafano/es/). Páginas em diafano/.
// Sem preços nem pedidos por enquanto (os preços estão ocultos em todas as edições fora da Noruega): o módulo só tem as
// rotas, o download e as mensagens de erro da API. O aplicativo brasileiro abre /diafano/ativar; o hispano-americano,
// /diafano/activar (página estática). As três edições hispano-americanas são compilações separadas (VITE_KLART_MARKED=ar|cl|co).
const P = "2026-11-28";
const sett = (m, mac, win, deb) => ({
  [`${m}mac`]: { key: `${P}/${m.replace(/-$/, "") || "br"}/${mac}`, navn: "Diáfano.dmg" },
  [`${m}windows`]: { key: `${P}/${m.replace(/-$/, "") || "br"}/${win}`, navn: "Diáfano.exe" },
  [`${m}linux`]: { key: `${P}/${m.replace(/-$/, "") || "br"}/${deb}_amd64.deb`, navn: `${deb}_amd64.deb` },
  [`${m}linux-arm`]: { key: `${P}/${m.replace(/-$/, "") || "br"}/${deb}_arm64.deb`, navn: `${deb}_arm64.deb` },
});
const F = ["Diafano_0.1.0_universal.dmg", "Diafano_0.1.0_x64-setup.exe", "Diafano_0.1.0"];

export default {
  kode: "br",
  land: "Brasil, Argentina, Chile, Colombia",
  sti: "diafano",
  alias: ["diáfano", "diafano-br", "diafano-ar", "diafano-cl", "diafano-co"],
  aktivering: "ativar",
  prisSti: "precos",
  navn: "Diáfano",
  avsender: { email: "diafano@esbjugconsult.com", name: "Diáfano" },
  prefiks: "DIAFANO-",
  // Ingen bestilling ennå: handleUtgave svarer 404 uten pris.
  pris: null,
  filer: { ...sett("", ...F), ...sett("ar-", ...F), ...sett("cl-", ...F), ...sett("co-", ...F) },
  t: {
    ikkeFunnet: "Não encontrado.",
    feilServer: (eier) => `Algo deu errado do nosso lado. Tente de novo em instantes ou escreva para ${eier}.`,
  },
};
