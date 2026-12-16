# VOLLEY:TACTICS | PROJECT BIBLE
Wersja 0.1 · 1 grudnia 2026

## Zatwierdzone kierunki
- Najważniejsza szybkość rejestracji, bez modalnych okien dla standardowych akcji.
- Dwa dotknięcia: zawodnik i ocena elementu. Kolejny kontakt tego samego zawodnika: jedno dotknięcie.
- Ręczna tablica wyników (+/−), automatyczna rotacja po przejęciu zagrywki, ręczna korekta.
- Indywidualne i drużynowe statystyki ataku, bloku, zagrywki, przyjęcia, obrony i dystrybucji rozegrania.
- Kadra: numer, nazwisko/nazwa i pozycja; pozycja na boisku odrębna od roli.
- Przeciwnik: uproszczone kierunki ataku i zagrywki.
- Raporty dla trenera i zawodników, czytelne mapy boiska, PDF.
- iPad Air 5, orientacja pozioma, docelowo cały panel meczu bez przewijania. Dotyk i praca offline, kod na GitHub.

## Decyzje robocze autora prototypu, do akceptacji
Nazwa VOLLEY:TACTICS, ciemny interfejs, polskie podpisy, oceny z czterema kategoriami, ręczny zapis rozegrania. PWA bez zewnętrznych zależności, dane lokalne, kopia JSON i CSV. Najpierw działający silnik, następnie korekta UX na realnym iPadzie. Nie zakładamy automatycznego przypisywania wystawy rozgrywającemu na podstawie samego ataku (mogłoby fałszować statystyki).

## Wersja 0.1
Kadra i ustawienia początkowe, ręczny wynik, rotacja, korekta serwującej strony, uproszczone zmiany/libero, następne sety, zapis i cofanie kontaktu, statystyki całego meczu i setów, uproszczone strefy docelowe rywala, wydruk raportu, eksport i lokalny zapis. Kody i wzory w STATISTICAL_ENGINE.md.

## Granice wersji 0.1
- Brak pełnego modelu sędziowskiego (limity zmian, zasady zastąpień libero, kolejność pierwszej zagrywki w kolejnych setach, automatyczne zakończenie meczu). Trener kontroluje legalność i koniec setów; libero automatycznie schodzi, gdy jego zastępowany zawodnik przechodzi do przedniej linii. Nie kontrolujemy ograniczeń zagrywki libero.
- P1–P6 na tablicy: strefa zawodnika o roli R w podstawowej szóstce; nie numer kolejnej rotacji od początku seta. Surowe pole rotation to przesunięcie 0–5 od początku seta.
- Korekta punktu usuwa ostatni punkt danej drużyny, przelicza historię wyniku i aktualne ustawienie. Zapisane wcześniej kontakty zachowują historyczny kontekst w momencie zapisu; korekta go nie zmienia. Korekty starszych punktów po zmianach zawodników wymagają ręcznej kontroli.
- Raporty liczą tylko zapisane zdarzenia. Nie da się wnioskować o niezapisanych kontaktach, punktach ani pełnej liczbie wymian.
- Brak map własnych kierunków, początku toru lotu piłki u rywala, analizy fazy, danych sezonowych i osobnego trybu skautingu. Mapy rywala to sześć stref docelowych + aut, nie pełne trajektorie.
- PDF przez drukowanie systemowe, nie bezpośredni generator. Brak trwałego archiwum wielu meczów. Niezweryfikowana instalacja offline i zachowanie interfejsu na iPadOS.

## Kolejność rozwoju
0.1: test dotykowy i korekta panelu; 0.2: dopracowanie ocen, korekty i zdarzeń meczu; 0.3: szybki zapis map, analiza rozegrania i rywala; 0.4: finalny layout raportów PDF; 0.5: archiwum i sezon; 1.0: zatwierdzenie po realnych testach meczowych.

## Wersja 0.2 · Tactical Quick Entry
Użytkownik potwierdził uruchomienie na iPad Air 5 i wykonanie podstawowych testów. Zaakceptował automatyczne rozłożenie rozegrania oraz potrzebę kierunków ataku i zagrywki. Standardowy zapis nadal maks. 2 dotknięcia; po ataku/zagrywce opcjonalna korekta startu i wskazanie celu w panelu bez okna modalnego. Wystawy automatyczne i szacowany start są jawnie oznaczone w raporcie. Rzeczywista strefa ataku nie wynika jednoznacznie z rotacji; podpowiedź można zmienić. Nie zmieniono klucza localStorage ani formatu bazowego danych. Własne mapy i tabele kierunków dostępne w raporcie drużynowym i indywidualnym. Test interfejsu 0.2 na iPadzie pozostaje otwarty.

