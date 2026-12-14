// https://esbjugconsult.com is the one address: www and plain http go there with the same path, so
// www.esbjugconsult.com/jev ends up at the Jev module too. /chat/* is the live chat; everything
// else is the static site. /login/ (customer portal) and /kunde/ (behind login) are in kunde.js.
import { handleChat, pageVisit } from "./chat.js";
import { handleKunde } from "./kunde.js";
import { erLansert, handleAllesKlar, handleFrostCopy, handleKlart, handleNedlasting, handleTest, handleUtgave, harTest, UTGAVER, utgaveFraSti } from "./klart.js";
export { ChatHub } from "./chat.js";
export { KlartLager } from "./klart.js";
export { DirekteRele } from "./direkte.js";
import { handleDirekte } from "./direkte.js";

// Klart under snø (se fetch). Gruppe 1 er første mappe.
const SNØ = true;
const SNØ_STI = /^\/(klart|GDPR|klartny|klart-web|frostcopy(?:-[a-z]{2})?|frost-copy|alles-klar|allesklar|allesklart|alles-klart|glockenklar|glatscher|cest-clair|chiarissimo|clair-klaar|clarisimo|clarissimo|diafano|klip-en-klaar|krystallklart|klappatochklart|paivanselva|wszystko-jasne|limpido|spiller)(?:\/|$)/;

