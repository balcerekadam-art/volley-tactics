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