## Wersja 0.3 · Team Manager
Użytkownik zaakceptował wizualnie panel 0.2 i automatyczne podpowiedzi. Nie zmieniamy układu boiska ani przycisków ocen. Dodano oddzielny moduł stałych drużyn, edycję kadry, wybór kadry meczowej (usuwanie z listy przed meczem nie usuwa z bazy), archiwum, zakończenie meczu z raportu, statystyki zbiorcze z filtrem dat/pozycji i kopię całej bazy. Id zawodnika stałe w obrębie drużyny; historyczny mecz jest osobną migawką. Pierwszy start migruje aktywny mecz z 0.2 do nowego klucza, stary klucz nie jest usuwany. Rozpoczęcie kolejnego meczu archiwizuje poprzedni jako przerwany. Archiwum jest tylko do odczytu. Domyślne statystyki zbiorcze obejmują zakończone mecze; można włączyć przerwane. Import pełnej bazy wymaga potwierdzenia zastąpienia; import starego meczu zachowuje obecny w archiwum. Brak automatycznej synchronizacji między urządzeniami; limit localStorage wymaga kopii zapasowych. Analiza zbiorcza rywala oraz pełne raporty indywidualne sezonowe pozostają kolejnym etapem.

## 0.3.1 · Block Engine
Zatwierdzony przez użytkownika: jeden blok = jedno zdarzenie drużynowe. Po ocenie bloku panel opcjonalny z zawodnikami pierwszej linii z momentu zapisu. Główny jest domyślnym autorem oceny; można wskazać innego uczestnika lub autora nieustalonego. Udział grupowy nie przyznaje automatycznie punktu/błędu. Cofnięcie usuwa całość. Błąd nielegalnego bloku można przypisać zawodnikowi drugiej linii/libero jako pojedyncze zdarzenie; inne oceny tylko dla pierwszej linii. Raporty meczowe, zbiorcze oraz CSV zawierają dane grupowe. Starsze bloki zachowują oceny i autora, liczebność pozostaje nieznana. Klucz bazy bez zmian.

## 0.3.2 · Match Editor
Usuwanie meczów z archiwum przez kosz (przywracanie i osobne trwałe usunięcie z potwierdzeniem). Kosz nie wchodzi do statystyk, jest w kopii JSON. Osobny widok PLAY-BY-PLAY w meczu i archiwum, filtr seta i rodzaju zdarzeń. Nowe kontakty i komendy mają wspólną kolejność i czas. Starsze zapisane strumienie punktów/ustawienia i kontaktów nie mają wspólnego porządku, są wyraźnie rozdzielone, zachowujemy historyczny wynik kontaktu. Korekta oceny, zawodnika, kierunków, autora wystawy i bloku; korekta punktów, rotacji, zagrywki, zmian i libero; usuwanie zdarzeń. Wynik i statystyki nadal niezależne. Korekta punktów przelicza późniejsze znane konteksty, ostrzega o rozbieżnościach uczestników, blokuje nową kolizję ze zmianą/libero. Nie odtwarzamy niezapisanych kontaktów ani usuniętych wcześniej zdarzeń. Klucz bazy niezmieniony. Panel meczowy zachowany, dodano skrót w stopce.

## Eksperymenty na później · VOICE SCOUT (odłożone)
Narracja trenera po polsku, mikrofon przy ustach, transkrypcja i parser/LLM do zdarzeń silnika. Najpierw krótki test nagrania z hali i ocena błędów; później import transkrypcji, tryb głosowy lub hybrydowy. Numery zawodników, rozdzielenie kontaktu od punktu, walidacja składu, kolejka i korekty, unikanie duplikatów, prywatność, praca offline/fallback. Nie wdrażamy teraz, bez kluczy API ani audio w repozytorium.

## 0.4.0 · Dynamic Court / Quick Scout
Po pierwszym meczu użytkownik zgłosił zbyt wiele kliknięć, trudność śledzenia wyniku i szukania zawodników na schemacie rotacyjnym. Zatwierdzono 12 formacji R/S wg strefy rozgrywającego, odrębnych od silnika rotacji; edytor dla drużyny, przeciąganie lub dotknięcie miejsca, zapis wg strefy rotacyjnej. Domyślne pozycje funkcjonalne są orientacyjne, nie służą ocenie legalności ustawienia. Quick Scout: stabilna lista według numeru, wybór elementu i jedno dotknięcie zawodnik+ocena, podpowiedzi po przyjęciu/obronie, zagrywce i bloku; kierunki i partnerzy bloku opcjonalnie w rozwijanym panelu. Dotychczasowy tryb klasyczny dostępny. Wynik nadal ręczny, auto score i code engine w kolejnych etapach po teście ergonomii. Kolorystyka inspirowana APoż (granat, czerwony, złoty), zachowane semantyczne kolory ocen, bez oficjalnego godła. Klucz bazy niezmieniony.

