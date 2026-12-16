# 5. Ispitivanje

## 5.1 Pristup ispitivanju

Poslovna pravila koja ne ovise o bazi podataka ispituju se automatski i izdvojeno: validacija ponude (`offer.service.ts`), generiranje i provjera koda za preuzimanje (`pickup-code.ts`), pravila rezervacije i otkazivanja (`reservation-rules.ts`) te pravila akcija prikupljanja hrane (`food-drive-rules.ts`). Jedinična ispitivanja pisana su za ugrađeni Node.js test runner (`tests/*.test.js`), pokreću se naredbom `npm test` i automatski se izvode u CI-ju (GitHub Actions) pri svakom pushu i pull requestu.

Glavni korisnički tokovi (prijava, pregled ponuda, rezervacija, potvrda preuzimanja, kreiranje akcije prikupljanja hrane i prijava na nju) i nefunkcijski zahtjevi koji se odnose na postavljenu aplikaciju (HTTPS, dostupnost) provjeravaju se ručno na javnoj adresi aplikacije, https://spasizalogaj.vercel.app.

Automatizirana ispitivanja u pregledniku (Selenium) još nisu izrađena (vidi 5.4).

## 5.2 Ispitni slučajevi

### Jedinična ispitivanja

| ID ispitnog slučaja | Scenarij ispitivanja | Ulazni podaci | Očekivani rezultat | Stvarni rezultat | Ishod | Koraci ispitivanja |
| --- | --- | --- | --- | --- | --- | --- |
| UT-01 | Validacija ponude: ispravna ponuda (F-006) | Ponuda sa svim podacima; donacijska ponuda s cijenom 0 | Ponuda je prihvaćena | Kao očekivano | Prošlo | `npm test` – `tests/offer-validation.test.js` |
| UT-02 | Validacija ponude: neispravni podaci (F-006) | Prazan naziv; snižena cijena veća od redovne; vrijeme preuzimanja u prošlosti | Ponuda je odbijena | Kao očekivano | Prošlo | `npm test` – `tests/offer-validation.test.js` |
| UT-03 | Generiranje koda za preuzimanje (F-012, NF-04) | Više uzastopnih generiranja | Kod ima 6 znakova iz sigurne abecede; uzastopni kodovi se razlikuju | Kao očekivano | Prošlo | `npm test` – `tests/pickup-code.test.js` |
| UT-04 | Sažetak i provjera koda za preuzimanje (F-012, NF-04) | Isti kod dvaput; ispravan i pogrešan kod | Sažetak (SHA-256) je uvijek isti za isti kod; ispravan kod prolazi provjeru, pogrešan ne | Kao očekivano | Prošlo | `npm test` – `tests/pickup-code.test.js` |
| UT-05 | Količina rezervacije (F-010) | 1, 5; 0; −1; 1,5; NaN, beskonačnost | Prihvaćaju se samo pozitivni cijeli brojevi | Kao očekivano | Prošlo | `npm test` – `tests/reservation-rules.test.js` |
| UT-06 | Dostupnost ponude za rezervaciju (F-010) | Aktivna ponuda s dovoljnom količinom; cijela preostala količina; količina veća od dostupne; ponuda koja nije aktivna | Rezervacija je dopuštena samo za aktivnu ponudu s dovoljnom količinom | Kao očekivano | Prošlo | `npm test` – `tests/reservation-rules.test.js` |
| UT-07 | Rok otkazivanja: najkasnije 1 h prije isteka (F-011) | Više od 60 min do isteka; točno 60 min (granica); manje od 60 min; nakon isteka | Otkazivanje je dopušteno samo ako je ostalo 60 min ili više | Kao očekivano | Prošlo | `npm test` – `tests/reservation-rules.test.js` |
| UT-08 | Izračun ukupnog iznosa rezervacije (F-010) | Cijena × količina; decimalne cijene; donacija s cijenom 0 | Iznos je točan na cent; za donaciju je 0 | Kao očekivano | Prošlo | `npm test` – `tests/reservation-rules.test.js` |
| UT-09 | Validacija nove akcije prikupljanja hrane (F-017) | Ispravna akcija; akcija koja je već počela; prazan naziv, opis ili lokacija; početak nakon kraja ili jednak kraju; kraj u prošlosti ili upravo sada | Prihvaćaju se samo akcije s nazivom, opisom i lokacijom čiji je početak prije kraja, a kraj u budućnosti | Kao očekivano | Prošlo | `npm test` – `tests/food-drive-rules.test.js` |
| UT-10 | Prijava kupca na akciju (F-018) | Akcija koja traje; akcija koja završava upravo sada ili je završila; opis planiranih proizvoda; prazan opis ili samo razmaci | Prijava je moguća samo na akciju koja nije završila i uz naveden opis proizvoda | Kao očekivano | Prošlo | `npm test` – `tests/food-drive-rules.test.js` |

