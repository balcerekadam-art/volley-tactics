# STATISTICAL ENGINE · wersja robocza 0.1
Oceny nie są jeszcze zatwierdzonym standardem użytkownika. Nie udają pełnego systemu Data Volley.

| Element | # | + | − lub / | = |
|---|---|---|---|---|
| Atak | punkt | piłka w grze po ataku | / punktowy blok rywala | błąd ataku |
| Zagrywka | as | trudna | łatwa | błąd |
| Przyjęcie | perfekcyjne | pozytywne | negatywne | błąd |
| Blok | punkt | wyblok | nieskuteczny kontakt | błąd |
| Obrona | doskonała | pozytywna | negatywna | błąd |

Rozegranie: Z4, Z3, Z2, Pipe, Z1, Z5, inne. Każda wystawa jest zapisywana ręcznie dla wybranego zawodnika. Brak automatycznego przypisania.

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