## EXP-002 · INK SCOUT LAB 001 (2026-12-16)
Zatwierdzony eksperyment po teście terenowym: 12 stref, papier cyfrowy, odręczne kody znikają po przerwie i przechodzą do LIVE z zachowaniem oryginalnych kresek. Oceny użytkownika + (pozytywne/punkt ataku lub bloku), - (negatywne/błąd), = (słabe/w grze/wyblok), ! (perfekcyjne/as), ov (przyjęcie przechodzące), -set/-s (błąd ataku po złym rozegraniu). Propozycja: domyślny atak, litery R S B D E dla innych elementów. Samodzielne laboratorium ink-lab/index.html, odrębny localStorage, bez modyfikacji silnika meczu i bez API. Uczenie całych kodów z własnego pisma, konserwatywne automatyczne rozpoznanie po kalibracji, weryfikacja oraz eksport JSON. Wynik ręczny; brak rozpoznawania strzałek i ogólnego OCR; rzeczywiste testy Apple Pencil i szybkości przed integracją. 15 testów parsera i mechanizmu porównania w JS, składnia sprawdzona, brak testu iPad.

### INK SCOUT LAB 001.1 · PEN INPUT FIX
Zgłoszenie: chwilowe odcięcie Apple Pencil po pierwszej cyfrze. Zmieniono powierzchnie pisania na stałe canvas (bez wymiany SVG podczas ruchu), przechwytywanie i zwalnianie wskaźnika także przy anulowaniu, ignorowanie dotyku dłoni tuż po rysiku, odłożony zapis i odświeżanie raportu poza pisaniem. Rozpoznanie w Web Worker (awaryjnie po przerwie), domyślny timeout 2,5 s z wyborem 1,5/4 s lub ręcznie. Surowe pismo zapisywane przed czyszczeniem. Klucz bazy i działająca aplikacja bez zmian. 13 symulowanych sprawdzeń wejścia / zapisu; rzeczywisty iPad do sprawdzenia.

### INK SCOUT LAB 001.2 · iPad INPUT ISOLATION
Po zgłoszeniu dalszych przerw dodano alternatywną ścieżkę Touch Events (domyślną dla tego testu), Pointer Events z blokadą touchmove, odrzucanie dłoni (tylko rysik domyślnie), odzyskiwanie brakującego zakończenia poprzedniego kontaktu, dłuższe odłożenie zapisu oraz wyłączenie ciężkiego fallbacku rozpoznawania na wątku UI. Brak automatycznej analizy bez Web Worker, surowe notatki zachowane. Osobny test ink-lab/pen-test.html bez bazy i OCR; diagnostyka zdarzeń do eksportu. 16 testów symulowanych ścieżek wejścia i składnia. Możliwa interferencja Scribble/WebKit, niepotwierdzona na urządzeniu. Baza i aplikacja główna bez zmian.

### INK SCOUT LAB 001.2 · wynik testu operatora
Użytkownik potwierdził, że izolowany PEN TEST działa płynnie w trybach A i B, natomiast C reprodukuje problem; wskazuje na ochronę obsługi touch. Nie zmieniać zatwierdzonych ścieżek bez przyczyny. Projekt kolejnego etapu: [INK_SCOUT_002_DESIGN.md](INK_SCOUT_002_DESIGN.md). Właściwe kody użytkownika, kierunki A/S, tracker TO/SUB, zakończenie seta, szacowana dystrybucja rozegrania. Dokument jest propozycją, nie wdrożeniem.

## PRO REPORTS · MATCH THEATRE (plan)
Użytkownik zaproponował automatyczny raport w formie prezentacji pomeczowej dla zawodników: osobne ekrany drużynowe, kierunki ataku, dystrybucja rozegrania, indywidualne, poprawne zagrania i błędy, kolorowe mapy. Rozwinięcie koncepcji: [MATCH_THEATRE_DESIGN.md](MATCH_THEATRE_DESIGN.md). Plan przyszłego modułu, bez zmian kodu. Najpierw poprawny zapis danych i integracja INK SCOUT.

