# Ink Scout 004.2

Uruchom aplikację przez HTTP lub HTTPS z katalogu głównego. Pierwsze otwarcie prowadzi do formularza meczu. Wpisz nazwę przeciwnika, datę i numery własnej kadry. Kadra rywala jest opcjonalna. Przycisk **Mecze** otwiera listę i formularz kolejnego meczu. Własne numery są wstępnie wypełnione.

Każdy mecz ma osobny wynik, sety, kadry i notatki. Profil pisma jest wspólny dla meczów w tej przeglądarce. Eksport JSON obejmuje bieżący mecz i profil. Automatyczna akceptacja przy wysokiej zgodności jest domyślnie aktywna w nowych meczach. Wymaga kadry danej strony. Kody z modelu są zatwierdzane przy zgodnych odczytach. Ustawienie można zmienić w Ustawieniach.

[Instrukcja zapisu](ink-lab-002/README.md) · [Wersja klasyczna](classic.html)

## Dokumentacja wersji klasycznej

# VOLLEY:TACTICS · PROTOTYPE 0.1

Pierwszy prototyp aplikacji dla trenera siatkówki. Interfejs po polsku, duże przyciski, układ poziomy. Urządzenie docelowe: iPad Air 5. Bez bibliotek zewnętrznych i bez serwera danych.

## Uruchomienie

**Komputer:** otwórz `classic.html` w przeglądarce. Aplikacja jest samodzielna (CSS i JavaScript w jednym pliku). Jeśli przeglądarka blokuje zapis lokalny dla plików, użyj serwera HTTP lub GitHub Pages.

**iPad:** opublikuj pliki w repozytorium GitHub Pages, otwórz adres HTTPS w Safari, wybierz Udostępnij → Dodaj do ekranu początkowego. Po pierwszym pełnym załadowaniu przez internet aplikacja powinna korzystać z pamięci offline; koniecznie sprawdź to w trybie samolotowym przed meczem. Nie zakładaj, że otwarcie HTML przez aplikację Pliki uruchomi JavaScript.

## Pierwszy test

1. Zostaw przykładową kadrę, sprawdź ustawienie i kliknij ROZPOCZNIJ MECZ.
2. Wybierz zawodnika na boisku, następnie przycisk oceny kontaktu. Nie trzeba zatwierdzać zapisu.
3. Wynik zmieniaj przyciskami +/−. Zmiana prawa do zagrywki na naszą drużynę powoduje rotację.
4. Zapisz kilka akcji i wejdź do Raportu. Wybierz drużynę lub zawodnika, cały mecz lub set.
5. Wyeksportuj kopię JSON. Przycisk DRUKUJ / PDF korzysta z systemowej funkcji drukowania, a nie osobnego generatora PDF. Na iPadzie użyj opcji zapisu/udostępnienia PDF w systemowym oknie drukowania.
6. Odśwież stronę; sprawdź, czy mecz został przywrócony.

## GitHub Pages

Utwórz puste repozytorium `volley-tactics`. Wgraj zawartość tego katalogu (nie sam ZIP) do katalogu głównego repozytorium. W Settings → Pages wybierz Deploy from a branch, gałąź main i katalog / (root). Otwórz adres podany przez GitHub po wdrożeniu. Nie publikuj kopii JSON lub CSV z rzeczywistymi danymi zawodników. Dostępność Pages dla prywatnych repozytoriów zależy od planu GitHub.

## Pliki i testy

- `classic.html`: gotowa aplikacja.
- `src/engine.js`: reguły meczu, zapis i obliczenia statystyczne.
- `src/app.js`: interfejs i eksport; `src/style.css`: wygląd.
- `build.py`: generuje samodzielny classic.html z plików źródłowych (`python build.py`).
- `manifest.webmanifest`, `sw.js`, ikony: instalacja i mechanizm offline (HTTPS).
- `PROJECT_BIBLE.md`: uzgodnione wymagania i ograniczenia prototypu.
- `STATISTICAL_ENGINE.md`: robocze definicje ocen.
- `node --test tests/engine.test.js`: 9 testów jednostkowych, wszystkie zaliczone w środowisku Node 22.
- `tests/browser_test.py`: plan automatycznego testu Chromium (wymaga Playwright i lokalnego serwera na porcie 8765). Nie został ukończony: polityka środowiska blokuje nawigację przeglądarki do plików i localhost. Przed użyciem na meczu wymagany test na rzeczywistym iPadzie.

