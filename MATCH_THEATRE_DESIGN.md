# MATCH THEATRE | Raport prezentacyjny
Status: koncepcja przyszłego modułu PRO REPORTS, 2026-12-16. Nie wdrożono.
## Cel
Automatyczna prezentacja pomeczowa na iPadzie, monitorze lub projektorze, bez ręcznego budowania slajdów. Jedna myśl na ekran, duże liczby, czytelne mapy, kolorystyka APoż (granat, czerwień, złoto, biel) oraz spójne kolory jakości kontaktu. Obsługa dotykiem, strzałkami, tryb pełnoekranowy. Alternatywny eksport PDF z jedną stroną 16:9 na slajd; zachować raport tabelaryczny jako odrębny widok.
## Proponowana kolejność ekranów
1. Wynik, sety, podsumowanie i kompletność danych.
2. Statystyki drużynowe: atak, zagrywka, przyjęcie, blok, obrona; próby, oceny i wskaźniki z jawnie określonym mianownikiem.
3. Atak: osobne mapy miejsc wykonania, kierunków, skuteczności, błędów; filtry set/zawodnik/drużyna.
4. Dystrybucja rozegrania: liczby i udziały ataków z poszczególnych stref jako przybliżenie, a nie pełny zapis wystaw; ewentualne przypisania rozgrywającego oznaczone jako obserwacja lub wniosek.
5. Zagrywka: kierunki, asy, błędy, skuteczność presji w granicach danych.
6. Przyjęcie: jakość, rozkład stref, ov osobno.
7. Blok i obrona: skuteczność, wybloki, współpraca blokujących, mapy dostępnych kontaktów.
8. Rotacje, przebieg wyniku, TO i SUB oraz wynik kolejnych wymian, jeśli chronologia i pokrycie danych na to pozwalają.
9. Indywidualne karty zawodników: kontakty według elementu, oceny, mocne strony i obszary pracy; filtry i możliwość pominięcia publicznego pokazywania kart indywidualnych.
10. Wnioski trenera: edytowalne cele treningowe, nie automatyczne oskarżanie zawodników.
## Zasady danych i UX
Źródło: wspólny silnik i zaakceptowane zdarzenia z Classic, Quick, Ink (po integracji), przyszłych metod. Nie duplikować zdarzeń. Nierozpoznane zapisy do weryfikacji, nie zaliczać do statystyk; oznaczać niepełne próbki, brak danych jako brak danych, a nie zero. Zachować surowe kody i odróżniać oceny zależne od elementu, w tym poorSet i ov. Kierunki tylko rzeczywiście zapisane, mapy z liczebnością i mianownikiem. Nie wnioskować przyczyn skuteczności TO/SUB z samej korelacji. Przy małych próbach nie formułować kategorycznych rankingów. Kolory zawsze uzupełnione symbolami i liczbami; nie opierać znaczenia tylko na barwie. Oddzielny widok TRENER (pełne dane) i ZAWODNICY (wybrane ekrany, konstruktywna informacja zwrotna), bez publikowania danych osobowych w repozytorium. Aktualizacja raportu po korekcie play-by-play. Nie zmieniać działającego panelu zapisu. Priorytet najpierw CODE ENGINE, VECTOR ENGINE i MATCH CONTROL, później integracja i raport prezentacyjny.