// Prissidene som er skjult (se fetch). Gruppe 1 er utgavens forside.
const SKJULT_PRIS = /^\/(alles-klar|glockenklar|cest-clair|chiarissimo|clair-klaar\/fr|clair-klaar|clarisimo|klip-en-klaar|wszystko-jasne|klappatochklart|krystallklart|frostcopy-uk|frostcopy-in|frostcopy-au|frostcopy-nz|frostcopy-za|frostcopy-ng|frostcopy-sg|frostcopy-ph|frostcopy-ca|limpido|diafano\/es|diafano|frostcopy)\/(?:pris|preis|prix|prezzi|prijzen|precios|precos|preços|cennik|priser|pricing|buy)(?:\/|$)/;

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.hostname === "www.esbjugconsult.com" || (url.protocol === "http:" && url.hostname !== "localhost")) {
      url.hostname = url.hostname.replace(/^www\./, "");
      url.protocol = "https:";
      return Response.redirect(url.toString(), 301);
    }
    // Besøk på sidene til esbjug-jev (/jev, /merdspraket, /athena, /netkem, /vvskontakten), sendt hit over service binding,
    // så de gir samme varsel og telling som sidene her.
    if (url.pathname === "/intern/besok" && request.method === "POST") {
      if (!env.INTERN_KEY || request.headers.get("x-intern") !== env.INTERN_KEY) return new Response("Forbidden", { status: 403 });
      const b = await request.json();
      const v = pageVisit(new Request(b.url, { headers: b.headers }), env, new URL(b.url), false, b.cf || {});
      if (v) await v;
      return new Response(null, { status: 204 });
    }
    // Direktesending fra Efficient-appen til /videotest (se .worker/direkte.js).
    if (url.pathname === "/videotest/ws") return handleDirekte(request, env);
    if (url.pathname.startsWith("/chat/")) return handleChat(request, env, url);
    if (url.pathname === "/bank/tilbake") return handleChat(request, env, url);
    // /monitor/ var testsiden for kameraet ved pulten. Kortet er på forsiden nå.
    if (url.pathname === "/monitor" || url.pathname.startsWith("/monitor/")) { url.pathname = "/"; return Response.redirect(url.toString(), 301); }
    // /hjem/ var testsiden for huset, rommene og replay. Det er på forsiden nå.
    if (url.pathname === "/hjem" || url.pathname.startsWith("/hjem/")) { url.pathname = "/"; return Response.redirect(url.toString(), 301); }
    // /sherpa/ var forsøket med AI-sherpa-heroen. Det er forsiden fra 28.10.2026 (?tekst=bla følger med).
    if (url.pathname === "/sherpa" || url.pathname.startsWith("/sherpa/")) { url.pathname = "/"; return Response.redirect(url.toString(), 301); }
    // 9.12.2026 (eieren): Klart er lagt under snø til lanseringen. Alle Klart-sidene (alle utgavene, nedlastingene, spilleren og
    // nettleserappen) sendes til forsiden (302, så de kan komme tilbake). API-ene under hver utgave (/<utgave>/api/…) svarer
    // fortsatt, så programmer som alt er installert kan aktivere og fornye. Filer (bilder o.l.) serveres som før.
    // For å åpne igjen: sett SNØ = false.
    if (SNØ) {
      const m = url.pathname.match(SNØ_STI);
      if (m && !/^\/[^/]+(?:\/[a-z]{2})?\/api\//.test(url.pathname)) {
        const fil = /\.[a-z0-9]{1,8}$/i.test(url.pathname) && !/\/(?:last-ned|download)\//.test(url.pathname);
        if (!fil) return Response.redirect(`${url.origin}${/^(klart|GDPR|klartny|klart-web)$/.test(m[1]) ? "/" : "/en/"}`, 302);
      }
    }
    // Podkasten og bloggen (innleggene laget ut fra episodene) er avpublisert fra 29.10.2026: sidene sendes til forsiden
    // (302, så de kan komme tilbake), og lyden og filene svarer 404, også for gamle versjoner. Filene ligger fortsatt i
    // repoet (utenfor opplastingen, se .assetsignore) og lyden i R2 (FILES, podcast/epN.m4a).
    if (/^\/(podcast|blogg)(\/|$)/.test(url.pathname)) {
      if (url.pathname.startsWith("/podcast/lyd/") || /\.[a-z0-9]+$/i.test(url.pathname)) return new Response("Not found", { status: 404 });
      url.pathname = "/"; url.search = ""; return Response.redirect(url.toString(), 302);
    }
    // Prisene er skjult fra 27.11.2026 i alle utgavene utenom den norske (/klart/pris/ er åpen): eieren skal gå gjennom
    // prisreglene først. Filene og prismodulene (price.js) ligger der fortsatt; sidene sendes til utgavens forside (302,
    // så de kan komme tilbake) og filene svarer 404, også for gamle versjoner. For å åpne igjen: fjern SKJULT_PRIS.
    const skjult = url.pathname.match(SKJULT_PRIS);
    if (skjult) {
      if (/\.[a-z0-9]+$/i.test(url.pathname)) return new Response("Not found", { status: 404 });
      return Response.redirect(`${url.origin}/${skjult[1]}/`, 302);
    }
    // Siden slik den så ut ved en tidligere versjon (lagret i R2 fra GitHub, se versjonerOppdater i chat.js).
    const ver = url.pathname.match(/^\/versjon\/([0-9a-f]{40})\/?$/);
    if (ver) return versjonSide(env, url, ver[1]);
    const verFil = url.pathname.match(/^\/versjon-fil\/([0-9a-f]{40})\/(.+)$/);
    if (verFil) return versjonFil(env, verFil[1], verFil[2]);
    // Filer en gammel versjon henter på andre måter (bakgrunnsbilder i stilarket o.l.): finnes de ikke lenger, hentes de
    // slik de var i den versjonen.
    const fraVer = (request.headers.get("Referer") || "").match(/\/versjon(?:-fil)?\/([0-9a-f]{40})\//);
    if (fraVer && request.method === "GET" && !/^\/(?:chat|versjon|podcast\/lyd)\//.test(url.pathname)) {
      const nå = await env.ASSETS.fetch(request);
      if (nå.status !== 404) return nå;
      return versjonFil(env, fraVer[1], url.pathname.slice(1));
    }   // SpareBank 1 sin BankID-innlogging kommer tilbake hit
    // Klart: prøveperiode, kjøp og aktiveringskoder (klart.js). /GDPR/api/ og /GDPR/last-ned/ virker
    // fortsatt, fordi Stripe-webhooken og eldre versjoner av appen bruker dem.
    if (/^\/(klart|GDPR)\/api\//.test(url.pathname)) return medHoder(await handleKlart(request, env, url));
    if (/^\/(klart|GDPR)\/last-ned\//.test(url.pathname)) return medHoder(await handleNedlasting(request, env, url));
    // FrostCopy: kjøp i dollar etter størrelse og bransje (klart.js, handleFrostCopy).
    if (url.pathname.startsWith("/frostcopy/api/")) return handleFrostCopy(request, env, url);
    // Alles Klar: kjøp i euro på faktura, for virksomheter, kommuner og myndigheter (klart.js, handleAllesKlar).
    if (url.pathname.startsWith("/alles-klar/api/")) return handleAllesKlar(request, env, url);
    // «Lizenz kaufen» i Alles Klar åpner /alles-klar/aktiver?hva=kjop&maskin=…: kjøpet skjer på prissiden.
    if (/^\/alles-klar\/aktiver\/?$/.test(url.pathname) && url.searchParams.get("hva") === "kjop") {
      return Response.redirect(url.origin + "/alles-klar/pris/", 302);
    }
    // Alles Klar (tysk) og FrostCopy (amerikansk) har egne sider og egne installasjonsfiler.
    if (/^\/(alles-klar\/last-ned|frostcopy\/(last-ned|download))\//.test(url.pathname)) return handleNedlasting(request, env, url);
    // Skrivemåter folk prøver, og adressen FrostCopy-appen åpner for kjøp (/klart/us/buy).
    if (/^\/(allesklar|allesklart|alles-klart)(\/|$)/.test(url.pathname)) {
      url.pathname = url.pathname.replace(/^\/[^/]+/, "/alles-klar").replace(/^\/alles-klar$/, "/alles-klar/");
      return Response.redirect(url.toString(), 301);
    }
    if (/^\/frost-copy(\/|$)/.test(url.pathname)) {
      url.pathname = url.pathname.replace(/^\/[^/]+/, "/frostcopy").replace(/^\/frostcopy$/, "/frostcopy/");
      return Response.redirect(url.toString(), 301);
    }
    if (/^\/klart\/us\/buy\/?$/.test(url.pathname)) {
      url.pathname = "/frostcopy/buy/";
      return Response.redirect(url.toString(), 302);
    }
    // De andre utgavene (FrostCopy UK, C'est Clair, Clarísimo, Chiarissimo, Klip en Klaar, Wszystko Jasne):
    // statiske sider i hver sin mappe, kjøp og nedlasting gjennom handleUtgave og handleNedlasting.
    const utgave = utgaveFraSti(url.pathname);
    if (utgave) {
      if (url.pathname.startsWith(`/${utgave.sti}/api/`)) return handleUtgave(request, env, url, utgave);
      if (url.pathname.startsWith(`/${utgave.sti}/download/`)) return handleNedlasting(request, env, url);
      // Appens «kjøp lisens» åpner aktiveringsadressen med ?hva=kjop: kjøpet skjer på prissiden.
      if (url.pathname.replace(/\/$/, "") === `/${utgave.sti}/${utgave.aktivering}` && url.searchParams.get("hva") === "kjop") {
        return Response.redirect(`${url.origin}/${utgave.sti}/${utgave.prisSti}/`, 302);
      }
    }
    // Skrivemåter folk prøver for de samme utgavene.
    for (const u of Object.values(UTGAVER)) {
      const forsok = url.pathname.split("/")[1];
      let ord = forsok; try { ord = decodeURIComponent(forsok).toLowerCase(); } catch {}
      if (forsok && forsok !== u.sti && u.alias.includes(ord)) {
        url.pathname = url.pathname.replace(/^\/[^/]+/, "/" + u.sti);
        if (url.pathname === "/" + u.sti) url.pathname += "/";
        return Response.redirect(url.toString(), 301);
      }
    }
    // /login/ er kundeportalen, /kunde/ er lukket bak innlogging.
    if (url.pathname.startsWith("/login/") || url.pathname.startsWith("/kunde/")) {
      try { const visit = pageVisit(request, env, url); if (visit) ctx.waitUntil(visit); } catch {}
      return handleKunde(request, env, url);
    }
    // /ny/ var arbeidskopien av V2. V2 er forsiden fra 7.10.2026, så gamle lenker sendes dit (spørrestrengen følger med).
    // /new2/ var arbeidskopien med kartet som hero; den er forsiden fra 22.10.2026.
    if (url.pathname === "/new2" || url.pathname.startsWith("/new2/")) {
      url.pathname = "/";
      return Response.redirect(url.toString(), 301);
    }
    if (url.pathname === "/ny" || url.pathname.startsWith("/ny/")) {
      url.pathname = url.pathname.startsWith("/ny/en") ? "/en/" : "/";
      return Response.redirect(url.toString(), 301);
    }
    // Klart i nettleseren (eieren 29.11.2026): hele programmet kjører hos den besøkende; ingenting av filene,
    // nøklene eller listene sendes hit. Siden ligger i klart-web/ (bygget fra Klart-web, `vite build --mode web`);
    // modellene er for store for de statiske filene (25 MiB) og hentes fra R2, klart-nedlasting/klart-web/modell/.
    if (/^\/klart-web(\/|$)/.test(url.pathname)) return await klartWeb(request, env, ctx, url);
    // Klart bor på /klart/. Filene ligger i mappa GDPR/, men adressen i nettleseren blir stående på
    // /klart/. Gamle lenker til /gdpr, /GDPR, /Klart osv. sendes til /klart/, med spørrestrengen.
    const klart = url.pathname.match(/^\/(?:klart|gdpr)(\/.*)?$/i);
    if (klart) {
      const rest = klart[1] || "/";
      if (url.pathname !== "/klart" + rest) {
        url.pathname = "/klart" + rest;
        return medHoder(Response.redirect(url.toString(), 301));
      }
      // Mens Klart bygges ferdig står bare «Kommer snart» ute. Sidene ligger
      // urørt i GDPR/; de serveres bare ikke. Aktiveringen må fortsette å virke,
      // ellers står en kunde med en lisenskode og kommer ingen vei — og siden
      // trenger fonten, ikonet og bildet sitt. Alt annet får forsiden.
      // Åpne igjen: fjern KLART_SNART og de to linjene som bruker den.
      const ÅPENT = /^\/(?:aktiver(?:\/.*)?|favicon\.png|fonts\.css|fonts\/.*|kommer-snart\.css|test\.css|test\.js|assets\/hero-vinter\.jpg|assets\/klart-ikon\.png)$/;
      // Inngangen til testversjonen (passord), se handleTest i klart.js.
      if (rest === "/test" || rest === "/test/") return medHoder(await handleTest(request, env, url));
      // Logg ut av testversjonen: kapselen slettes, og /klart viser passordet igjen.
      if (rest === "/ut" || rest === "/ut/") {
        return medHoder(new Response(null, { status: 303, headers: { location: "/klart/", "cache-control": "no-store", "set-cookie": "klart_test=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax" } }));
      }
      const fil = new URL(url);
      // Uten .html: Assets svarer 307 til adressa uten endelse, og den ville
      // kommet hit igjen og blitt skrevet om på nytt — en evig runddans.
      // Med testkapselen (riktig passord på /klart/test) vises de ekte sidene.
      // Etter lanseringen (erLansert, 11.11.2026 kl. 23.11) er siden åpen for alle.
      const snart = env.KLART_SNART === "ja" && !erLansert() && !ÅPENT.test(rest) && !(await harTest(request, env));
      // Uten kapselen får alt som er skjult passordsiden (ikke lenger «Kommer snart»; eieren 11.11.2026).
      if (snart) return medHoder(await handleTest(request, env, url));
      fil.pathname = "/GDPR" + (snart ? "/kommer-snart" : rest);
      let svar = await env.ASSETS.fetch(new Request(fil, request));
      if (snart) {
        // Siden står for alt som er skjult, så adressa blir stående og svaret
        // er sida selv. En omdirigering her ville bare sendt dem i ring.
        if (svar.status >= 300 && svar.status < 400) {
          const til = new URL(svar.headers.get("location") || "/GDPR/kommer-snart", url);
          svar = await env.ASSETS.fetch(new Request(til, request));
        }
        const hoder = new Headers(svar.headers);
        hoder.delete("location");
        hoder.set("cache-control", "no-store");
        return medHoder(new Response(svar.body, { status: svar.status === 200 ? 200 : svar.status, headers: hoder }));
      }
      // Assets legger til / på mapper (/klart/aktiver → /GDPR/aktiver/). Pek det tilbake til /klart.
      const til = svar.headers.get("location");
      if (til && /^(https?:\/\/[^/]+)?\/GDPR\//.test(til)) {
        const hoder = new Headers(svar.headers);
        hoder.set("location", til.replace(/\/GDPR\//, "/klart/"));
        return medHoder(new Response(svar.body, { status: svar.status, headers: hoder }));
      }
      // Programvinduet alene står i en iframe i heroen på forsiden (eieren 12.11.2026): bare den siden kan rammes inn,
      // og bare fra samme domene. Den teller ikke som besøk, ellers ville hver visning av forsiden gitt to.
      if (/^\/programvindu(?:\.html)?$/.test(rest)) {
        const ut = medHoder(svar);
        ut.headers.set("Content-Security-Policy", KLART_HODER["Content-Security-Policy"].replace("frame-ancestors 'none'", "frame-ancestors 'self'"));
        ut.headers.set("X-Frame-Options", "SAMEORIGIN");
        return ut;
      }
      // Trustkit-merkene (konsept 29.11.2026) skal kunne vises på kundenes egne sider: andre domener får hente dem,
      // og de telles ikke som besøk (siden lover at merket ikke sporer noen).
      if (/^\/trustkit\/merke\/[a-z0-9-]+\.svg$/.test(rest)) {
        const ut = medHoder(svar);
        ut.headers.set("Cross-Origin-Resource-Policy", "cross-origin");
        ut.headers.set("Cache-Control", "public, max-age=86400");
        return ut;
      }
      if (svar.status === 200) try { const visit = pageVisit(request, env, url); if (visit) ctx.waitUntil(visit); } catch {}
      if (/\.mp4$/i.test(url.pathname)) return medHoder(await medRange(request, svar));
      return medHoder(svar);
    }
    // Visit push for page loads (only pages that are actually served, so /klartny → /klartny/ counts once); never allowed
    // to break serving the page.
    const svar = await env.ASSETS.fetch(request);
    if (svar.status === 200) try { const visit = pageVisit(request, env, url); if (visit) ctx.waitUntil(visit); } catch {}
    if (/\.(mp4|m4v|webm|mov|mp3|m4a)$/i.test(url.pathname)) return medRange(request, svar);
    if (/^\/(en\/)?$/.test(url.pathname) && svar.status === 200) return forklaringSprak(request, svar, url);
    if (url.pathname === "/diafano/es/" && svar.status === 200) return diafanoLand(request, svar);
    return svar;
  },
};

// Forsidens seksjon 2 (forklaringsvideoen, eieren 25.11.2026): språket velges her på kanten, ut fra landet Cloudflare
// ser og Accept-Language, så siden kommer med riktig film og plakat og nettleseren ikke må hente eller bytte noe selv.
const FV_LAND = {"NO": "no", "SJ": "no", "US": "us", "GB": "gb", "IE": "ie", "DE": "de", "AT": "at", "CH": "ch", "LI": "li", "FR": "fr", "LU": "lu", "MC": "mc", "ES": "es", "AD": "ad", "IT": "it", "SM": "sm", "VA": "it", "NL": "nl", "PL": "pl", "SE": "se", "AX": "fisv", "DK": "dk", "FO": "fo", "GL": "gl", "BE": "be", "PT": "pt", "FI": "fi", "BR": "br", "AR": "ar", "CL": "cl", "CO": "co", "MX": "mx", "IN": "in", "CA": "ca", "AU": "au", "NZ": "nz", "ZA": "za", "NG": "ng", "SG": "sg", "PH": "ph", "AE": "ae", "AF": "af", "AG": "ag", "AI": "ai", "AL": "al", "AM": "am", "AO": "ao", "AS": "as", "AW": "aw", "AZ": "az", "BA": "ba", "BB": "bb", "BD": "bd", "BF": "bf", "BG": "bg", "BH": "bh", "BI": "bi", "BJ": "bj", "BM": "bm", "BN": "bn", "BO": "bo", "BS": "bs", "BT": "bt", "BW": "bw", "BZ": "bz", "CD": "cd", "CF": "cf", "CG": "cg", "CI": "ci", "CK": "ck", "CM": "cm", "CN": "cn", "CR": "cr", "CU": "cu", "CV": "cv", "CW": "cw", "CY": "cy", "CZ": "cz", "DJ": "dj", "DM": "dm", "DO": "do", "DZ": "dz", "EC": "ec", "EE": "ee", "EG": "eg", "ER": "er", "ET": "et", "FJ": "fj", "FM": "fm", "GA": "ga", "GD": "gd", "GE": "ge", "GG": "gg", "GH": "gh", "GI": "gi", "GM": "gm", "GN": "gn", "GR": "gr", "GT": "gt", "GU": "gu", "GW": "gw", "GY": "gy", "HK": "hk", "HN": "hn", "HR": "hr", "HT": "ht", "HU": "hu", "ID": "id", "IL": "il", "IM": "im", "IQ": "iq", "IS": "is", "JE": "je", "JM": "jm", "JO": "jo", "JP": "jp", "KE": "ke", "KG": "kg", "KH": "kh", "KI": "ki", "KM": "km", "KN": "kn", "KR": "kr", "KW": "kw", "KY": "ky", "KZ": "kz", "LA": "la", "LB": "lb", "LC": "lc", "LK": "lk", "LR": "lr", "LS": "ls", "LT": "lt", "LV": "lv", "LY": "ly", "MA": "ma", "MD": "md", "ME": "me", "MG": "mg", "MH": "mh", "MK": "mk", "ML": "ml", "MM": "mm", "MN": "mn", "MO": "mo", "MP": "mp", "MR": "mr", "MS": "ms", "MT": "mt", "MU": "mu", "MV": "mv", "MW": "mw", "MY": "my", "MZ": "mz", "NA": "na", "NC": "nc", "NE": "ne", "NI": "ni", "NP": "np", "NR": "nr", "NU": "nu", "OM": "om", "PA": "pa", "PE": "pe", "PF": "pf", "PG": "pg", "PK": "pk", "PR": "pr", "PS": "ps", "PW": "pw", "PY": "py", "QA": "qa", "RO": "ro", "RS": "rs", "RW": "rw", "SA": "sa", "SB": "sb", "SC": "sc", "SD": "sd", "SI": "si", "SK": "sk", "SL": "sl", "SN": "sn", "SO": "so", "SR": "sr", "SS": "ss", "ST": "st", "SV": "sv", "SX": "sx", "SY": "sy", "SZ": "sz", "TC": "tc", "TD": "td", "TG": "tg", "TH": "th", "TJ": "tj", "TL": "tl", "TM": "tm", "TN": "tn", "TO": "to", "TR": "tr", "TT": "tt", "TV": "tv", "TW": "tw", "TZ": "tz", "UA": "ua", "UG": "ug", "UY": "uy", "UZ": "uz", "VC": "vc", "VE": "ve", "VG": "vg", "VI": "vi", "VN": "vn", "VU": "vu", "WS": "ws", "XK": "xk", "YE": "ye", "ZM": "zm", "ZW": "zw"};
const FV_MERKE = {"no": "Klart", "us": "FrostCopy", "gb": "FrostCopy", "de": "Alles Klar", "at": "Glockenklar", "fr": "C’est Clair", "es": "Clarísimo", "it": "Chiarissimo", "nl": "Klip en Klaar", "pl": "Wszystko Jasne", "se": "Klappat och Klart", "dk": "Krystallklart", "benl": "Clair & Klaar", "befr": "Clair & Klaar", "bede": "Clair & Klaar", "ie": "FrostCopy", "chde": "Glatscher", "chfr": "Glatscher", "chit": "Glatscher", "pt": "Claríssimo", "fi": "Päivänselvä", "fisv": "Päivänselvä", "br": "Diáfano", "ar": "Diáfano", "cl": "Diáfano", "co": "Diáfano", "mx": "Límpido", "in": "FrostCopy", "ca": "FrostCopy", "cafr": "FrostCopy", "au": "FrostCopy", "nz": "FrostCopy", "za": "FrostCopy", "ng": "FrostCopy", "sg": "FrostCopy", "ph": "FrostCopy", "ad": "FrostCopy", "ae": "Bellouri", "af": "FrostCopy", "ag": "FrostCopy", "ai": "FrostCopy", "al": "Qartazi", "am": "Հստակ", "ao": "Claríssimo", "as": "FrostCopy", "aw": "Klip en Klaar", "az": "FrostCopy", "ba": "Kristalno", "bb": "FrostCopy", "bd": "FrostCopy", "bf": "FrostCopy", "bg": "FrostCopy", "bh": "Bellouri", "bi": "FrostCopy", "bj": "FrostCopy", "bm": "FrostCopy", "bn": "Jelas", "bo": "Diáfano", "bs": "FrostCopy", "bt": "FrostCopy", "bw": "FrostCopy", "bz": "FrostCopy", "cd": "FrostCopy", "cf": "FrostCopy", "cg": "FrostCopy", "ci": "FrostCopy", "ck": "FrostCopy", "cm": "FrostCopy", "cn": "FrostCopy", "cr": "Diáfano", "cu": "Diáfano", "cv": "Claríssimo", "cw": "Klip en Klaar", "cy": "FrostCopy", "cz": "FrostCopy", "dj": "Bellouri", "dm": "FrostCopy", "do": "Diáfano", "dz": "Bellouri", "ec": "Diáfano", "ee": "Kristallselge", "eg": "Bellouri", "er": "FrostCopy", "et": "FrostCopy", "fj": "FrostCopy", "fm": "FrostCopy", "fo": "Krystallklart", "ga": "FrostCopy", "gd": "FrostCopy", "ge": "ბროლივით", "gg": "FrostCopy", "gh": "FrostCopy", "gi": "FrostCopy", "gl": "Krystallklart", "gm": "FrostCopy", "gn": "FrostCopy", "gr": "Ξάστερο", "gt": "Diáfano", "gu": "FrostCopy", "gw": "Claríssimo", "gy": "FrostCopy", "hk": "明淨", "hn": "Diáfano", "hr": "FrostCopy", "ht": "FrostCopy", "hu": "Tiszta", "id": "FrostCopy", "il": "ברור כשמש", "im": "FrostCopy", "iq": "Bellouri", "is": "Kristaltært", "je": "FrostCopy", "jm": "FrostCopy", "jo": "Bellouri", "jp": "FrostCopy", "ke": "FrostCopy", "kg": "FrostCopy", "kh": "FrostCopy", "ki": "FrostCopy", "km": "Bellouri", "kn": "FrostCopy", "kr": "말끔", "kw": "Bellouri", "ky": "FrostCopy", "kz": "Ап-анық", "la": "FrostCopy", "lb": "Bellouri", "lc": "FrostCopy", "li": "FrostCopy", "lk": "FrostCopy", "lr": "FrostCopy", "ls": "FrostCopy", "lt": "Krištolinis", "lu": "FrostCopy", "lv": "Kristālskaidrs", "ly": "Bellouri", "ma": "Bellouri", "mc": "FrostCopy", "md": "Limpede", "me": "Kristalno", "mg": "FrostCopy", "mh": "FrostCopy", "mk": "Кристално", "ml": "FrostCopy", "mm": "FrostCopy", "mn": "FrostCopy", "mo": "明淨", "mp": "FrostCopy", "mr": "Bellouri", "ms": "FrostCopy", "mt": "FrostCopy", "mu": "FrostCopy", "mv": "FrostCopy", "mw": "FrostCopy", "my": "Jelas", "mz": "Claríssimo", "na": "FrostCopy", "nc": "FrostCopy", "ne": "FrostCopy", "ni": "Diáfano", "np": "FrostCopy", "nr": "FrostCopy", "nu": "FrostCopy", "om": "Bellouri", "pa": "Diáfano", "pe": "Diáfano", "pf": "FrostCopy", "pg": "FrostCopy", "pk": "FrostCopy", "pr": "FrostCopy", "ps": "Bellouri", "pw": "FrostCopy", "py": "Diáfano", "qa": "Bellouri", "ro": "Limpede", "rs": "Kristalno", "rw": "FrostCopy", "sa": "Bellouri", "sb": "FrostCopy", "sc": "FrostCopy", "sd": "Bellouri", "si": "FrostCopy", "sk": "FrostCopy", "sl": "FrostCopy", "sm": "FrostCopy", "sn": "FrostCopy", "so": "FrostCopy", "sr": "Klip en Klaar", "ss": "FrostCopy", "st": "Claríssimo", "sv": "Diáfano", "sx": "Klip en Klaar", "sy": "Bellouri", "sz": "FrostCopy", "tc": "FrostCopy", "td": "FrostCopy", "tg": "FrostCopy", "th": "FrostCopy", "tj": "FrostCopy", "tl": "Claríssimo", "tm": "FrostCopy", "tn": "Bellouri", "to": "FrostCopy", "tr": "Lekesiz", "tt": "FrostCopy", "tv": "FrostCopy", "tw": "明淨", "tz": "FrostCopy", "ua": "Кришталево", "ug": "FrostCopy", "uy": "Diáfano", "uz": "FrostCopy", "vc": "FrostCopy", "ve": "Diáfano", "vg": "FrostCopy", "vi": "FrostCopy", "vn": "FrostCopy", "vu": "FrostCopy", "ws": "FrostCopy", "xk": "Qartazi", "ye": "Bellouri", "zm": "FrostCopy", "zw": "FrostCopy"};
const FV_MAPPE = {"no": "/klart/film/forklaring.mp4", "us": "/frostcopy/film/forklaring.mp4", "gb": "/frostcopy-uk/film/forklaring.mp4", "de": "/alles-klar/film/forklaring.mp4", "at": "/glockenklar/film/forklaring.mp4", "fr": "/cest-clair/film/forklaring.mp4", "es": "/clarisimo/film/forklaring.mp4", "it": "/chiarissimo/film/forklaring.mp4", "nl": "/klip-en-klaar/film/forklaring.mp4", "pl": "/wszystko-jasne/film/forklaring.mp4", "se": "/klappatochklart/film/forklaring.mp4", "dk": "/krystallklart/film/forklaring.mp4", "benl": "/clair-klaar/film/forklaring.mp4", "befr": "/clair-klaar/fr/film/forklaring.mp4", "bede": "/clair-klaar/film/forklaring-de.mp4", "ie": "/frostcopy-ie/film/forklaring.mp4", "chde": "/glatscher/film/forklaring.mp4", "chfr": "/glatscher/film/forklaring-fr.mp4", "chit": "/glatscher/film/forklaring-it.mp4", "pt": "/clarissimo/film/forklaring-pt.mp4", "fi": "/paivanselva/film/forklaring.mp4", "fisv": "/paivanselva/film/forklaring-sv.mp4", "br": "/diafano/film/forklaring.mp4", "ar": "/diafano/es/film/forklaring-ar.mp4", "cl": "/diafano/es/film/forklaring-cl.mp4", "co": "/diafano/es/film/forklaring-co.mp4", "mx": "/limpido/film/forklaring.mp4", "in": "/frostcopy-in/film/forklaring.mp4", "ca": "/frostcopy-ca/film/forklaring.mp4", "cafr": "/frostcopy-ca/film/forklaring-fr.mp4", "au": "/frostcopy-au/film/forklaring.mp4", "nz": "/frostcopy-nz/film/forklaring.mp4", "za": "/frostcopy-za/film/forklaring.mp4", "ng": "/frostcopy-ng/film/forklaring.mp4", "sg": "/frostcopy-sg/film/forklaring.mp4", "ph": "/frostcopy-ph/film/forklaring.mp4", "ad": "https://zinober.si/ad/frostcopy/film/forklaring.mp4", "ae": "https://zinober.si/ae/bellouri/film/forklaring.mp4", "af": "https://zinober.si/af/frostcopy/film/forklaring.mp4", "ag": "https://zinober.si/ag/frostcopy/film/forklaring.mp4", "ai": "https://zinober.si/ai/frostcopy/film/forklaring.mp4", "al": "https://zinober.si/al/qartazi/film/forklaring.mp4", "am": "https://zinober.si/am/hstak/film/forklaring.mp4", "ao": "https://zinober.si/ao/clarissimo/film/forklaring.mp4", "as": "https://zinober.si/as/frostcopy/film/forklaring.mp4", "aw": "https://zinober.si/aw/klip-en-klaar/film/forklaring.mp4", "az": "https://zinober.si/az/frostcopy/film/forklaring.mp4", "ba": "https://zinober.si/ba/kristalno/film/forklaring.mp4", "bb": "https://zinober.si/bb/frostcopy/film/forklaring.mp4", "bd": "https://zinober.si/bd/frostcopy/film/forklaring.mp4", "bf": "https://zinober.si/bf/frostcopy/film/forklaring.mp4", "bg": "https://zinober.si/bg/frostcopy/film/forklaring.mp4", "bh": "https://zinober.si/bh/bellouri/film/forklaring.mp4", "bi": "https://zinober.si/bi/frostcopy/film/forklaring.mp4", "bj": "https://zinober.si/bj/frostcopy/film/forklaring.mp4", "bm": "https://zinober.si/bm/frostcopy/film/forklaring.mp4", "bn": "https://zinober.si/bn/jelas/film/forklaring.mp4", "bo": "https://zinober.si/bo/diafano/film/forklaring.mp4", "bs": "https://zinober.si/bs/frostcopy/film/forklaring.mp4", "bt": "https://zinober.si/bt/frostcopy/film/forklaring.mp4", "bw": "https://zinober.si/bw/frostcopy/film/forklaring.mp4", "bz": "https://zinober.si/bz/frostcopy/film/forklaring.mp4", "cd": "https://zinober.si/cd/frostcopy/film/forklaring.mp4", "cf": "https://zinober.si/cf/frostcopy/film/forklaring.mp4", "cg": "https://zinober.si/cg/frostcopy/film/forklaring.mp4", "ci": "https://zinober.si/ci/frostcopy/film/forklaring.mp4", "ck": "https://zinober.si/ck/frostcopy/film/forklaring.mp4", "cm": "https://zinober.si/cm/frostcopy/film/forklaring.mp4", "cn": "https://zinober.si/cn/frostcopy/film/forklaring.mp4", "cr": "https://zinober.si/cr/diafano/film/forklaring.mp4", "cu": "https://zinober.si/cu/diafano/film/forklaring.mp4", "cv": "https://zinober.si/cv/clarissimo/film/forklaring.mp4", "cw": "https://zinober.si/cw/klip-en-klaar/film/forklaring.mp4", "cy": "https://zinober.si/cy/frostcopy/film/forklaring.mp4", "cz": "https://zinober.si/cz/frostcopy/film/forklaring.mp4", "dj": "https://zinober.si/dj/bellouri/film/forklaring.mp4", "dm": "https://zinober.si/dm/frostcopy/film/forklaring.mp4", "do": "https://zinober.si/do/diafano/film/forklaring.mp4", "dz": "https://zinober.si/dz/bellouri/film/forklaring.mp4", "ec": "https://zinober.si/ec/diafano/film/forklaring.mp4", "ee": "https://zinober.si/ee/kristallselge/film/forklaring.mp4", "eg": "https://zinober.si/eg/bellouri/film/forklaring.mp4", "er": "https://zinober.si/er/frostcopy/film/forklaring.mp4", "et": "https://zinober.si/et/frostcopy/film/forklaring.mp4", "fj": "https://zinober.si/fj/frostcopy/film/forklaring.mp4", "fm": "https://zinober.si/fm/frostcopy/film/forklaring.mp4", "fo": "https://zinober.si/fo/krystallklart/film/forklaring.mp4", "ga": "https://zinober.si/ga/frostcopy/film/forklaring.mp4", "gd": "https://zinober.si/gd/frostcopy/film/forklaring.mp4", "ge": "https://zinober.si/ge/brolivit/film/forklaring.mp4", "gg": "https://zinober.si/gg/frostcopy/film/forklaring.mp4", "gh": "https://zinober.si/gh/frostcopy/film/forklaring.mp4", "gi": "https://zinober.si/gi/frostcopy/film/forklaring.mp4", "gl": "https://zinober.si/gl/krystallklart/film/forklaring.mp4", "gm": "https://zinober.si/gm/frostcopy/film/forklaring.mp4", "gn": "https://zinober.si/gn/frostcopy/film/forklaring.mp4", "gr": "https://zinober.si/gr/xastero/film/forklaring.mp4", "gt": "https://zinober.si/gt/diafano/film/forklaring.mp4", "gu": "https://zinober.si/gu/frostcopy/film/forklaring.mp4", "gw": "https://zinober.si/gw/clarissimo/film/forklaring.mp4", "gy": "https://zinober.si/gy/frostcopy/film/forklaring.mp4", "hk": "https://zinober.si/hk/mingjing/film/forklaring.mp4", "hn": "https://zinober.si/hn/diafano/film/forklaring.mp4", "hr": "https://zinober.si/hr/frostcopy/film/forklaring.mp4", "ht": "https://zinober.si/ht/frostcopy/film/forklaring.mp4", "hu": "https://zinober.si/hu/tiszta/film/forklaring.mp4", "id": "https://zinober.si/id/frostcopy/film/forklaring.mp4", "il": "https://zinober.si/il/barur-kashemesh/film/forklaring.mp4", "im": "https://zinober.si/im/frostcopy/film/forklaring.mp4", "iq": "https://zinober.si/iq/bellouri/film/forklaring.mp4", "is": "https://zinober.si/is/kristaltaert/film/forklaring.mp4", "je": "https://zinober.si/je/frostcopy/film/forklaring.mp4", "jm": "https://zinober.si/jm/frostcopy/film/forklaring.mp4", "jo": "https://zinober.si/jo/bellouri/film/forklaring.mp4", "jp": "https://zinober.si/jp/frostcopy/film/forklaring.mp4", "ke": "https://zinober.si/ke/frostcopy/film/forklaring.mp4", "kg": "https://zinober.si/kg/frostcopy/film/forklaring.mp4", "kh": "https://zinober.si/kh/frostcopy/film/forklaring.mp4", "ki": "https://zinober.si/ki/frostcopy/film/forklaring.mp4", "km": "https://zinober.si/km/bellouri/film/forklaring.mp4", "kn": "https://zinober.si/kn/frostcopy/film/forklaring.mp4", "kr": "https://zinober.si/kr/malkkeum/film/forklaring.mp4", "kw": "https://zinober.si/kw/bellouri/film/forklaring.mp4", "ky": "https://zinober.si/ky/frostcopy/film/forklaring.mp4", "kz": "https://zinober.si/kz/apanyq/film/forklaring.mp4", "la": "https://zinober.si/la/frostcopy/film/forklaring.mp4", "lb": "https://zinober.si/lb/bellouri/film/forklaring.mp4", "lc": "https://zinober.si/lc/frostcopy/film/forklaring.mp4", "li": "https://zinober.si/li/frostcopy/film/forklaring.mp4", "lk": "https://zinober.si/lk/frostcopy/film/forklaring.mp4", "lr": "https://zinober.si/lr/frostcopy/film/forklaring.mp4", "ls": "https://zinober.si/ls/frostcopy/film/forklaring.mp4", "lt": "https://zinober.si/lt/kristolinis/film/forklaring.mp4", "lu": "https://zinober.si/lu/frostcopy/film/forklaring.mp4", "lv": "https://zinober.si/lv/kristalskaidrs/film/forklaring.mp4", "ly": "https://zinober.si/ly/bellouri/film/forklaring.mp4", "ma": "https://zinober.si/ma/bellouri/film/forklaring.mp4", "mc": "https://zinober.si/mc/frostcopy/film/forklaring.mp4", "md": "https://zinober.si/md/limpede/film/forklaring.mp4", "me": "https://zinober.si/me/kristalno/film/forklaring.mp4", "mg": "https://zinober.si/mg/frostcopy/film/forklaring.mp4", "mh": "https://zinober.si/mh/frostcopy/film/forklaring.mp4", "mk": "https://zinober.si/mk/kristalno/film/forklaring.mp4", "ml": "https://zinober.si/ml/frostcopy/film/forklaring.mp4", "mm": "https://zinober.si/mm/frostcopy/film/forklaring.mp4", "mn": "https://zinober.si/mn/frostcopy/film/forklaring.mp4", "mo": "https://zinober.si/mo/mingjing/film/forklaring.mp4", "mp": "https://zinober.si/mp/frostcopy/film/forklaring.mp4", "mr": "https://zinober.si/mr/bellouri/film/forklaring.mp4", "ms": "https://zinober.si/ms/frostcopy/film/forklaring.mp4", "mt": "https://zinober.si/mt/frostcopy/film/forklaring.mp4", "mu": "https://zinober.si/mu/frostcopy/film/forklaring.mp4", "mv": "https://zinober.si/mv/frostcopy/film/forklaring.mp4", "mw": "https://zinober.si/mw/frostcopy/film/forklaring.mp4", "my": "https://zinober.si/my/jelas/film/forklaring.mp4", "mz": "https://zinober.si/mz/clarissimo/film/forklaring.mp4", "na": "https://zinober.si/na/frostcopy/film/forklaring.mp4", "nc": "https://zinober.si/nc/frostcopy/film/forklaring.mp4", "ne": "https://zinober.si/ne/frostcopy/film/forklaring.mp4", "ni": "https://zinober.si/ni/diafano/film/forklaring.mp4", "np": "https://zinober.si/np/frostcopy/film/forklaring.mp4", "nr": "https://zinober.si/nr/frostcopy/film/forklaring.mp4", "nu": "https://zinober.si/nu/frostcopy/film/forklaring.mp4", "om": "https://zinober.si/om/bellouri/film/forklaring.mp4", "pa": "https://zinober.si/pa/diafano/film/forklaring.mp4", "pe": "https://zinober.si/pe/diafano/film/forklaring.mp4", "pf": "https://zinober.si/pf/frostcopy/film/forklaring.mp4", "pg": "https://zinober.si/pg/frostcopy/film/forklaring.mp4", "pk": "https://zinober.si/pk/frostcopy/film/forklaring.mp4", "pr": "https://zinober.si/pr/frostcopy/film/forklaring.mp4", "ps": "https://zinober.si/ps/bellouri/film/forklaring.mp4", "pw": "https://zinober.si/pw/frostcopy/film/forklaring.mp4", "py": "https://zinober.si/py/diafano/film/forklaring.mp4", "qa": "https://zinober.si/qa/bellouri/film/forklaring.mp4", "ro": "https://zinober.si/ro/limpede/film/forklaring.mp4", "rs": "https://zinober.si/rs/kristalno/film/forklaring.mp4", "rw": "https://zinober.si/rw/frostcopy/film/forklaring.mp4", "sa": "https://zinober.si/sa/bellouri/film/forklaring.mp4", "sb": "https://zinober.si/sb/frostcopy/film/forklaring.mp4", "sc": "https://zinober.si/sc/frostcopy/film/forklaring.mp4", "sd": "https://zinober.si/sd/bellouri/film/forklaring.mp4", "si": "https://zinober.si/si/frostcopy/film/forklaring.mp4", "sk": "https://zinober.si/sk/frostcopy/film/forklaring.mp4", "sl": "https://zinober.si/sl/frostcopy/film/forklaring.mp4", "sm": "https://zinober.si/sm/frostcopy/film/forklaring.mp4", "sn": "https://zinober.si/sn/frostcopy/film/forklaring.mp4", "so": "https://zinober.si/so/frostcopy/film/forklaring.mp4", "sr": "https://zinober.si/sr/klip-en-klaar/film/forklaring.mp4", "ss": "https://zinober.si/ss/frostcopy/film/forklaring.mp4", "st": "https://zinober.si/st/clarissimo/film/forklaring.mp4", "sv": "https://zinober.si/sv/diafano/film/forklaring.mp4", "sx": "https://zinober.si/sx/klip-en-klaar/film/forklaring.mp4", "sy": "https://zinober.si/sy/bellouri/film/forklaring.mp4", "sz": "https://zinober.si/sz/frostcopy/film/forklaring.mp4", "tc": "https://zinober.si/tc/frostcopy/film/forklaring.mp4", "td": "https://zinober.si/td/frostcopy/film/forklaring.mp4", "tg": "https://zinober.si/tg/frostcopy/film/forklaring.mp4", "th": "https://zinober.si/th/frostcopy/film/forklaring.mp4", "tj": "https://zinober.si/tj/frostcopy/film/forklaring.mp4", "tl": "https://zinober.si/tl/clarissimo/film/forklaring.mp4", "tm": "https://zinober.si/tm/frostcopy/film/forklaring.mp4", "tn": "https://zinober.si/tn/bellouri/film/forklaring.mp4", "to": "https://zinober.si/to/frostcopy/film/forklaring.mp4", "tr": "https://zinober.si/tr/lekesiz/film/forklaring.mp4", "tt": "https://zinober.si/tt/frostcopy/film/forklaring.mp4", "tv": "https://zinober.si/tv/frostcopy/film/forklaring.mp4", "tw": "https://zinober.si/tw/mingjing/film/forklaring.mp4", "tz": "https://zinober.si/tz/frostcopy/film/forklaring.mp4", "ua": "https://zinober.si/ua/kryshtalevo/film/forklaring.mp4", "ug": "https://zinober.si/ug/frostcopy/film/forklaring.mp4", "uy": "https://zinober.si/uy/diafano/film/forklaring.mp4", "uz": "https://zinober.si/uz/frostcopy/film/forklaring.mp4", "vc": "https://zinober.si/vc/frostcopy/film/forklaring.mp4", "ve": "https://zinober.si/ve/diafano/film/forklaring.mp4", "vg": "https://zinober.si/vg/frostcopy/film/forklaring.mp4", "vi": "https://zinober.si/vi/frostcopy/film/forklaring.mp4", "vn": "https://zinober.si/vn/frostcopy/film/forklaring.mp4", "vu": "https://zinober.si/vu/frostcopy/film/forklaring.mp4", "ws": "https://zinober.si/ws/frostcopy/film/forklaring.mp4", "xk": "https://zinober.si/xk/qartazi/film/forklaring.mp4", "ye": "https://zinober.si/ye/bellouri/film/forklaring.mp4", "zm": "https://zinober.si/zm/frostcopy/film/forklaring.mp4", "zw": "https://zinober.si/zw/frostcopy/film/forklaring.mp4"};
// Diáfano på spansk (/diafano/es/) deles av Argentina, Chile og Colombia: filmen med landscenen for landet Cloudflare ser (laget av bygg/nett-ut.py).
const DIAFANO_ES = {"CL": {"src": "/diafano/es/film/forklaring-cl.mp4", "poster": "/diafano/es/film/forklaring-cl.jpg", "k": "12.8,22.2,38.6,45.7,57.5,71.4,84.0,105.4,120.0,135.4", "n": "153.1"}, "CO": {"src": "/diafano/es/film/forklaring-co.mp4", "poster": "/diafano/es/film/forklaring-co.jpg", "k": "12.8,22.2,38.6,45.7,57.5,72.0,84.6,106.0,120.6,136.0", "n": "153.7"}};
function diafanoLand(request, svar) {
  const f = DIAFANO_ES[request.cf?.country || ""];
  if (!f) return svar;
  return new HTMLRewriter()
    .on("figure.film .spl", { element: (el) => { el.setAttribute("data-kapitler", f.k); el.setAttribute("data-lengde", f.n); } })
    .on("figure.film video", { element: (el) => el.setAttribute("poster", f.poster) })
    .on("figure.film source", { element: (el) => el.setAttribute("src", f.src) })
    .transform(svar);
}
// Språkkoder som peker på en utgave når landet mangler (de nye markedene velges bare ut fra landet).
const FV_SPRAK = new Set(["de", "fr", "es", "it", "nl", "pl", "pt", "fi"]);
function forklaringSprak(request, svar, url) {
  let s = FV_LAND[request.cf?.country || ""];
  if (!s) for (const del of (request.headers.get("Accept-Language") || "").toLowerCase().split(",")) {
    const t = del.trim().split(";")[0];
    if (/^(nb|nn|no)\b/.test(t)) { s = "no"; break; }
    const lok = {"pt-br": "br", "es-ar": "ar", "es-cl": "cl", "es-co": "co", "es-mx": "mx", "en-in": "in", "hi": "in", "hi-in": "in", "en-ca": "ca", "fr-ca": "cafr",
                 "en-au": "au", "en-nz": "nz", "en-za": "za", "en-ng": "ng", "en-sg": "sg", "en-ph": "ph", "fil": "ph"}[t];
    if (lok) { s = lok; break; }
    if (t === "en-ie") { s = "ie"; break; }
    if (t === "en-gb") { s = "gb"; break; }
    if (t.startsWith("en")) { s = "us"; break; }
    if (t === "sv-fi" || t === "sv-ax") { s = "fisv"; break; }
    if (t.startsWith("sv")) { s = "se"; break; }
    if (t.startsWith("da")) { s = "dk"; break; }
    if (t === "de-at") { s = "at"; break; }
    if (t === "de-ch" || t === "fr-ch" || t === "it-ch") { s = "ch" + t.slice(0, 2); break; }
    if (t === "nl-be" || t === "fr-be" || t === "de-be") { s = "be" + t.slice(0, 2); break; }
    if (FV_SPRAK.has(t.slice(0, 2))) { s = t.slice(0, 2); break; }
  }
  s ||= url.pathname.startsWith("/en/") ? "us" : "no";
  const FV_G = {"be": {"fr": "befr", "de": "bede", "_": "benl"}, "ch": {"fr": "chfr", "it": "chit", "_": "chde"}, "fi": {"sv": "fisv", "_": "fi"}, "ca": {"fr": "cafr", "_": "ca"}};   // flagg med flere språk
  if (FV_G[s]) { const t = (request.headers.get("Accept-Language") || "").toLowerCase().slice(0, 2); s = FV_G[s][t] || FV_G[s]._; }
  const m = FV_MAPPE[s];
  return new HTMLRewriter()
    .on("section.fv", { element: (el) => el.setAttribute("data-sprak", s) })
    .on("section.fv .spl", { element: (el) => el.setAttribute("data-merke", FV_MERKE[s]) })
    .on("section.fv source", { element: (el) => el.setAttribute("src", m) })
    .transform(svar);
}

// Sikkerhetshodene på alt under /klart/. Siden laster bare egne filer, uten inline-skript og inline-stil: legg nye skript og
// stiler i egne filer. API-et brukes med fetch fra samme adresse, og appen er ikke en nettleser, så hodene stopper ikke den.
const KLART_HODER = {
  "Strict-Transport-Security": "max-age=31536000",
  "Content-Security-Policy": [
    "default-src 'none'", "script-src 'self'", "style-src 'self'", "font-src 'self'", "img-src 'self' data:", "media-src 'self'",
    "connect-src 'self'", "form-action 'self'", "base-uri 'none'", "frame-ancestors 'none'", "require-trusted-types-for 'script'",
  ].join("; "),
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "same-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()",
  "Cross-Origin-Opener-Policy": "same-origin",
  "Cross-Origin-Embedder-Policy": "require-corp",
  "Cross-Origin-Resource-Policy": "same-origin",
};
function medHoder(svar) {
  const hoder = new Headers(svar.headers);
  for (const [navn, verdi] of Object.entries(KLART_HODER)) hoder.set(navn, verdi);
  return new Response(svar.body, { status: svar.status, statusText: svar.statusText, headers: hoder });
}

// Statiske filer svarer ikke på Range, men Safari spiller ikke video uten (og spoling trenger det overalt).
// Videoene og lyden her er noen få MB, så hele fila leses og biten som ble bedt om sendes som 206.
async function medRange(request, svar) {
  if (svar.status !== 200) return svar;
  const hoder = new Headers(svar.headers);
  hoder.set("Accept-Ranges", "bytes");
  const m = (request.headers.get("Range") || "").match(/^bytes=(\d*)-(\d*)$/);
  if (!m || (!m[1] && !m[2])) return new Response(svar.body, { status: 200, headers: hoder });
  const data = await svar.arrayBuffer();
  const str = data.byteLength;
  let fra = m[1] ? Number(m[1]) : Math.max(0, str - Number(m[2]));
  const til = m[1] && m[2] ? Math.min(Number(m[2]), str - 1) : str - 1;
  if (fra >= str || fra > til) {
    hoder.set("Content-Range", `bytes */${str}`);
    hoder.delete("Content-Length");
    return new Response(null, { status: 416, headers: hoder });
  }
  hoder.set("Content-Range", `bytes ${fra}-${til}/${str}`);
  hoder.set("Content-Length", String(til - fra + 1));
  return new Response(data.slice(fra, til + 1), { status: 206, headers: hoder });
}

// En gammel versjon av forsiden. Den kobler seg ikke til chatten (ingen WebSocket, så ingen besøksvarsel), er skjult for
// søkemotorer, og får en stripe øverst med når den er fra (ikke i ?ramme, som er forhåndsvisningen i avspillingen).
async function versjonSide(env, url, sha) {
  const obj = await env.FILES.get(`versjoner/${sha}.html`);
  if (!obj) return new Response("Fant ikke den versjonen", { status: 404 });
  const meta = obj.customMetadata || {};
  const ramme = url.searchParams.has("ramme");
  const tid = meta.ts ? new Intl.DateTimeFormat("nb-NO", { timeZone: "Europe/Oslo", day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(Number(meta.ts)) : "";
  const esc = (t) => String(t).replace(/[<>&"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;" })[c]);
  const hode = `<meta name="robots" content="noindex, nofollow"><script>window.__versjon=1;window.WebSocket=function(){return{readyState:3,send(){},close(){},addEventListener(){}}};</script>`;
  // I rammen (avspillingen på forsiden) vises verken samtykkebanneret eller chatten fra den gamle siden, og siden lever på
  // avspillerens tid: klokka (Date) går fra ?t= og fra meldingene forsiden sender, og /chat/spor, /chat/hr og
  // /chat/status hentes slik de var på det tidspunktet (?t= på forespørselen).
  const skjul = ramme ? `<style>.ck,#chat,.ch-b,.kart-venter{display:none!important}.natt-lag{transition:none!important}html.uten-paneler .paneler{opacity:0!important;pointer-events:none!important}#kart{opacity:1!important;transform:none!important;transition:none!important}</style>` : "";
  const tidsreise = ramme ? `<script>(()=>{const RD=Date;let skew=0;const t0=+new URLSearchParams(location.search).get('t');if(t0)skew=t0-RD.now();class D extends RD{constructor(...a){if(a.length)super(...a);else super(RD.now()+skew)}static now(){return RD.now()+skew}}window.Date=D;let aktiv=true;const poll=[];const SI=window.setInterval;window.setInterval=(f,ms,...a)=>{if(typeof f!=='function')return SI(f,ms,...a);if(ms>=2e3&&ms<=9e5)poll.push(()=>f(...a));return SI(()=>{if(aktiv)f(...a)},ms>=2e3&&ms<=15e3?1e3:ms)};const hent=()=>{for(const g of poll)try{g()}catch(e){}};const f0=window.fetch.bind(window);window.fetch=(u,o)=>{try{const x=new URL(u instanceof Request?u.url:u,location.href);if(skew&&x.origin===location.origin&&/^\\/chat\\/(spor|hr|status|oyet)$/.test(x.pathname)){x.searchParams.set('t',String(Math.round(RD.now()+skew)));u=x.toString()}}catch(e){}return f0(u,o)};addEventListener('message',e=>{const d=e.data;if(e.origin!==location.origin||!d)return;let hopp=false;if(typeof d.avspT==='number'){const ny=d.avspT-RD.now();hopp=Math.abs(ny-skew)>5e3;skew=ny}if('paneler' in d)document.documentElement.classList.toggle('uten-paneler',!d.paneler);if('aktiv' in d){if(d.aktiv&&!aktiv)hopp=true;aktiv=!!d.aktiv}if(hopp&&aktiv)hent()})})();</script>` : "";
  const stripe = ramme ? "" : `<div style="position:fixed;top:10px;left:50%;transform:translateX(-50%);z-index:2147483647;max-width:calc(100vw - 24px);display:flex;gap:12px;align-items:center;padding:9px 14px;border-radius:999px;background:#00205B;color:#fff;font:600 13px/1.2 -apple-system,system-ui,sans-serif;box-shadow:0 10px 30px rgba(0,20,60,.35)"><span>Slik så siden ut ${esc(tid)}</span><span style="opacity:.6;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:40vw">${esc(meta.melding || "")}</span><a href="/" style="color:#fff;opacity:.85">Til i dag</a></div>`;
  const svar = new Response(obj.body, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=86400" } });
  // Bilder, stilark og skript på siden hentes slik de var i denne versjonen (/versjon-fil/<sha>/<sti>), så filer som
  // senere er flyttet eller slettet fortsatt vises.
  const lokal = (v) => v && !/^(?:[a-z]+:|\/\/|#|data:)/i.test(v) && !/^\/(?:chat|versjon|podcast\/lyd)\//.test(v);
  const tilVer = (v) => `/versjon-fil/${sha}/` + v.replace(/^\//, "").replace(/^\.\//, "");
  const omskriv = (attr) => ({ element: (el) => { const v = el.getAttribute(attr); if (lokal(v)) el.setAttribute(attr, tilVer(v)); } });
  const srcset = { element: (el) => { const v = el.getAttribute("srcset"); if (v) el.setAttribute("srcset", v.split(",").map((d) => { const [u, ...r] = d.trim().split(/\s+/); return [lokal(u) ? tilVer(u) : u, ...r].join(" "); }).join(", ")); } };
  return new HTMLRewriter()
    .on("img[src], video[src], audio[src], source[src], script[src], iframe[src]", omskriv("src"))
    .on("video[poster]", omskriv("poster"))
    .on("img[srcset], source[srcset]", srcset)
    .on('link[rel~="stylesheet"][href], link[rel~="icon"][href], link[rel="preload"][href]', omskriv("href"))
    .on("head", { element: (el) => { el.prepend(hode + tidsreise, { html: true }); if (skjul) el.append(skjul, { html: true }); } })
    .on("body", { element: (el) => el.prepend(stripe, { html: true }) })
    .transform(svar);
}

// En fil slik den var i en versjon av siden: fra R2 om den er hentet før, ellers fra GitHub (det offentlige repoet) ved
// den committen, og så lagret. Finnes den ikke der (filer utenfor repoet), brukes dagens fil.
async function versjonFil(env, sha, sti) {
  if (sti.includes("..")) return new Response("Ugyldig", { status: 400 });
  if (/^(podcast|blogg)(\/|$)/.test(sti)) return new Response("Not found", { status: 404 });   // avpublisert, se fetch over
  if (SKJULT_PRIS.test("/" + sti)) return new Response("Not found", { status: 404 });   // skjulte priser, se fetch
  const ext =(sti.split(".").pop() || "").toLowerCase();
  const typer = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif", svg: "image/svg+xml", avif: "image/avif", ico: "image/x-icon", css: "text/css", js: "text/javascript", mjs: "text/javascript", mp4: "video/mp4", webm: "video/webm", mp3: "audio/mpeg", m4a: "audio/mp4", woff2: "font/woff2", woff: "font/woff", json: "application/json" };
  const type = typer[ext] || "application/octet-stream", nøkkel = `versjoner/filer/${sha}/${sti}`;
  const hoder = { "content-type": type, "cache-control": "public, max-age=31536000, immutable" };
  const lagret = await env.FILES.get(nøkkel);
  if (lagret) return new Response(lagret.body, { headers: hoder });
  const r = await fetch(`https://raw.githubusercontent.com/TidemannEsbjug/esbjugconsult/${sha}/${sti.split("?")[0]}`);
  if (r.ok) {
    const data = await r.arrayBuffer();
    await env.FILES.put(nøkkel, data, { httpMetadata: { contentType: type } });
    return new Response(data, { headers: hoder });
  }
  return env.ASSETS.fetch(new Request(new URL("/" + sti, "https://esbjugconsult.com")));
}

// Hodene for Klart i nettleseren. connect-src 'self': siden kan bare hente fra dette domenet (modellene), og
// ingenting kan sendes noe annet sted. COOP/COEP gir crossOriginIsolated, så modellen kan kjøre i flere tråder.
// 'wasm-unsafe-eval': onnxruntime-web og tesseract.js er WebAssembly. Stiler inline: dokumentvisningen (docx-preview)
// og React setter style-attributter.
const KLART_WEB_HODER = {
  "Strict-Transport-Security": "max-age=31536000",
  "Content-Security-Policy": [
    "default-src 'none'", "script-src 'self' 'wasm-unsafe-eval'", "worker-src 'self' blob:", "style-src 'self' 'unsafe-inline'",
    "font-src 'self' data:", "img-src 'self' data: blob:", "media-src 'self' blob:", "connect-src 'self' blob: data:",
    "form-action 'none'", "base-uri 'none'", "frame-ancestors 'none'", "manifest-src 'self'",
  ].join("; "),
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "no-referrer",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()",
  "Cross-Origin-Opener-Policy": "same-origin",
  "Cross-Origin-Embedder-Policy": "require-corp",
  "Cross-Origin-Resource-Policy": "same-origin",
};
const KLART_WEB_TYPER = { onnx: "application/octet-stream", wasm: "application/wasm", json: "application/json", mjs: "text/javascript", js: "text/javascript", gz: "application/gzip", traineddata: "application/octet-stream", bin: "application/octet-stream" };

async function klartWeb(request, env, ctx, url) {
  if (url.pathname === "/klart-web") { url.pathname = "/klart-web/"; return Response.redirect(url.toString(), 301); }
  const medWebHoder = (svar, cache) => {
    const h = new Headers(svar.headers);
    for (const [n, v] of Object.entries(KLART_WEB_HODER)) h.set(n, v);
    if (cache) h.set("Cache-Control", cache);
    return new Response(svar.body, { status: svar.status, statusText: svar.statusText, headers: h });
  };
  const modell = url.pathname.match(/^\/klart-web\/modell\/([A-Za-z0-9._-]+(?:\/[A-Za-z0-9._-]+)*)$/);
  if (modell) {
    if (request.method !== "GET" && request.method !== "HEAD") return new Response(null, { status: 405 });
    const obj = await env.KLART_FILER.get("klart-web/modell/" + modell[1], { range: request.headers, onlyIf: request.headers });
    if (!obj) return medWebHoder(new Response("Not found", { status: 404 }), "no-store");
    const h = new Headers();
    obj.writeHttpMetadata(h);
    h.set("etag", obj.httpEtag);
    h.set("Accept-Ranges", "bytes");
    const ext = modell[1].split(".").pop().toLowerCase();
    h.set("Content-Type", KLART_WEB_TYPER[ext] || "application/octet-stream");
    if (!("body" in obj) || !obj.body) return medWebHoder(new Response(null, { status: 304, headers: h }), "public, max-age=31536000, immutable");
    let status = 200;
    if (obj.range && request.headers.get("Range")) {
      const r = obj.range; const fra = r.offset ?? 0; const len = r.length ?? (obj.size - fra);
      h.set("Content-Range", `bytes ${fra}-${fra + len - 1}/${obj.size}`); h.set("Content-Length", String(len)); status = 206;
    } else h.set("Content-Length", String(obj.size));
    return medWebHoder(new Response(request.method === "HEAD" ? null : obj.body, { status, headers: h }), "public, max-age=31536000, immutable");
  }
  let svar = await env.ASSETS.fetch(request);
  // Én side: alt som ikke er en fil, får programmet.
  if (svar.status === 404 && !/\.[a-z0-9]+$/i.test(url.pathname)) {
    const inn = new URL(url); inn.pathname = "/klart-web/"; svar = await env.ASSETS.fetch(new Request(inn, request));
  }
  const side = /\/$|\.html$/.test(url.pathname);
  if (side && svar.status === 200) try { const visit = pageVisit(request, env, url); if (visit) ctx.waitUntil(visit); } catch {}
  return medWebHoder(svar, side ? "no-cache" : /\/assets\//.test(url.pathname) ? "public, max-age=31536000, immutable" : null);
}
