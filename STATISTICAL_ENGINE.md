# STATISTICAL ENGINE · wersja robocza 0.2
Oceny nie są jeszcze zatwierdzonym standardem użytkownika. Nie udają pełnego systemu Data Volley.

| Element | # | + | − lub / | = |
|---|---|---|---|---|
| Atak | punkt | piłka w grze po ataku | / punktowy blok rywala | błąd ataku |
| Zagrywka | as | trudna | łatwa | błąd |
| Przyjęcie | perfekcyjne | pozytywne | negatywne | błąd |
| Blok | punkt | wyblok | nieskuteczny kontakt | błąd |
| Obrona | doskonała | pozytywna | negatywna | błąd |

Rozegranie: Z4, Z3, Z2, Pipe, Z1, Z5, inne. 0.2: zarejestrowany atak automatycznie tworzy pochodny zapis dystrybucji dla jedynego aktywnego rozgrywającego (jeżeli nie jest atakującym), gdy znany jest start. Domyślny start to szacunek wg roli oraz linii: P przód Z4, tył Pipe; A przód Z2, tył Z1; Ś przód Z3; inne przypadki wymagają wskazania. Można poprawić start lub usunąć założone przypisanie. Bezpośrednio poprzedzająca ręczna wystawa tego R przy tym samym wyniku nie jest dublowana. Cofnięcie ataku usuwa również pochodną wystawę. Dane historyczne 0.1 nie są sztucznie uzupełniane. Kierunki własnego ataku i zagrywki są opcjonalne: początek, cel w strefach rywala lub aut. Brak celu nie oznacza autu. Statystyki rozkładu obejmują tylko zarejestrowane lub wnioskowane wystawy; nie są pełnym pomiarem wystaw.

## Wzory
- Próby: wszystkie zapisane kontakty danego elementu.
- Punkty zapisane = atak # + zagrywka # + blok #.
- Skuteczność ataku = 100 × atak # / próby ataku.
- Efektywność ataku = 100 × (atak # − atak / − atak =) / próby ataku.
- Przyjęcie perfekcyjne = 100 × przyjęcie # / próby przyjęcia.
- Przyjęcie pozytywne = 100 × (przyjęcie # + przyjęcie +) / próby przyjęcia.
- Rozkład rozegrania = 100 × wystawy w danym kierunku / wszystkie zarejestrowane wystawy.
- Jeśli mianownik jest zero: kreska, nie 0%.
- Wskaźniki drużyny liczone z sumy kontaktów, nie ze średniej procentów zawodników.
- Statystyka rywala nie wchodzi do statystyki naszej drużyny.

## Do ustalenia przed wersją 0.2
Dokładne kryteria jakości przyjęcia, zagrywki, obrony i wybloku. Czy rozróżniać blok bez dotknięcia piłki, błędy wymuszone oraz niewymuszone? Jak przypisywać blok podwójny? Wersja 0.1 zapisuje pojedynczego zawodnika. Czy rozkład rozegrania ma uwzględniać tempo, kombinacje i fazę? Nie wprowadzamy dodatkowych kliknięć bez zatwierdzenia ich wartości przez trenera.

## 0.3.1 · Blok grupowy
Próby i punkty zespołu liczymy raz na zdarzenie, niezależnie od 1–3 uczestników. Indywidualne oceny i punkty tylko dla przypisanego autora; opcja nieustalony pozostawia ocenę wyłącznie drużynie. Udział (w tym w bloku punktowym, wybloku, błędzie) jest odrębną statystyką i nie oznacza indywidualnej winy ani punktu. Skuteczność punktowa = liczba zdarzeń # / liczba zapisanych bloków danego rodzaju × 100. Współpraca: dokładny zestaw dwóch/trzech uczestników; potrójny nie jest trzema podwójnymi. Starsze bloki bez danych grupowych mają nieznany rozmiar, zachowują autora. Statystyki meczowe i sezonowe liczą wyłącznie zarejestrowane zdarzenia.

## 0.3.2 · Korekty
Dziennik przechowuje jedną pozycję na faktycznie zapisane zdarzenie; pochodne wystawy są liczone z ataku. Edycja oceny nie wpływa na wynik. Zmiana strony punktu/usunięcie zdarzenia przelicza wynik, rotację i kontekst późniejszych kontaktów z `seq`. Wartości historyczne sprzed korekty zachowane w recordedScore/recordedRotation; niespójny uczestnik oznaczony ostrzeżeniem, nie przypisujemy go automatycznie innemu graczowi. Stare kontakty bez `seq` zachowują poprzedni kontekst. Kosz wyłączony z agregacji.