### Ručna ispitivanja sustava

| ID ispitnog slučaja | Scenarij ispitivanja | Ulazni podaci | Očekivani rezultat | Stvarni rezultat | Ishod | Koraci ispitivanja |
| --- | --- | --- | --- | --- | --- | --- |
| ST-01 | Prijava Google računom (F-001) | Postojeći Google račun člana tima | Korisnik se vraća u aplikaciju prijavljen, a u zaglavlju se prikazuje njegov račun | Kao očekivano | Prošlo | 1. Otvoriti javnu adresu.<br>2. Odabrati prijavu i Google račun.<br>3. Provjeriti da je korisnik prijavljen. |
| ST-02 | Pregled aktivnih ponuda (F-009) | Demo podaci iz seeda | Prikazuju se aktivne ponude demo prodajnih mjesta | Prikazano je 6 demo ponuda obaju prodajnih mjesta | Prošlo | 1. Otvoriti `/ponude`.<br>2. Provjeriti popis ponuda. |
| ST-03 | Pregled detalja ponude (F-009) | Jedna demo ponuda | Prikazuju se naziv, cijena, količina i vrijeme preuzimanja | Naziv i cijene prikazani su ispravno; vrijeme preuzimanja prikazano je sat ranije (16:00 – 19:00 umjesto 17:00 – 20:00), vidi 5.4 | Nije prošlo | 1. Na `/ponude` otvoriti jednu ponudu.<br>2. Provjeriti prikazane podatke. |
| ST-04 | Rezervacija ponude s kodom za preuzimanje (F-010) | Prijavljeni kupac, demo ponuda, količina 1 | Rezervacija je potvrđena, a kod za preuzimanje vidljiv je u „Moje rezervacije” | Rezervacija ima status „Potvrđena”, iznos 3,50 € i šesteroznakovni kod za preuzimanje | Prošlo | 1. Prijaviti se kao kupac.<br>2. Otvoriti ponudu i rezervirati količinu 1.<br>3. Otvoriti „Moje rezervacije” i provjeriti kod. |
| ST-05 | Potvrda preuzimanja kodom (F-012) | Račun prodajnog mjesta, kod iz ST-04 | Rezervacija prelazi u status „preuzeto” | – | Nije pokrenuto | 1. Prijaviti se računom prodajnog mjesta.<br>2. Otvoriti stranicu za preuzimanje i unijeti kod.<br>3. Provjeriti potvrdu preuzimanja. |
| ST-06 | Preusmjeravanje na HTTPS (NF-01) | Zahtjev na `http://` adresu aplikacije | Odgovor preusmjerava na `https://` adresu | Odgovor 308, preusmjeravanje na `https://` adresu | Prošlo | Poslati zahtjev (npr. `curl -I`) na `http://` adresu i provjeriti odgovor. |
| ST-07 | Provjera ispravnosti aplikacije (NF-07) | Zahtjev na `/api/health` javne aplikacije | Uspješan odgovor sa statusom `ok` | Odgovor sa statusom `ok` i okruženjem `production` | Prošlo | Otvoriti `/api/health` (npr. `curl`) i provjeriti odgovor. |
| ST-08 | Kreiranje akcije prikupljanja hrane (F-017) | Račun prodajnog mjesta; naziv, opis, potrebni proizvodi, lokacija, početak i kraj | Akcija je spremljena, organizator dolazi na stranicu akcije, a akcija je vidljiva na `/akcije` | Akcija je objavljena i prikazana na `/akcije` | Prošlo | 1. Prijaviti se računom prodajnog mjesta.<br>2. Na `/akcije` odabrati „+ Nova akcija”.<br>3. Ispuniti obrazac i objaviti.<br>4. Provjeriti stranicu akcije i popis. |
| ST-09 | Prijava kupca na akciju (F-018) | Račun kupca; akcija drugog organizatora; opis planiranih proizvoda | Prikazuje se potvrda prijave s planiranim proizvodima, a broj prijavljenih raste za 1 | Prikazano „Prijavljeni ste na akciju”; broj prijavljenih 1 | Prošlo | 1. Prijaviti se kao kupac.<br>2. Otvoriti akciju na `/akcije`.<br>3. Upisati planirane proizvode i prijaviti se.<br>4. Provjeriti potvrdu i broj prijavljenih. |

