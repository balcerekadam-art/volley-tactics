# INK SCOUT LAB 002.0 · CODE ENGINE
Osobny adres ink-lab-002/ i osobna baza. Zachowano mechanizmy A/B z 001.2. Kalibracja pojedynczych znaków, segmentacja wg nakładających się zakresów X, składanie nowych kodów, ostrożne podpowiedzi. Nie jest uniwersalnym OCR; złączone znaki i kilka kodów w jednym polu mogą wymagać ręcznej korekty. Domyślna automatyczna akceptacja wyłączona; wymaga pełnej kalibracji, kadry, wysokiej zgodności. Każda notatka ma stabilne ID, surowe kreski, stronę, strefę, set, wynik, czas, wersję korekty. Dane rozdzielone na klucze lokalne per notatka (nie przepisywać całej historii); zapis nadal synchroniczny, odłożony poza pisanie; brak gwarancji pojemności i czasu na iPadzie. Raport pokazuje 40 ostatnich notatek z możliwością rozszerzenia, statystyki liczone ze wszystkich zaakceptowanych rekordów. Usuwanie logiczne, JSON i CSV. Kody A B D R S, A domyślnie, ov, -set/-s, grupowy B z nieustalonym lub wybranym autorem. Minus R/D/B nie liczy automatycznie straty. Dodatkowe kody oddzielone średnikami to ręcznie potwierdzone zdarzenia o wspólnym kontekście. Rozkład ataków jako przybliżenie rozegrania. Wynik ręczny. TO/SUB, wektory, import JSON, integracja z główną bazą w następnych krokach. 36 sprawdzeń JS. Brak testu iPad.
Weryfikacja dodatkowa: 14 symulowanych sprawdzeń wejścia A/B (ścieżka Touch), kalibracji, ręcznego rozdzielenia notatki, raportu, ponownego odczytu i zachowania korekty/surowego pisma. Testy syntetyczne, nie rzeczywista pojemność iPada. Drobne poprawki: schema eksportu 2, zachowanie autora przy powtórnym zatwierdzeniu identycznego kodu, jawne punkty bloku bez autora.

### INK SCOUT LAB 002.1 · LEARNING FIX
Operator zgłosił brak skutecznej nauki. Rozdzielono kalibrację pojedynczego znaku od pełnego kodu, wprowadzono jawne ZAPISZ PRÓBKĘ (bez timeoutu w nauce), liczniki i stan zapisu, jawne Zapisz i ucz w raporcie (jeden kod), podpowiedzi i ponowną analizę. Wzorzec zapisany przed czyszczeniem boiska, ID próbki chroni przed ponownym naliczeniem; korekta usuwa poprzedni wyuczony wzorzec tego źródła. Osobny plik Workera zamiast Blob. Zachowane klucze bazy, tryby A/B, statystyki. Automatyczna akceptacja nadal domyślnie wyłączona, nie jest to uniwersalne OCR. 15 testów parsera/uczenia/rozpoznania i składnia; test iPad oczekuje.

### INK SCOUT LAB 002.2 · ADAPTIVE RECOGNITION / INK PROFILE
Dodano bibliotekę pojedynczych wzorców z podglądem bitmapy, filtrem znak/kod i usunięciem pojedynczej próbki bez kasowania danych meczowych. Test leave-one-out pełnych kodów, wyklucza identyczne duplikaty; pokazuje odsetek poprawnych/błędnych/braków i symulowane automatyczne akceptacje, nie zastępuje niezależnego testu iPad. Próg kodu z rozkładu najbliższych pozostałych wzorców, ograniczony 0.13–0.34; min. 3 różne próbki, 3 etykiety, kadra i przewaga nad konkurentem, również spoza kadry; konflikt z odczytem znakowym blokuje automat. Domyślnie automat wyłączony. Brak zmian obsługi A/B, kluczy bazy, statystyk. 11 testów syntetycznych, brak testu rzeczywistego. Dane użytkownika nie są publikowane. Wersja produkcyjna: osobna strona pierwszego uruchomienia, kreator kalibracji, tutorial, profil pisma trenera, test z nowymi próbkami, możliwość ponownej kalibracji i przeniesienia profilu między urządzeniami. Cel: narzędzie dla rynku scoutów, nie tylko jednego operatora. Kalibracja ma być prosta, ale nie obiecywać rozpoznania dowolnego pisma bez walidacji. Kierunki A/S nadal następny etap po jakości OCR.

