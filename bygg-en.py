#!/usr/bin/env python3
"""Lager den engelske siden (en/index.html) fra den norske (index.html).

Hver norsk tekst byttes mot sin engelske oversettelse. Finnes ikke en norsk tekst lenger (fordi den er
endret på den norske siden), stopper skriptet og sier hvilken, så oversettelsen kan oppdateres.
Kjør etter endringer i index.html:  python3 bygg-en.py  (og publiser med npx wrangler deploy).
Med en mappe som argument (python3 bygg-en.py <mappe>) lages <mappe>/en/index.html fra <mappe>/index.html.
"""
import pathlib, re, sys

HER = pathlib.Path(__file__).parent
MAPPE = sys.argv[1].strip("/") if len(sys.argv) > 1 else ""
ROT = HER / MAPPE
PRE = f"/{MAPPE}/" if MAPPE else "/"
no = (ROT / "index.html").read_text(encoding="utf-8")

# (norsk, engelsk). Rekkefølgen betyr noe der en tekst er en del av en annen: lange først.
T = [
    # --- hode ---
    ('<html lang="nb">', '<html lang="en">'),
    ('<title>Esbjug Consult</title>', '<title>Esbjug Consult</title>'),
    ('content="Tidemann Esbjug – KI Sherpa. Han tar de tunge løftene med å sette opp systemene riktig, så bedriften kan ta del i KI."',
     'content="Tidemann Esbjug is the AI Sherpa: he does the heavy lifting of setting up the systems right, so the business can take part in AI."'),

    # --- AI-sherpa-heroen ---
    ('aria-label="KI Sherpa"', 'aria-label="The AI Sherpa"'),
    ('alt="Tegning av et taulag på vei opp en snødekt fjellrygg i Norge, med en rød hytte nede i dalen"',
     'alt="Illustration of a roped team climbing a snowy mountain ridge in Norway, with a red cabin in the valley below"'),
    ('<a class="sh-merke" href="/">', '<a class="sh-merke" href="/en/">'),
    ('<a class="sh-kontakt" href="mailto:tidemann@esbjugconsult.com">Kontakt</a>', '<a class="sh-kontakt" href="mailto:tidemann@esbjugconsult.com">Contact</a>'),
    ('<p class="sh-ey">Tidemann Esbjug – KI Sherpa</p>', '<p class="sh-ey">Tidemann Esbjug – AI Sherpa</p>'),
    ('Jeg bruker tiden min på å bygge programvare som er nyttig for så mange mennesker som mulig.',
     'I spend my time building software that is useful to as many people as possible.'),

    # --- toppen ---
    ('Kunde-login &rarr;', 'Customer login &rarr;'),
    ('aria-label="Hovedbudskapet jeg prøver å rope fra taket på bygninger i disse dager er at kode og design har gått gjennom en revolusjon som ikke må oversees."',
     'aria-label="The main message I keep shouting from the rooftops these days is that code and design have gone through a revolution that must not be overlooked."'),
    ('Hovedbudskapet jeg prøver å rope fra taket på bygninger i disse dager er at <span class="kd"><i>kode</i></span> og <span class="ds" data-t="design">design</span> har gått gjennom en revolusjon som ikke må oversees.',
     'The main message I keep shouting from the rooftops these days is that <span class="kd"><i>code</i></span> and <span class="ds" data-t="design">design</span> have gone through a revolution that must not be overlooked.'),
    ('Å kjøpe nettsider, apper eller digital markedsføring i dag for samme pris som før er absurd. Det er også masse muligheter som tidligere var for dyre til å begi seg ut på.',
     'Buying websites, apps or digital marketing today at the same price as before is absurd. There are also lots of opportunities that used to be too expensive to take on.'),
    ('Snakk med meg om alt dette.', 'Talk to me about all of this.'),

    # --- prosjektene ---
    ('<h2>Jobber med nå</h2>', '<h2>Working on now</h2>'),
    ('&gt; Konsultasjon', '&gt; Consulting'),
    ('&gt; Egne prosjekter', '&gt; Own projects'),
    ('<h3>Kunde i laksenæringen</h3>', '<h3>Client in the salmon industry</h3>'),
    ('<dd>Nettside og Markedsføring</dd>', '<dd>Website and Marketing</dd>'),
    ('<section class="bank gl" hidden aria-label="Banken">', '<section class="bank gl" hidden aria-label="Bank">'),
    ('aria-label="Spoling"', 'aria-label="Seek"'),
    ('aria-label="Tilbake til episodene"><svg', 'aria-label="Back to the episodes"><svg'),
    ('<button type="button" class="pod-stor" aria-label="Spill av">', '<button type="button" class="pod-stor" aria-label="Play">'),
    ('<section class="pod gl" hidden aria-label="Podkast">\n    <span class="mono s-t">Podkast</span>', '<section class="pod gl" hidden aria-label="Podcast">\n    <span class="mono s-t">Podcast</span>'),
    ('<dt>Hva</dt>', '<dt>What</dt>'),
    ('<dt>Pågått</dt>', '<dt>Running</dt>'),
    ('<dt>Størrelse</dt>', '<dt>Size</dt>'),
    ('<dt>Jeg gjør</dt>', '<dt>I do</dt>'),
    ('>Siden mai 2026<', '>Since May 2026<'),
    ('>Siden september 2026<', '>Since September 2026<'),
    ('>Siden april 2026<', '>Since April 2026<'),
    ('aria-label="Skjult"', 'aria-label="Hidden"'),
    ('Enkel konsultasjon i liten skala', 'Simple consulting on a small scale'),
    ('Markedsføring og Webutvikling', 'Marketing and Web Development'),
    ('alt="Laks som hopper, tegnet i gult og svart"', 'alt="A leaping salmon, drawn in yellow and black"'),
    ('Sammen har vi allerede gjort spennende fremskritt, i stor grad ved hjelp av analyse fra Claude Code.',
     'Together we have already made exciting progress, largely thanks to analysis from Claude Code.'),
    ('Ved å laste inn Google Ads-tall fra deres eksisterende byrå, fant vi store besparelser som følge av ineffektivitet i targeting og for høye administrasjonsgebyr. Det var en case hvor ledelsen hadde gitt fullstendig tillit til byrået, og jeg tror ikke jeg vil finne denne type besparelser like enkelt i de fleste bedrifter.',
     'By loading in Google Ads numbers from their existing agency, we found large savings caused by inefficient targeting and administration fees that were too high. It was a case where management had placed complete trust in the agency, and I don\'t think I\'ll find savings like these as easily in most companies.'),
    ('Vi flyttet Google Ads in-house og kuttet kostnaden betraktelig, uten kvalitetstap. Mitt vederlag utgjorde 25% av den årlige besparelsen som følge av høy effektivitet fra KI-bruk. Vinn-vinn!',
     'We moved Google Ads in-house and cut the cost considerably, with no loss of quality. My fee came to 25% of the annual savings, thanks to the high efficiency of using AI. Win-win!'),

    ('Alarm-app for familier, iPhone og Android', 'Alarm app for families, iPhone and Android'),
    ('55 000 linjer Swift, 10 språk', '55,000 lines of Swift, 10 languages'),
    ('Idé, design, kode, reklamefilm, <a href="https://athenaalarm.app/">nettside&nbsp;↗</a>',
     'Idea, design, code, promo film, <a href="https://athenaalarm.app/">website&nbsp;↗</a>'),
    ('aria-label="Reklamefilm for Athena"', 'aria-label="Promo film for Athena"'),
    ('Målet mitt med Athena er <b>å redde et liv</b>.', 'My goal with Athena is <b>to save a life</b>.'),
    ('<i>Det er det hele.</i>', '<i>That\'s all there is to it.</i>'),
    ('Ideen kom fra broren til min brors kone, som fortalte meg umiddelbart hvilken app jeg burde bygge etter jeg sa at jeg bygget apper.',
     'The idea came from my brother\'s wife\'s brother, who told me straight away which app I should build after I said I build apps.'),
    ('Han hadde blitt ringt av en gammel dame som hadde falt og ligget på baderomsgulvet i flere dager, etternavnet hans starter med A, og han var øverst.',
     'He had been called by an old lady who had fallen and lain on the bathroom floor for several days. His surname starts with A, so he was at the top of her list.'),
    ('Han sa «du bør bygge en alarm som gjør at det å sjekke inn blir en naturlig del av hverdagen» - og jeg var enig.',
     'He said "you should build an alarm that makes checking in a natural part of everyday life" - and I agreed.'),
    ('Selv om ikke alle eldre bruker en alarm, er det mange nok som gjør det til at det kan hjelpe. Det finnes versjoner av appen fra før, men det kan forbedres på mange måter.',
     'Not all older people use an alarm, but enough of them do for it to help. Versions of this kind of app already exist, but they can be improved in many ways.'),
    ('Han eier noe uvisst halve, en idé er en idé, men jeg har priset det kun til server-kostnad, så vi kommer til å tjene om lag 1 krone og 80 øre hver i måneden per familie som bruker dette. Jeg ville gjerne gjort appen gratis, men jeg vil ha mulighet til å nå så mange som mulig uten å måtte subsidiere server-kostnad.',
     'He owns an undetermined half - an idea is an idea - but I have priced it at server cost only, so we will each earn about 1.80 NOK a month per family using it. I would have liked to make the app free, but I want to be able to reach as many people as possible without having to subsidise server costs.'),
    ('Jeg har lange visjoner for å gjøre den større og gi den mange føtter for branding, men versjon 1 med uttrykket over er snart klar.',
     'I have long-term visions for making it bigger and giving it many legs for branding, but version 1, with the look above, is almost ready.'),

    ('Stemme-app for piano, iPhone, iPad, Mac og Android', 'Piano tuning app, iPhone, iPad, Mac and Android'),
    ('46 000 linjer Swift', '46,000 lines of Swift'),
    ('Idé, design, kode, <a href="https://tidemannesbjug.github.io/piano/">nettside&nbsp;↗</a>',
     'Idea, design, code, <a href="https://tidemannesbjug.github.io/piano/">website&nbsp;↗</a>'),
    ('alt="Forsiden til Resonance Piano Tuner: «Tune your own piano.»"', 'alt="The front page of Resonance Piano Tuner: \'Tune your own piano.\'"'),
    ('Jeg fikk for meg at jeg skulle stemme flygelet til moren min, hvor jeg var nysgjerrig rundt hvordan det fungerte.',
     'I got it into my head that I would tune my mother\'s grand piano, and I was curious about how it worked.'),
    ('Jeg spurte Claude om det tekniske rundt det, hvor intuisjonen min var at «hvis et menneske kan høre det, bør jo en mikrofon kunne høre det samme».',
     'I asked Claude about the technical side of it. My intuition was that "if a human can hear it, a microphone should be able to hear the same".'),
    ('Jeg ville teste Fable 5.1 som nettopp hadde kommet ut, og ga den en tung oppgave å lage denne appen, som ble veldig bra.',
     'I wanted to test Fable 5.1, which had just come out, and gave it the heavy task of building this app. It turned out very well.'),
    ('Grok build 4.7 kom ut like etter, som scoret best av alle i musikk-teori, og den fant noen justeringer.',
     'Grok build 4.7 came out right after, scoring best of all in music theory, and it found a few adjustments.'),

    ('<h3>Stor app – hemmelig</h3>', '<h3>Big app – secret</h3>'),
    ('<br>iPhone og Android</dd>', '<br>iPhone and Android</dd>'),
    ('204 000 linjer kode', '204,000 lines of code'),
    ('<dd>Alt</dd>', '<dd>Everything</dd>'),
    ('alt="To mobiltelefoner side om side, i gult og svart"', 'alt="Two phones side by side, in yellow and black"'),
    ('<b>180 000</b><span>linjer Swift i selve appen</span>', '<b>180,000</b><span>lines of Swift in the app itself</span>'),
    ('<b>24 000</b><span>linjer serverkode</span>', '<b>24,000</b><span>lines of server code</span>'),
    ('<span>skyfunksjoner: kode som kjører på servere, ikke på telefonen</span>', '<span>cloud functions: code that runs on servers, not on the phone</span>'),
    ('<span>går av seg selv på timeplan eller når data endres</span>', '<span>run on their own on a schedule or when data changes</span>'),
    ('<span>mediefiler i appen: 124 bilder og 54 videoer</span>', '<span>media files in the app: 124 images and 54 videos</span>'),
    ('<span>språk, 2 800 tekster hver</span>', '<span>languages, 2,800 strings each</span>'),
    ('Dette er hovedprosjektet mitt, og jeg har lagt inn mer arbeid enn jeg har gjort tidligere.',
     'This is my main project, and I have put more work into it than into anything before.'),
    ('Jeg har en «produkt først»-filosofi hvor jeg stiller meg selv et spørsmål langs veien',
     'I have a "product first" philosophy where I keep asking myself one question along the way'),
    ('«Hvis vi kunne fryse tiden, i en million år, hvordan ville vi bygget dette med nåværende teknologi?»',
     '"If we could freeze time for a million years, how would we build this with today\'s technology?"'),
    ('Eksempler er at jeg har egne versjoner basert på hardware, hvor apper ofte sier «det blir for mye arbeid å ta med de gamle telefonene», men jeg tror denne appen vil gjøre godt, og jeg vil nå så mange som mulig, så jeg har bygget om nøkkelfunksjoner for å fungere på tvers av hardware, fra iPhone 8 til 18 Pro Max, hvor jeg ikke degraderer brukeropplevelsen for de med moderne telefoner - som gjør dette til mye arbeid på tvers av iPhone og Android.',
     'For example, I have separate versions based on hardware. Apps often say "it\'s too much work to support the old phones", but I believe this app will do good and I want to reach as many people as possible, so I have rebuilt key features to work across hardware, from iPhone 8 to 18 Pro Max, without degrading the experience for people with modern phones - which makes this a lot of work across iPhone and Android.'),
    ('Jeg ser ikke etter investorer, men jeg er ute etter konsulent-arbeid for å gi meg runway, og er blitt veldig kyndig i iPhone, variasjon i modeller og så og si alle funksjoner tenkelig.',
     'I\'m not looking for investors, but I am looking for consulting work to give me runway, and I have become very skilled with iPhone, the differences between models and just about every feature imaginable.'),
    ('Målet er å bygge den beste appen i verdenshistorien til det jeg gjør, og jeg tror jeg gjør det.',
     'The goal is to build the best app in the history of the world for what it does, and I believe I\'m doing it.'),
    ('Dette er ikke en "Uber" eller "Instagram" stor app, ikke noe revolusjonerende., men den er stor å jobbe med.',
     'This isn\'t an "Uber" or "Instagram" kind of big app, nothing revolutionary, but it is big to work on.'),

    ('<h2>Nylig utførte prosjekter</h2>', '<h2>Recently completed projects</h2>'),
    ('<h3>Operasjonell IT-sikkerhet for hacket familie</h3>', '<h3>Operational IT security for a hacked family</h3>'),
    ('alt="Hengelås i gult og svart"', 'alt="A padlock in yellow and black"'),
    ('En bekjent kom til meg med en case hvor en venn av ham hadde fått noen av kontoene sine hacket, uhyggelige beskjeder, og var veldig bekymret for overvåkning og videre hacking.',
     'An acquaintance came to me with a case where a friend of his had had some of his accounts hacked, had received unsettling messages, and was very worried about surveillance and further hacking.'),
    ('Jeg sjekket mange systemer og nettverk etter trusler, med stor hjelp av et system jeg bygget med Claude Code, med verktøy som LuLu og KnockKnock for å lage rapporter kjørt gjennom Claude Code, i tillegg til et eget verktøy jeg bygget ved navn ACHILLES.',
     'I checked many systems and networks for threats, with a lot of help from a system I built with Claude Code, using tools like LuLu and KnockKnock to produce reports run through Claude Code, plus a tool of my own called ACHILLES.'),
    ('Når sikkerheten først faller føles alt som en trussel, og del av jobben var å lytte, utdanne kunden rundt angrepsmuligheter, og å bygge ut nye systemer helt fra bunn.',
     'Once security falls, everything feels like a threat, and part of the job was to listen, teach the client about possible attacks, and build new systems from the ground up.'),
    ('Vi satt opp nye enheter sammen og opprettet nye kontoer med sikre metoder.',
     'We set up new devices together and created new accounts using secure methods.'),
    ('Proton, Starlink, Sikringsmodus, dedikerte Revolut-kort, flere telefon-nummer, flere e-post-addresser, fysisk passordhåndtering.',
     'Proton, Starlink, Lockdown Mode, dedicated Revolut cards, several phone numbers, several email addresses, physical password management.'),
    ('Vi gikk gjennom operasjonell sikkerhet i innstillinger og tilganger på iPhone.',
     'We went through operational security in the settings and permissions on iPhone.'),
    ('Det var en gradvis prossess, hvor vi steg etter steg opprettet brukere for å returnere til en vanlig og sikker hverdag.',
     'It was a gradual process, where step by step we created accounts to return to a normal and safe everyday life.'),
    ('Det var viktig at kunden kunne fortsette å bruke systemene kunden var vandt med, og vi gjorde derfor ikke oppsett av f.eks Tails og Monero.',
     'It was important that the client could keep using the systems they were used to, so we did not set up things like Tails and Monero.'),
    ('Jeg har likevel gjort klar en Tails-usb til kunden, litt for å symbolsk ha gjort det jeg evner.',
     'I still prepared a Tails USB stick for the client, partly as a symbolic gesture of doing everything I could.'),
    ('På grunn av oppdragets natur holder jeg kundens identitet skjult.',
     'Because of the nature of the assignment, I keep the client\'s identity hidden.'),
    ('<b>Interessert i denne type arbeid?</b>', '<b>Interested in this kind of work?</b>'),
    ('Jeg liker godt caser som dette, fordi det tillater meg å roe menneskers hverdag, som er meningsfullt.',
     'I really like cases like this, because they let me bring calm to people\'s everyday lives, which is meaningful.'),
    ('Det gjør meg også til en delvis aktivist når det gjelder rett til digitalt privatliv.',
     'It also makes me something of an activist when it comes to the right to digital privacy.'),
    ('En tanke om dette, morgen 1. oktober.', 'A thought on this, morning of 1 October.'),
    ('Denne artikkelen er fra 29. september.', 'This article is from 29 September.'),
    ('…og viser hvordan vi nærmer oss et punkt hvor cyber-angrep med KI kan bli langt vanligere.',
     '…and shows how we are approaching a point where cyber attacks using AI could become far more common.'),
    ('Dette gjør det å være forberedt når det kommer til cyber-angrep noe å tenke på.',
     'That makes being prepared for cyber attacks something worth thinking about.'),

    # --- bunnen ---
    ('>Informasjonskapsler</a>', '>Cookies</a>'),

    # --- samtykkebanneret ---
    ('aria-label="Informasjonskapsler"', 'aria-label="Cookies"'),
    ('aria-label="Lukk uten å godta"', 'aria-label="Close without accepting"'),
    ('<b>Informasjonskapsler</b>Jeg bruker informasjonskapsler til chatten og til å se hvordan siden brukes, så den kan bli bedre.',
     '<b>Cookies</b>I use cookies for the chat and to see how the site is used, so it can get better.'),
    ('aria-expanded="false">Les mer</button>', 'aria-expanded="false">Read more</button>'),
    ('Chatten bruker én informasjonskapsel for å kjenne deg igjen mellom besøk, og viser meg omtrentlig hvor du er (by, ut fra IP-adressen) og hvor på siden du er mens du er her. Besøket tas opp (rulling og klikk, aldri det du skriver), så jeg kan gjøre siden bedre. Opptak slettes etter 30 dager. Når du er på siden, ser jeg at noen er her, omtrent hvor (by) og hvilken enhet. Ingen reklame, og ingen sporing utenfor denne siden.',
     'The chat uses one cookie to recognise you between visits, and shows me roughly where you are (city, based on your IP address) and where on the page you are while you\'re here. The visit is recorded (scrolling and clicks, never what you type) so I can make the site better. Recordings are deleted after 30 days. When you\'re on the site, I can see that someone is here, roughly where (city) and on what device. No ads, and no tracking outside this site.'),
    ('class="ck-ja">Godta</button>', 'class="ck-ja">Accept</button>'),
    ('class="ck-nei">Bare nødvendige</button>', 'class="ck-nei">Only necessary</button>'),

    # --- chatten (markup) ---
    ('aria-label="Puls i dag"', 'aria-label="Heart rate today"'),
    ('Strømmes live fra Apple Watch', 'Streaming live from Apple Watch'),
    ('Graf over pulsen. Piltastene går gjennom punktene, + og − zoomer, 0 viser alt.', 'Graph of the heart rate. Arrow keys step through the points, + and − zoom, 0 shows everything.'),
    ('Ikke live akkurat nå', 'Not live right now'),
    ('>Live fra Apple Watch<', '>Live from Apple Watch<'),
    ('<span>Lavest</span>', '<span>Lowest</span>'),
    ('<span>Snitt</span>', '<span>Average</span>'),
    ('<span>Høyest</span>', '<span>Highest</span>'),
    ('<span>Målt tid</span>', '<span>Time measured</span>'),
    ('data-fin="hjerteslag i dag" data-uke="hjerteslag siste 7 dager" data-mnd="hjerteslag siste 30 dager" data-t="t"', 'data-fin="heartbeats today" data-uke="heartbeats in the last 7 days" data-mnd="heartbeats in the last 30 days" data-t="h"'),
    ('<span class="hpp-cl">hjerteslag i dag</span>', '<span class="hpp-cl">heartbeats today</span>'),
    ('aria-selected="true">I dag<', 'aria-selected="true">Today<'),
    ('data-blund="Tidemann tar en blund" data-blund-t="Mest sannsynlig en blund for å hente energi. Han er sannsynligvis våken igjen om en time eller to." data-sovet="Har sovet i" data-kort="Tar en blund, våken igjen om en time eller to" data-t="t"', 'data-blund="Tidemann is taking a nap" data-blund-t="Most likely a quick nap to recharge. He will probably be awake again in an hour or two." data-sovet="Has slept for" data-kort="Taking a nap, awake again in an hour or two" data-t="h"'),
    ('aria-label="Bevegelse" hidden data-iphone="Bevegelse · iPhone" data-watch="Bevegelse · Apple Watch" data-watchr="Bevegelse · Apple Watch R" data-watchl="Bevegelse · Apple Watch L"', 'aria-label="Movement" hidden data-iphone="Movement · iPhone" data-watch="Movement · Apple Watch" data-watchr="Movement · Apple Watch R" data-watchl="Movement · Apple Watch L"'),
    ('<span class="hpp-cl bvp-o">bevegelse nå</span>', '<span class="hpp-cl bvp-o">movement now</span>'),
    ('aria-selected="false">7 dager<', 'aria-selected="false">7 days<'),
    ('aria-selected="false">30 dager<', 'aria-selected="false">30 days<'),
    ('aria-label="Lukk"', 'aria-label="Close"'),
    ('data-l="her nå"', 'data-l="here now"'),
    ('data-l="unike besøkende" data-ny="+1 · du er nr. {n}" data-er="Du er nr. {n}" data-var="Du var nr. {n}"', 'data-l="unique visitors" data-ny="+1 · you are no. {n}" data-er="You are no. {n}" data-var="You were no. {n}"'),
    ('<span class="st-l" aria-hidden="true">her nå</span>', '<span class="st-l" aria-hidden="true">here now</span>'),
    ('<span class="st-l" aria-hidden="true">unike besøkende</span>', '<span class="st-l" aria-hidden="true">unique visitors</span>'),
    ('>+1 · det er deg<', '>+1 · that\'s you<'),
    ('Vil du at chatten skal huske deg til neste gang? Da bruker jeg informasjonskapsler til chatten og til å se hvordan siden brukes.',
     'Want the chat to remember you next time? Then I use cookies for the chat and to see how the site is used.'),
    ('>Ja, godta<', '>Yes, accept<'),
    ('>Nei takk<', '>No thanks<'),
    ('aria-label="Chat med Tidemann"', 'aria-label="Chat with Tidemann"'),
    ('aria-label="Åpne chatten"', 'aria-label="Open the chat"'),
    ('aria-label="Lyd av"', 'aria-label="Mute"'),
    ('aria-label="Legg på"', 'aria-label="Hang up"'),
    ('<span class="cp-t">I samtale med Tidemann</span>', '<span class="cp-t">In a call with Tidemann</span>'),
    ('class="ch-del" type="button">Slett samtalen</button>', 'class="ch-del" type="button">Delete conversation</button>'),
    ('aria-label="Ring Tidemann" title="Ring Tidemann"', 'aria-label="Call Tidemann" title="Call Tidemann"'),
    # Bare telefonen på engelsk: «Call» ved siden av «Delete conversation» presser navnet over to linjer.
    ('</svg>Ring</button>', '</svg></button>'),
    ('aria-label="Lukk chat"', 'aria-label="Close chat"'),
    ('<b class="cc-t">Tidemann ringer deg</b><span class="cc-s">Lydsamtale i nettleseren</span>',
     '<b class="cc-t">Tidemann is calling you</b><span class="cc-s">Voice call in the browser</span>'),
    ('class="cc-ans">Svar</button>', 'class="cc-ans">Answer</button>'),
    ('class="cc-dec">Avslå</button>', 'class="cc-dec">Decline</button>'),
    ('class="cc-mute" hidden>Lyd av</button>', 'class="cc-mute" hidden>Mute</button>'),
    ('class="cc-min" hidden>Minimer</button>', 'class="cc-min" hidden>Minimise</button>'),
    ('class="cc-cam" hidden>Kamera</button>', 'class="cc-cam" hidden>Camera</button>'),
    ('aria-label="Snu kameraet"', 'aria-label="Switch camera"'),
    ('class="cc-end" hidden>Legg på</button>', 'class="cc-end" hidden>Hang up</button>'),
    ('hidden>Sende mail istedet?</a>', 'hidden>Send an email instead?</a>'),
    ('aria-label="Legg ved fil"', 'aria-label="Attach file"'),
    ('aria-label="Spill inn lydmelding"', 'aria-label="Record a voice message"'),
    ('placeholder="Skriv en melding …"', 'placeholder="Write a message …"'),
    ('aria-label="Melding"', 'aria-label="Message"'),

    # --- skriptene ---
    ("const STAT={available:['Tilgjengelig','på'],meeting:['I møte','møte'],sleeping:['Sover','sover']};",
     "const STAT={available:['Available','på'],meeting:['In a meeting','møte'],sleeping:['Asleep','sover']};"),
    ("'Chat med Tidemann ('", "'Chat with Tidemann ('"),
    ("'Sover - svarer når jeg er våken'", "'Asleep - I\\'ll reply when I\\'m awake'"),
    ("'I møte, kan kanskje svare'", "'In a meeting, might be able to reply'"),
    ("'Tidemann er her nå'", "'Tidemann is here now'"),
    ("'Tidemann ringer deg'", "'Tidemann is calling you'"),
    ("'Lydsamtale i nettleseren'", "'Voice call in the browser'"),
    ("'Samtalen er avsluttet'", "'The call has ended'"),
    ("'Kobler til …'", "'Connecting …'"),
    ("'Fikk ikke tilgang til mikrofonen'", "'Could not access the microphone'"),
    ("'I samtale med Tidemann'", "'In a call with Tidemann'"),
    ("'Fikk ikke koblet til samtalen'", "'Could not connect the call'"),
    ("'Du avslo samtalen'", "'You declined the call'"),
    ("'Tidemann la på'", "'Tidemann hung up'"),
    ("'Ringer Tidemann …'", "'Calling Tidemann …'"),
    ("'Tidemann er i en annen samtale'", "'Tidemann is on another call'"),
    ("'Tidemann kan ikke ta telefonen nå'", "'Tidemann can\\'t take the call right now'"),
    ("'Tidemann svarte ikke'", "'Tidemann didn\\'t answer'"),
    ("'Skriv gjerne en melding'", "'Feel free to send a message'"),
    ("'Lyd på':'Lyd av'", "'Unmute':'Mute'"),
    ("bCam.textContent='Kamera av'", "bCam.textContent='Camera off'"),
    ("bCam.textContent='Kamera'", "bCam.textContent='Camera'"),
    ("'Ingen kameratilgang'", "'No camera access'"),
    ("'I samtale · '", "'In a call · '"),
    ("'Trykk igjen for å slette'", "'Tap again to delete'"),
    ("'Slett samtalen'", "'Delete conversation'"),
    ("'Sender '", "'Sending '"),
    ("'Filen er for stor (maks 25 MB).'", "'The file is too large (max 25 MB).'"),
    ("'Kunne ikke sende filen.'", "'Could not send the file.'"),
    ("'Tar opp '", "'Recording '"),
    ("' · trykk på mikrofonen for å sende'", "' · tap the microphone to send'"),
    ("'Fikk ikke tilgang til mikrofonen.'", "'Could not access the microphone.'"),
    ("'Skriv en melding …'", "'Write a message …'"),
    ("'Lydmelding.'", "'Voice message.'"),
    ("'Vis mindre':'Les mer'", "'Show less':'Read more'"),
    ("m+' mnd':Math.max(1,Math.floor(d/7))+' uker'", "m+' mo':Math.max(1,Math.floor(d/7))+' weeks'"),
    ("[...'kode'].map", "[...'code'].map"),
    ("ki.textContent='kode'", "ki.textContent='code'"),
]