## INK SCOUT LAB 002.0 · CODE ENGINE
# INK SCOUT LAB 002.0 · CODE ENGINE
Osobny adres ink-lab-002/ i osobna baza. Zachowano mechanizmy A/B z 001.2. Kalibracja pojedynczych znaków, segmentacja wg nakładających się zakresów X, składanie nowych kodów, ostrożne podpowiedzi. Nie jest uniwersalnym OCR; złączone znaki i kilka kodów w jednym polu mogą wymagać ręcznej korekty. Domyślna automatyczna akceptacja wyłączona; wymaga pełnej kalibracji, kadry, wysokiej zgodności. Każda notatka ma stabilne ID, surowe kreski, stronę, strefę, set, wynik, czas, wersję korekty. Dane rozdzielone na klucze lokalne per notatka (nie przepisywać całej historii); zapis nadal synchroniczny, odłożony poza pisanie; brak gwarancji pojemności i czasu na iPadzie. Raport pokazuje 40 ostatnich notatek z możliwością rozszerzenia, statystyki liczone ze wszystkich zaakceptowanych rekordów. Usuwanie logiczne, JSON i CSV. Kody A B D R S, A domyślnie, ov, -set/-s, grupowy B z nieustalonym lub wybranym autorem. Minus R/D/B nie liczy automatycznie straty. Dodatkowe kody oddzielone średnikami to ręcznie potwierdzone zdarzenia o wspólnym kontekście. Rozkład ataków jako przybliżenie rozegrania. Wynik ręczny. TO/SUB, wektory, import JSON, integracja z główną bazą w następnych krokach. 36 sprawdzeń JS parsera, agregacji i segmentacji, w tym 5000 zdarzeń syntetycznych. Brak testu iPad.

Weryfikacja dodatkowa: 14 symulowanych sprawdzeń wejścia A/B (ścieżka Touch), kalibracji, ręcznego rozdzielenia notatki, raportu, ponownego odczytu i zachowania korekty/surowego pisma. Testy syntetyczne, nie rzeczywista pojemność iPada. Drobne poprawki: schema eksportu 2, zachowanie autora przy powtórnym zatwierdzeniu identycznego kodu, jawne punkty bloku bez autora.

### INK SCOUT LAB 002.1 · LEARNING FIX
Operator zgłosił brak skutecznej nauki. Rozdzielono kalibrację pojedynczego znaku od pełnego kodu, wprowadzono jawne ZAPISZ PRÓBKĘ (bez timeoutu w nauce), liczniki i stan zapisu, jawne Zapisz i ucz w raporcie (jeden kod), podpowiedzi i ponowną analizę. Wzorzec zapisany przed czyszczeniem boiska, ID próbki chroni przed ponownym naliczeniem; korekta usuwa poprzedni wyuczony wzorzec tego źródła. Osobny plik Workera zamiast Blob. Zachowane klucze bazy, tryby A/B, statystyki. Automatyczna akceptacja nadal domyślnie wyłączona, nie jest to uniwersalne OCR. 15 testów parsera/uczenia/rozpoznania i składnia; test iPad oczekuje.

### INK SCOUT LAB 002.2 · ADAPTIVE RECOGNITION / INK PROFILE
Dodano bibliotekę pojedynczych wzorców z podglądem bitmapy, filtrem znak/kod i usunięciem pojedynczej próbki bez kasowania danych meczowych. Test leave-one-out pełnych kodów, wyklucza identyczne duplikaty; pokazuje odsetek poprawnych/błędnych/braków i symulowane automatyczne akceptacje, nie zastępuje niezależnego testu iPad. Próg kodu z rozkładu najbliższych pozostałych wzorców, ograniczony 0.13–0.34; min. 3 różne próbki, 3 etykiety, kadra i przewaga nad konkurentem, również spoza kadry; konflikt z odczytem znakowym blokuje automat. Domyślnie automat wyłączony. Brak zmian obsługi A/B, kluczy bazy, statystyk. 11 testów syntetycznych, brak testu rzeczywistego. Dane użytkownika nie są publikowane. Wersja produkcyjna: osobna strona pierwszego uruchomienia, kreator kalibracji, tutorial, profil pisma trenera, test z nowymi próbkami, możliwość ponownej kalibracji i przeniesienia profilu między urządzeniami. Cel: narzędzie dla rynku scoutów, nie tylko jednego operatora. Kalibracja ma być prosta, ale nie obiecywać rozpoznania dowolnego pisma bez walidacji. Kierunki A/S nadal następny etap po jakości OCR.