## Raport trenera · próba na iPadzie

1. Otwórz `/ink-lab-002/` w Safari. W **Ustawieniach** zapisz numery zawodników. Opcjonalnie wybierz **NAUKA · cały kod**. Napisz w jednej strefie kilka osobnych próbek (np. `13+`, `9R!`, `10S!`), zapisując każdą przyciskiem **ZAPISZ PRÓBKĘ**.
2. Przełącz tryb na **Mecz · zapis kodów**. Napisz nowe próbki tych kodów, po jednej na notatkę. Porównaj podpowiedzi z oryginalnym pismem w LIVE. Popraw i zapisz odczyty. Ręcznie poprawiony pojedynczy kod staje się przykładem Twojego pisma. Program ponawia odczyt najnowszych oczekujących notatek.
3. Zapisuj punkty przyciskami tablicy. Wybierz **Raport trenera**, aby sprawdzić wynik setów, statystyki drużynowe i indywidualne oraz rozkład ataków. Filtry strony i seta określają zakres raportu. Zaznaczenie **Do sprawdzenia** filtruje tylko dziennik.
4. Sprawdź liczbę notatek do weryfikacji i notatek nadal na boisku. Wybierz **Drukuj / PDF** i zapisz dokument przez systemowe okno drukowania. **Eksport JSON** zachowuje również oryginalne pismo.

Rozpoznawanie i raport korzystają z lokalnych danych, bez płatnego API. Przed meczem sprawdź tempo pisania, odczyt świeżych próbek i zapis PDF na docelowym iPadzie z Apple Pencil.

## Kierunki ataku i zagrywki

W trybie **Mecz** napisz np. `13+` w naszej Z4, unieś rysik i przeciągnij go jedną kreską z naszej Z4 do Z5 rywala. Zakończ wewnątrz strefy docelowej. Grot jest opcjonalny. Zapis kierunku może przenieść kod do LIVE przed upływem ustawionej przerwy.

Sprawdź odczyt i zapisz kod. W **Kierunki** możesz zmienić przypisanie strzałki do notatki z tej samej strony, strefy i seta. Gdy w grę wchodzi kilka niedawnych notatek, program czeka na wybór. Wiele kodów zapisanych w jednej notatce wymaga rozdzielenia na pojedyncze zagrania, aby użyć kierunku. W trybie nauki kreski pozostają próbkami pisma.

Raport pokazuje osobne mapy stref docelowych ataku i zagrywki dla obu stron. Procent strefy odnosi się do zaakceptowanych prób z kierunkiem. Obok mapy jest liczba prób z kierunkiem i wszystkich prób, a poniżej przejścia między strefami (np. Z4 → Z5). CSV zawiera kolumnę `target_zone`. Kreski i przypisania pozostają w kopii JSON.

Na pustym profilu program podpowiada kody z wbudowanych wzorców znaków oraz reguł zapisu siatkówki. Takie podpowiedzi wymagają potwierdzenia. Własne wzorce nadal można dopisywać w trakcie korekty.


## Ink Scout 002.4 · odczyt ciasno pisanych kodów

Odczyt sprawdza kilka możliwych podziałów kresek, np. gdy kreski cyfry 3 i znaku + zachodzą na siebie. Przed podpowiedzią sprawdza zapis siatkarski oraz numery zapisane w kadrze. Podpowiedź z wbudowanych wzorców wymaga potwierdzenia.

Jeżeli odczyt się nie uda, w notatce wpisz poprawny kod i wybierz **Zapisz**. Oryginalne kreski jednej poprawionej notatki stają się lokalnym wzorcem kodu. Przycisk **Pobierz próbkę pisma** przy nieodczytanej notatce zapisuje same kreski i stan odczytu do osobnego pliku JSON, bez eksportu meczu.