**Ważne:** to prototyp, nie zatwierdzony program meczowy. Przechowuje jeden mecz. Przed rozpoczęciem nowego zapisz niezależną kopię JSON. Czyszczenie danych Safari może usunąć mecz; kopia JSON jest niezbędna. Wczytanie kopii jest dostępne w górnym menu; zastąpienie istniejącego meczu wymaga potwierdzenia. Nie ma jeszcze pełnego archiwum, kontroli wszystkich przepisów, własnych map ataku i zagrywki ani zweryfikowanego PDF na iPadOS.

## Aktualizacja 0.2
Atak automatycznie podpowiada kierunek wystawy na podstawie roli i linii, nie samej strefy rotacyjnej. Po ataku lub zagrywce można jednym kliknięciem dodać cel (strefy rywala / aut), opcjonalnie poprawić start. Nie trzeba uzupełniać kierunku, aby zapisać kontakt. Raporty pokazują mapy, trasy i liczbę nieuzupełnionych kontaktów. Zachowano dotychczasowe dane lokalne. Przed aktualizacją zalecana kopia JSON. Po publikacji zamknij i ponownie uruchom PWA online; zweryfikuj napis PROTOTYPE 0.2.

## Aktualizacja 0.3 · Team Manager
Drużyny → Nowa drużyna → dodaj zawodników → Zapisz drużynę. Następnie Nowy mecz na karcie drużyny, wybierz kadrę (× usuwa tylko z danego meczu) i ustawienie. Zmiany w stałej kadrze nie modyfikują historycznych raportów. Raport → Zakończ mecz zapisuje ostatni set i przenosi mecz do archiwum. Rozpoczęcie następnego meczu bez zakończenia poprzedniego zachowuje go jako przerwany. Statystyki drużyny sumują kontakty z zakończonych meczów (opcjonalnie przerwanych), filtr dat i pozycji. Kopia zapisuje całą bazę JSON; wczytanie pełnej kopii zastępuje bazę po potwierdzeniu. Poprzedni klucz lokalny 0.2 zachowany. Archiwalne raporty tylko do odczytu. Dane osobowe nie są wysyłane do GitHuba. Przed aktualizacją i regularnie podczas sezonu wykonuj kopię poza aplikacją.

## 0.3.1 · Block Engine
Wybierz zawodnika i ocenę bloku, następnie dotknij numerów partnerów (opcjonalnie). Zmień autora oceny lub wybierz Nieustalony. Nie trzeba zatwierdzać. Zapis wyniku pozostaje ręczny. Raport pokazuje liczebność i współpracę oraz udział indywidualny; starsze bloki mają nieznaną liczebność. Kopia bazy przed aktualizacją zalecana.

## 0.3.2 · Match Editor
Archiwum → Usuń przenosi mecz do kosza. Kosz → Przywróć lub Usuń trwale. Raport / stopka meczu → PLAY-BY-PLAY, także z karty archiwum. Wybierz set, filtr i Edytuj lub Usuń. Zmiana oceny nie zmienia tablicy wyników, korekta punktu przelicza ustawienie i późniejsze kontakty z numerem kolejności. Starsze kontakty i punkty nie mają wspólnej chronologii. Korekty zmiany/libero są walidowane. Wykonaj kopię przed edycją. Eksperyment VOICE SCOUT odłożony (Project Bible).

## 0.4.0 · Dynamic Court / Quick Scout
Drużyny → Formacje: wybierz R1–R6 lub S1–S6, ustaw kropki i zapisz każdą formację. Domyślne schematy orientacyjne. Mecz automatycznie pokazuje przyjęcie lub naszą zagrywkę, a panel Quick Scout łączy numer z oceną. Kierunek i blok grupowy opcjonalne. Przycisk Klasyczny przywraca poprzedni panel. Wynik nadal ręczny. Auto Score i Code Engine odłożone do kolejnych etapów. Wykonaj kopię przed aktualizacją.