## 5.3 Provedena ispitivanja i rezultati

**Najnovije izvođenje:** 16. 12. 2026.; grana `feat/food-drives` (UT-01 – UT-10, ST-08, ST-09). Prethodno izvođenje: 20. 11. 2026.; revizija `e8c5b85` (main).

| Izvođenje | Okruženje | Rezultat | Dokaz |
| --- | --- | --- | --- |
| Jedinična ispitivanja (UT-01 – UT-08) | Lokalno, Node.js 24, `npm test`; CI (GitHub Actions, ubuntu-latest) | 28 ispitivanja, 28 prošlo, 0 palo | [CI izvođenje](https://github.com/frenki1004/Menzory/actions/runs/44780815400) |
| Ručna ispitivanja ST-06 i ST-07 | Javna aplikacija (Vercel, produkcija) | Prošlo | Odgovori navedeni u 5.2 |
| Ručno ispitivanje ST-01 | Javna aplikacija, preglednik | Prošlo | Provjera člana tima |
| Ručna ispitivanja ST-02 – ST-04 | Javna aplikacija nakon ponovnog pokretanja seeda (PR [#44](https://github.com/frenki1004/Menzory/pull/44)) | ST-02 i ST-04 prošlo; ST-03 nije prošlo zbog prikaza vremena | Popis ponuda, stranica detalja ponude i „Moje rezervacije” na javnoj adresi |
| Jedinična ispitivanja (UT-01 – UT-10) | Lokalno, Node.js 22, `npm test` | 37 ispitivanja, 37 prošlo, 0 palo | Izvođenje na grani `feat/food-drives` |
| Ručna ispitivanja ST-08 i ST-09 | Lokalno (`localhost`, lokalna PostgreSQL baza), preglednik | Prošlo | Provjera člana tima (LT) |

## 5.4 Poznati nedostaci i ograničenja ispitivanja

| Problem ili ograničenje | Korisniku vidljiv učinak ili neprovjereno ponašanje | Dokaz ili poveznica na zadatak |
| --- | --- | --- |
| Odabir uloge pri prvoj prijavi nije implementiran | Novi korisnik dobiva ulogu kupca; uloga prodajnog mjesta dodjeljuje se izravno u bazi | F-001 u 2.6; `setInitialRole` u `src/lib/api.ts` |
| Otkazivanje rezervacije nije implementirano na poslužitelju | Gumb „Otkaži rezervaciju” je prikazan, ali otkazivanje nije provedeno (`cancelReservation` u `src/lib/api.ts`); pravilo roka od 1 h ispitano je samo jedinično (UT-07) | F-011 u 2.6 |
| Karta i udaljenost nisu implementirane | Ponude se prikazuju samo kao popis | F-009 u 2.6 |
| Plaćanje je simulirano | Rezervacija se potvrđuje bez stvarnog plaćanja preko vanjskog servisa | F-010 u 2.6; NF-03 |
| Vrijeme se prikazuje i sprema bez vremenske zone | Na javnoj aplikaciji (poslužitelj u UTC-u) vrijeme preuzimanja prikazuje se sat ranije (ljeti dva); vrijeme koje prodajno mjesto upiše u obrazac sprema se sat kasnije. Popravak se planira nakon predaje M1. | ST-03; `src/lib/format.ts`, `parseDate` u `src/lib/api.ts` |
| Demo ponude istječu | Ponude iz seeda vidljive su 30 dana od posljednjeg pokretanja seeda | PR [#44](https://github.com/frenki1004/Menzory/pull/44) |
| Ispitivanja u pregledniku (Selenium) nisu izrađena | Glavni tokovi provjeravaju se samo ručno | `tests/selenium/` |
| `tests/health.test.js` ne poziva stvarni endpoint | Ispravnost `/api/health` provjerava se ručno (ST-07) | `tests/health.test.js` |
| Evidentiranje zaprimljene donacije nije implementirano | Organizator još ne može evidentirati stvarno zaprimljene donacije (3. kriterij F-018); planirano u sljedećem koraku | F-018 u 2.1 |
| Organizator ne vidi popis sudionika akcije | Na stranici akcije prikazuje se samo broj prijavljenih | `src/app/(main)/akcije/[id]/page.tsx` |
| ST-08 i ST-09 provedeni su samo lokalno | Akcije još nisu na javnoj adresi; tamo će vrijediti i poznati pomak vremena (redak o vremenskoj zoni) | grana `feat/food-drives` |