## 002.5 · szybki zapis i audyt

**Szybki zapis** — wybierz numer i ocenę. Dotknięcie strefy zapisuje kontakt, a przeciągnięcie przez siatkę zapisuje kontakt i cel ataku lub zagrywki. Numer i ocena pozostają wybrane. Wynik zmieniaj ręcznie. **Cel** w LIVE pozwala dodać, zmienić lub usunąć kierunek. Raport obejmuje potwierdzone zagrania. W trybie Pismo potwierdź kod przyciskiem Zapisz.

**Kody siatkarskie** zawierają oceny dla pięciu elementów. Piłka przechodząca to teraz V (np. 10V). Program aktualizuje wcześniejsze zapisy tej oceny przy odczycie bazy.

W audycie wykryto łączenie dwóch cyfr w jeden znak, odrzucanie kierunków na granicy boiska i brak widocznego celu przy notatce. Test regresji z katalogu projektu: `node tests/ink-recognition.cjs`. Rozpoznawanie dwóch cyfr z plusem wykorzystuje kolejność osobnych kresek. Ocena skuteczności na rzeczywistym piśmie wymaga próbek z iPada.

## 004.0 · lokalny model pisma

W ustawieniach podaj numery odpowiedniej drużyny i włącz automatyczną akceptację. Przy braku kadry wpisy tej strony pozostają do sprawdzenia. Na boisku zapisuj cyfry oddzielnie. Program odczytuje ocenę z ostatnich kresek, a następnie rozpoznaje cyfry i litery. Przy niejednoznacznych wynikach zachowuje podpowiedzi. Pozostałe oznaczenia, np. -set, nadal obsługuje dotychczasowy silnik. Wynik zmienia się ręcznie.

Po pierwszym uruchomieniu online sprawdź komunikat o zapisaniu plików offline w ustawieniach i wykonaj próbę w trybie samolotowym na swoim urządzeniu.

### Licencja i pochodzenie