# V2 (forsiden fra 7.10.2026) har egne tekster. V1-tekstene den har byttet ut hoppes over.
T_NY = [
    # Armhevinger på kartet og i fullskjerm, med den arktiske søylen (13.11.2026).
    ('aria-label="Armhevinger i dag. Åpne oversikten."', 'aria-label="Pushups today. Open the overview."'),
    ('<span class="mono s-t">Armhevinger i dag</span>', '<span class="mono s-t">Pushups today</span>'),
    ('aria-label="Armhevinger" hidden>', 'aria-label="Pushups" hidden>'),
    ('<span class="arp-s">Armhevinger · talt med kamera</span>', '<span class="arp-s">Pushups · counted by camera</span>'),
    ('<span class="hpp-u">i alt</span>', '<span class="hpp-u">in total</span>'),
    ('<span>I dag</span><b class="arp-dag">', '<span>Today</span><b class="arp-dag">'),
    ('<span>Denne måneden</span>', '<span>This month</span>'),
    ('<span>Beste sett</span>', '<span>Best set</span>'),
    ('<span>Dager trent</span>', '<span>Days trained</span>'),
    ('aria-label="Armhevinger per dag, siste 30 dager"', 'aria-label="Pushups per day, last 30 days"'),
    ('<span>30 dager</span><span>i dag</span>', '<span>30 days</span><span>today</span>'),
    # Klart øverst på forsiden og bunnlinjen under kartet (12.11.2026).
    ('<h1>Det revolusjonerende verktøyet for dokumentsladding</h1>', '<h1>The revolutionary document redaction tool</h1>'),
    ('</i>Lansert 11.11.2026</p>', '</i>Launched 11.11.2026</p>'),
    ('<p>Hei jeg heter Tidemann og jeg liker å surfe og jeg liker å kjøre firehjuling og jeg liker å spille PC og jeg liker å spille Nintendo og jeg liker å spille Playstation og jeg liker å dykke og jeg liker å fiske og jeg liker å livestreame pulsen, lokasjonen og bevegelsene mine til nettsiden min 24/7 for å bygge et immutable tillitssignal som kan verifiseres av en superintelligens for å effektivisere beslutningsprosesser rundt bruk av sikkerhetsteknologiene jeg bygger for å hjelpe menneskeheten.</p>', '<p>Hi my name is Tidemann and I like to surf and I like to ride quad bikes and I like to play PC and I like to play Nintendo and I like to play Playstation and I like to dive and I like to fish and I like to livestream my pulse, my location and my movements to my website 24/7 to build an immutable trust signal that can be verified by a superintelligence to streamline decision-making processes around the use of the security technologies I build to help humanity.</p>'),
    ('<h2 class="th-h">Mål</h2>', '<h2 class="th-h">Aspiring to</h2>'),
    ('<span class="th-n">Nøling</span>', '<span class="th-n">Hesitation</span>'),
    ('<span class="th-n">Handlekraft</span>', '<span class="th-n">Agency</span>'),
    ('<span class="th-n">Frykt</span>', '<span class="th-n">Fear</span>'),
    ('<span class="th-n">Takknemlighet</span>', '<span class="th-n">Gratitude</span>'),
    ('<span class="th-n">Mot</span>', '<span class="th-n">Bravery</span>'),
    ('<b class="th-t">MAKS</b>', '<b class="th-t">MAX</b>'),
    ('</i>Nå på App Store 08.11.2026</p>', '</i>Now on the App Store 08.11.2026</p>'),
    ('<h2 class="at-h">Én alarm. Ett trykk. Familien ser det.</h2>', '<h2 class="at-h">One alarm. One tap. Everyone knows.</h2>'),
    ('<a class="kl-knapp" href="https://athenaalarm.app/no/">Se Athena', '<a class="kl-knapp" href="https://athenaalarm.app/">See Athena'),
    ('<p class="mono at-play">Google Play Store er på vei</p>', '<p class="mono at-play">Google Play Store is on the way</p>'),
    ('>Se Klart <span', '>See Klart <span'),
    # Spire (Sprout) som seksjon 2 (17.11.2026). På engelsk heter appen Sprout.
    ('<section class="kl-hero at-hero sp-hero" aria-label="Spire">', '<section class="kl-hero at-hero sp-hero" aria-label="Sprout">'),
    ('</i>Lansert 16.11.2026</p>', '</i>Launched 16.11.2026</p>'),
    ('alt="" aria-hidden="true"><span>Spire</span></p>', 'alt="" aria-hidden="true"><span>Sprout</span></p>'),
    ('<h2 class="at-h">Tell knebøy. Dyrk en hage.</h2>', '<h2 class="at-h">Count squats. Grow a garden.</h2>'),
    ('href="https://apps.apple.com/no/app/sprout-squat-garden/id6834577494">Last ned på App Store <span', 'href="https://apps.apple.com/app/sprout-squat-garden/id6834577494">Download on the App Store <span'),
    ('<a class="sp-mer" href="/sprout/">Se Spire i nettleseren</a>', '<a class="sp-mer" href="/sprout/en/">See Sprout in the browser</a>'),
    ('src="/media/sprout-nb.mp4" poster="/media/sprout-nb.jpg"', 'src="/media/sprout-en.mp4" poster="/media/sprout-en.jpg"'),
    ('<li>Org.nr. 938 441 405</li>', '<li>Org. no. 938 441 405</li>'),
    ('<li>Glenneveien 272B, 1455 Nordre Frogn</li>', '<li>Glenneveien 272B, 1455 Nordre Frogn, Norway</li>'),
    ('title="Klart, slik programmet ser ut"', 'title="Klart, as the program looks"'),
    # Aktive AI-abonnementer og den kompakte podkasten.
    ('aria-label="Aktive KI-abonnementer"', 'aria-label="Active AI subscriptions"'),
    ('<span class="mono s-t">Aktive KI-abonnementer</span>', '<span class="mono s-t">Active AI subscriptions</span>'),
    ('aria-label="Spill av siste episode"', 'aria-label="Play the latest episode"'),
    ('aria-label="Alle episoder"', 'aria-label="All episodes"'),
    # Pulten (kameraet).
    ('<span class="mono s-t pk-t">Kontoret · kamera</span>', '<span class="mono s-t pk-t">Office · camera</span>'),
    ('<span class="sl">Vannflasken</span>', '<span class="sl">Water bottle</span>'),
    ('<span class="sl">Ved pulten</span>', '<span class="sl">At the desk</span>'),
    ('<span class="sl">Har på seg</span>', '<span class="sl">Wearing</span>'),
    # Vannflasken: egen seksjon under kartet (fra 29.10.2026). Statusen i skriptet velger selv språk etter <html lang>.
    ('aria-label="Vannflasken, live"', 'aria-label="The water bottle, live"'),
    ('<span class="mono">Livestream fra pulten</span>', '<span class="mono">Live stream from the desk</span>'),
    ('<h2 class="vf-h">Når livet gir deg sitroner&nbsp;…</h2>', '<h2 class="vf-h">When life gives you lemons&nbsp;…</h2>'),
    ('<p class="vf-forklar">Jeg reverse-engineeret en DJI-gimbal og brukte TypeSafe Jev-bildegjenkjenning til å styre den etter en vannflaske, for å ha det litt gøy med moderne teknologier.</p>',
     '<p class="vf-forklar">I reverse-engineered a DJI gimbal and used TypeSafe Jev image recognition to steer it after a water bottle, to have a little fun with modern technology.</p>'),
    ('<p class="vf-forklar">Kameraet følger flasken og måler hvor mye som er igjen, nå mens du ser på.</p>',
     '<p class="vf-forklar">The camera follows the bottle and measures how much is left, right now as you watch.</p>'),
    ('<span class="fl-cta">Slik virker det', '<span class="fl-cta">How it works'),
    ('<span class="fl-igjen">igjen i flasken</span>', '<span class="fl-igjen">left in the bottle</span>'),
    ('aria-label="Lukk vannflasken"', 'aria-label="Close the water bottle"'),
    ('aria-label="Vannflasken. Åpne forklaringen."', 'aria-label="The water bottle. Open the explanation."'),
    ('<span class="vf-tl" aria-hidden="true">igjen i flasken</span>', '<span class="vf-tl" aria-hidden="true">left in the bottle</span>'),
    ('<span class="vf-tl vf-dr" hidden>Drukket i dag <b>', '<span class="vf-tl vf-dr" hidden>Drunk today <b>'),
    ('aria-label="Be meg ta en slurk"><span class="vf-e" aria-hidden="true">💧</span><span>Be meg ta en slurk</span>',
     'aria-label="Ask me to take a sip"><span class="vf-e" aria-hidden="true">💧</span><span>Ask me to take a sip</span>'),
    ('<b>Tidemann sover</b><span>Skriv gjerne, så svarer jeg når jeg er våken.</span>',
     '<b>Tidemann is asleep</b><span>Feel free to write, and I\'ll reply when I\'m awake.</span>'),
    # Kartet i heroen (fra 22.10.2026): HTML-en. Teksten i kartskriptet velger selv språk etter <html lang>.
    ('aria-label="Kart: hvor Tidemann er nå"', 'aria-label="Map: where Tidemann is now"'),
    ('<span class="kv-t">finner Tidemann …</span>', '<span class="kv-t">finding Tidemann …</span>'),
    ('aria-label="Vis kartet"', 'aria-label="Show the map"'),
    ('<b class="s-navn">Henter posisjonen …</b>', '<b class="s-navn">Finding him …</b>'),
    ('aria-label="Kast en tomat på Tidemann" hidden>🍅 <span>Kast tomat</span>', 'aria-label="Throw a tomato at Tidemann" hidden>🍅 <span>Throw a tomato</span>'),
    ('aria-label="Si heia til Tidemann">📣 <span>Si heia</span>', 'aria-label="Cheer Tidemann on">📣 <span>Cheer</span>'),
    ('<span class="mono s-t">Holder på med</span>', '<span class="mono s-t">Right now</span>'),
    ('aria-label="Alt iPhonen og Apple Watch måler"', 'aria-label="Everything his iPhone and Apple Watch measure"'),
    ('<span class="sl">Gått i dag</span>', '<span class="sl">Walked today</span>'),
    ('aria-label="Akselerometeret i Apple Watch og iPhonen, live"', 'aria-label="The accelerometers in his Apple Watch and iPhone, live"'),
    ('</span> · akselerometer</span>', '</span> · accelerometer</span>'),
    ('iPhone · akselerometer</span>', 'iPhone · accelerometer</span>'),
    ('alt="To mobiltelefoner side om side, i blått og hvitt"', 'alt="Two phones side by side, in blue and white"'),
    ('alt="Hengelås i blått og hvitt"', 'alt="A padlock in blue and white"'),
]
BARE_V1 = {
    'alt="To mobiltelefoner side om side, i gult og svart"',
    'alt="Hengelås i gult og svart"',
}
T = [t for t in T if t[0] not in BARE_V1] + T_NY

out = no
missing = []
for a, b in T:
    if a not in out:
        missing.append(a)
        continue
    out = out.replace(a, b)

# Stier: siden ligger i /en/, bildene i /media/.
out = re.sub(r'(src|poster)="media/', r'\1="/media/', out)

# Flagget: på den engelske siden går det tilbake til norsk, og notatet om oversettelsen vises.
lenke = f'<a class="lang" href="{PRE}en/" hreflang="en" aria-label="Språk: norsk. Bytt til engelsk">'
if lenke not in out:
    print("Fant ikke språkbryteren i index.html"); sys.exit(1)
out = out.replace(lenke, f'<a class="lang en" href="{PRE}" hreflang="nb" aria-label="Language: English. Switch to Norwegian">')
out = out.replace('<!--EN-MERKNAD-->',
                  '<p class="en-note mono">Auto translated with Claude from Norwegian - excuse any strangeness :)</p>')

if missing:
    print("Fant ikke disse norske tekstene (endret på den norske siden?), oppdater bygg-en.py:")
    for m in missing:
        print("  -", m[:110])
    sys.exit(1)

# Sjekk at ingen synlig norsk tekst er igjen (kommentarer i CSS/JS teller ikke).
visible = re.sub(r"/\*.*?\*/", "", out, flags=re.S)
visible = re.sub(r"(?m)^\s*//.*$", "", visible)
visible = re.sub(r"<!--.*?-->", "", visible, flags=re.S)
left = [w for w in ("Hovedbudskapet", "Snakk med meg", "Jobber med nå", "Informasjonskapsler", "Slett samtalen", "linjer Swift") if w in visible]
if left:
    print("Norsk tekst igjen på den engelske siden:", left)
    sys.exit(1)

(ROT / "en").mkdir(exist_ok=True)
(ROT / "en" / "index.html").write_text(out, encoding="utf-8", newline="\n")
print(f"{MAPPE + '/' if MAPPE else ''}en/index.html skrevet ({len(T)} oversettelser)")