[Millirec 0.3.0](https://github.com/triplelog/millirec) · [MIT](millirec/LICENSE). Dołączono jądro char-cnn z npm oraz opcje digits i all. Informacja autora o danych treningowych:
- **char-cnn models**: small CNNs trained on scanned handwritten characters from EMNIST (derived from
  NIST Special Database 19), on pen strokes from [UJI Pen Characters (Version
  2)](https://doi.org/10.24432/C5FG8S) by F. Prat, M. Castro, D. Llorens, A. Marzal and J. Vilar
  (2008, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/); redrawn as small images, with varied
  copies), and on one writer's own drawings.

## 004.2 · Mecz

Wybierz tryb obok przycisku Pismo. Domyślny tryb nowych meczów można zmienić w ustawieniach profilu. Starsze zapisy zachowują poprzednie ustawienie automatu. Zmiana trybu dotyczy kolejnych zapisów. „Ponów odczyt” stosuje aktualny tryb do oczekujących notatek.

- **Mecz** — wiarygodne podpowiedzi modelu trafiają od razu do statystyk i map. Mniej pewne kontakty mają oznaczenie „Wstępny”. W wersji 004.3 każdy poprawny odczyt zgodny z podaną kadrą wchodzi do statystyk, także z silnika zapasowego. Bez kadry program sprawdza składnię. Brak kodu lub numer spoza kadry pozostaje poza statystykami.
- **Bezpieczny** — automatyczna akceptacja wymaga wysokiej zgodności i kadry po stronie wykonującej zagranie.
- **Ręczny** — każdy odczyt wymaga zatwierdzenia.
- **Trening pisma** — wpisz wzorzec, napisz go na boisku i zapisz próbkę. Próbki nie zwiększają liczby kontaktów.

Podczas przerwy zaznacz „Do sprawdzenia”. Potwierdź lub popraw kod i wybierz „Zapisz”. Korekta aktualizuje ten sam kontakt. Wynik tablicy jest ręczny. W CSV kolumna status zawiera provisional (wstępny), auto (automatyczny) albo verified (sprawdzony lub wpisany ręcznie).

## Ink Scout 006.0 · match-day workflow

Choose PL or EN and open Help for the code guide. Save the roster and personal defaults in Team. Profile JSON carries the team, input and recognition preferences, language and handwriting samples. Import replaces that profile with confirmation. Match JSON restores a separate match with the historical roster and rotation snapshots. Back up files before clearing browser storage.

- A final S after +, = or - flags a poor set on an attack. For example, 1+S is a kill, 10=S stays in play and 10-S is an error. An S before a grade is a serve. Legacy -set still works.
- Set six jersey numbers by zone and choose the setter zone and serving team. Tap +1 for each rally. The setter moves R1 → R6 → R5 → R4 → R3 → R2 → R1 only on a side-out. Edit substitutions and the next set with the rotation dialog. Old points without a rotation stay outside rotation comparisons.
- Rotation win rate is rallies won divided by all tracked rallies starting in that rotation. Receiving and serving columns use only rallies starting in that phase. A set filter narrows the sample. Side filters affect contacts and maps. Scoreboard and team rotations always represent the full selected sets.
- The report supports printing and direct offline PDF generation. Orange courts show zone aggregates. The downloadable version embeds Roboto fonts and vector courts.

From the repository root with the app on localhost:3000 run node tests/ink-recognition.cjs, python3 tests/ink-strokes.py and python3 tests/ink-match.py. Browser checks use Playwright, Chromium and pdftotext. Synthetic strokes test the worker, while on-device accuracy still depends on the writer and stylus.

### Ink Scout 008.0

- The orange writing court keeps the same twelve input regions. The sidebar opens with team statistics and remembers the last panel on this device. A pending-count badge links to Notes.
- In 008.x only (superseded by 009.0): Write a number followed by a capital E, for example 10E. Each entry counts as a personal error and adds one to that side’s individual errors. The scoreboard stays manual. The E total excludes attack and serve errors.
- Tap Edit beside the score to correct the score, set number, serve or formation. Renumbering moves all current-set records together. Previous sets are protected. Score adjustments never generate synthetic rallies. End set pauses play and can be reversed until the next set starts. JSON files retain corrected scores, original rally snapshots and the pause state.
- Coach report uses the current team and set filters. Present supports swipes, buttons and keyboard navigation. Print and Download PDF work offline.

Additional offline tests from the project root on localhost:3000 run with `python3 tests/ink-rotation.py` and `python3 tests/ink-courtside.py`.

### Ink Scout 008.1

Matches → Download ZIP saves the current profile, roster, settings, handwriting
samples and all saved matches on this device. Trash is excluded. The archive is
unencrypted and should be kept private. Tap the ZIP in iPad Files to extract it.
Import profile.json from the team menu and open individual JSON matches from
the matches folder. Importing a match creates a copy. Existing individual
exports remain available. No ZIP contents are uploaded to a service.

See Help for offline license notices and fflate/README.md for package provenance.
Run `python3 tests/ink-backup.py` against localhost:3000 for the offline restore test.

### Ink Scout 009.0 — Mission 01

- Append K to an attack, including after S or SET. For example, 10+K scores a kill, 10-K records an attack error and 10=K keeps the rally alive. 10+SK is a successful tip after a poor set. Use the usual point buttons for attacks. K is a subtype, counted once within attacks. Success is kills divided by attempts. Efficiency subtracts errors from kills before division. With no tips the rates are null and the table is hidden.
- 10E records one general error against player 10 and their team. E alone records one against the team only. Both automatically give the other side a point when accepted on the current rally. Do not tap +1 again. Uncertain errors need confirmation. Letters are case insensitive.
- Undo point keeps the note. Correcting or deleting the latest E can reverse its point and rotation. If later actions intervened, use Edit to reconcile the historical score. Late recognition after a manual point cannot add another point for the same rally.
- Schema 2 stays in use. New optional fields include subtype on parsed attacks, rallyIndex, scoreUndone and originalCode on notes and errorSource on points. Existing scores are retained. Notes without rallyIndex never trigger automatic scoring. Existing Ink Profiles remain usable. CSV appends attack_subtype.
