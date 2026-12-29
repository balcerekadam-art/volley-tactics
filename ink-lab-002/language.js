const languageKey='volley-ink-lab-002:language';
let language='pl';
try{if(localStorage.getItem(languageKey)==='en')language='en';}catch{}
document.documentElement.lang=language;
const tr=(pl,en)=>language==='en'?en:pl;
// Translate static markup before user data is inserted. Keep position IDs in
// their original form so both languages read the same roster files.
const english={
 "Statystyki":"Stats", "Zawodnicy":"Players", "Notatki":"Notes", "Mapy":"Maps",
 "Wznów set":"Reopen set", "Set zakończony":"Set ended", "Prezentuj":"Present",
 "Poprzedni slajd":"Previous slide", "Następny slajd":"Next slide",
 "Przerwa":"Timeout",
 "Zmiana":"Substitution",
 "Schodzi":"Out",
 "Wchodzi":"In",
 "Zapisz zmianę":"Confirm substitution",
 "Ustawienia profilu":"Profile settings",
 "ZAPIS LOKALNY": "SAVED LOCALLY",
 "Start": "Home",
 "Zapisz plik": "Save file",
 "Raport trenera": "Coach report",
 "Ustawienia": "Settings",
 "Pomoc": "Help",
 "Boisko i wynik": "Court and score",
 "Drużyna +1": "Team +1",
 "Przeciwnik +1": "Opponent +1",
 "Cofnij punkt": "Undo point",
 "Nowy set": "New set",
 "Pismo": "Handwriting",
 "Szybki zapis": "Quick entry",
 "Tryb rozpoznawania": "Recognition mode",
 "Mecz": "Match",
 "Bezpieczny": "Safe",
 "Ręczny": "Manual",
 "Trening pisma": "Handwriting practice",
 "Kod w strefie · kreska przez siatkę": "Write in a zone · draw a line across the net",
 "Odczytaj teraz": "Read now",
 "Wzorzec kodu": "Code sample",
 "Wybierz znak lub kod": "Choose a character or code",
 "Napisz jedną próbkę w jednym polu, a następnie naciśnij ZAPISZ PRÓBKĘ.": "Write one sample in one zone, then tap SAVE SAMPLE.",
 "ZAPISZ PRÓBKĘ": "SAVE SAMPLE",
 "Odrzuć bieżącą próbkę": "Discard sample",
 "Numer": "Number",
 "Notatki · LIVE": "Live notes",
 "Włącz Mecz i przelicz pominięte": "Switch to Match and retry excluded notes",
 "Strona": "Side",
 "Obie": "Both",
 "Drużyna": "Team",
 "Przeciwnik": "Opponent",
 "Wszystkie": "All",
 "Do sprawdzenia": "Review",
 "Starsze notatki": "Older notes",
 "Popraw kilka": "Edit multiple",
 "Ponów odczyt": "Retry",
 "Jakość odczytu": "Recognition quality",
 "Porównanie pierwszego odczytu z ręcznie sprawdzonym kodem. Dla starszych notatek używamy ostatniej zapisanej podpowiedzi. Filtry drużyny i seta działają także tutaj.": "Compares first readings with manually verified codes. Older notes use the last suggestion. Team and set filters apply.",
 "Kody siatkarskie": "Code guide",
 "Kierunki ·": "Directions ·",
 "Statystyki na żywo": "Live statistics",
 "Drużynowe · wszystkie zapisane kontakty": "Team · all recorded contacts",
 "Strona · element": "Side · skill",
 "pkt": "pts",
 "bł. A/S": "A/S errors",
 "Zła wyst.": "Poor set",
 "pkt bloku bez autora": "Uncredited block points",
 "Indywidualne": "Players",
 "Strona · # · element": "Side · # · skill",
 "Blok grupowy: udział każdego, punkt tylko ustalonego autora. N zawodnika przy bloku oznacza udział.": "Group blocks count towards each player’s N. Only the credited blocker receives the point.",
 "Rozkład ataków (przybliżenie rozegrania)": "Attack distribution (estimated set distribution)",
 "Statystyki obejmują również wpisy wstępne. Niepełna próba; wynik niezależny. Minus przy R/D/B nie oznacza automatycznie straty punktu.": "Includes provisional entries. Score is tracked separately. A minus for R/D/B does not automatically mean a lost rally.",
 "Ustawienia i kalibracja": "Settings and calibration",
 "Wprowadź numery meczowe, aby zawęzić podpowiedzi. Jeśli kod się nie odczyta, wpisz go w notatce i zapisz. Program zapamięta poprawiony pojedynczy kod jako wzorzec Twojego pisma.": "Enter jersey numbers to narrow suggestions. Edit and save a misread note to teach the app your handwriting for that code.",
 "Numery drużyny": "Team numbers",
 "Numery przeciwnika": "Opponent numbers",
 "Zapisz numery": "Save numbers",
 "Tylko rysik": "Stylus only",
 "Wejście": "Input",
 "Przerwa przed przeniesieniem": "Recognition delay",
 "Ręcznie": "Manual",
 "Kalibracja": "Calibration",
 "Mecz · zapis kodów": "Match · record codes",
 "NAUKA · cały kod": "TRAIN · full code",
 "INK PROFILE · biblioteka wzorców i test jakości": "INK PROFILE · samples and quality test",
 "Sprawdź, czy etykieta odpowiada kształtowi pisma. Usuń tylko błędne wzorce; notatki i statystyki pozostają bez zmian. Test porównuje każdy wzorzec z pozostałymi, nie z samym sobą.": "Check sample labels and remove incorrect samples. Notes and stats are preserved. The test compares each sample with all the others.",
 "Wzorce": "Samples",
 "Znaki": "Characters",
 "Kody": "Codes",
 "TEST JAKOŚCI": "TEST QUALITY",
 "Pokaż więcej próbek": "Show more samples",
 "Eksport JSON": "Export JSON",
 "CSV zdarzeń": "Event CSV",
 "Diagnostyka rysika": "Stylus diagnostics",
 "Eksport diagnostyki wejścia": "Export input diagnostics",
 "Test rysika": "Stylus test",
 "Wyczyść wyuczone wzorce": "Clear handwriting samples",
 "Popraw kilka notatek": "Edit multiple notes",
 "Zamknij": "Close",
 "Zaznacz tylko zapisy tego samego kodu. Każdy zachowa swoją strefę, kierunek i wynik.": "Select notes with the same code. Each retains its zone, direction and score.",
 "Wspólny kod": "Shared code",
 "np. 13+": "e.g. 13+",
 "Zapisz i ucz": "Save and learn",
 "Mecze": "Matches",
 "Wróć do gry →": "Back to match →",
 "＋ Nowy mecz": "＋ New match",
 "Wznów grę →": "Resume →",
 "Moja drużyna": "My Team",
 "Moja drużyna +1": "My Team +1",
 "Skrót (opcjonalnie)": "Short name (optional)",
 "Nazwa w tym meczu": "Name for this match",
 "Zapisz nazwę": "Save name",
 "Otwórz z pliku": "Open file",
 "Wczytaj kopię meczu JSON": "Import a JSON match backup",
 "＋ Dodaj zawodnika": "＋ Add player",
 "Nazwa drużyny": "Team name",
 "Imię i nazwisko": "Full name",
 "Pozycja": "Position",
 "Zapisz drużynę": "Save team",
 "Zapisz i pobierz profil ↓": "Save and export profile ↓",
 "Wczytaj profil ↑": "Import profile ↑",
 "Profil zawiera kadrę, pozycje, ustawienia i wzorce pisma. Mecze zapisuj osobno.": "A profile includes your roster, positions, settings and handwriting samples. Save match files separately.",
 "Nowy mecz": "New match",
 "Edytuj drużynę": "Edit team",
 "Nasza drużyna": "Your team",
 "Przeciwnik *": "Opponent *",
 "Nazwa zespołu": "Team name",
 "Nasza kadra · numery *": "Your player numbers *",
 "Kadra przeciwnika · opcjonalnie": "Opponent numbers · optional",
 "Data meczu *": "Match date *",
 "Rozpocznij mecz": "Start match",
 "* wymagane · numery oddziel przecinkiem lub spacją": "* required · separate numbers with commas or spaces",
 "Ostatnie mecze": "Recent matches",
 "Wszystkie →": "All →",
 "Kosz": "Trash",
 "Zapisz plik ↓ → Zachowaj w Plikach → wybierz iCloud Drive lub inny dysk. Import JSON tworzy osobną kopię meczu.": "Save file ↓ → Save to Files → choose iCloud Drive or another drive. Importing JSON creates a separate match.",
 "Anuluj": "Cancel",
 "Pobierz PDF": "Download PDF",
 "Drukuj": "Print",
 "Rozgrywający": "Setter",
 "Przyjmujący": "Outside hitter",
 "Środkowy": "Middle blocker",
 "Atakujący": "Opposite",
 "Uniwersalny": "Utility"
};
function positionLabel(role){
 return language==='en'&&Object.hasOwn(english,role)?english[role]:role;
}
if(language==='en'){
 const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
 while(walker.nextNode()){
  const node=walker.currentNode, value=node.data.trim();
  if(Object.hasOwn(english,value))node.data=node.data.replace(value,english[value]);
 }
 for(const element of document.querySelectorAll('[title],[placeholder],[aria-label]')){
  for(const key of ['title','placeholder','aria-label']){
   const value=element.getAttribute(key);
   if(Object.hasOwn(english,value))element.setAttribute(key,english[value]);
  }
 }
}
for(const button of document.querySelectorAll('[data-lang]')){
 button.textContent=tr('EN','PL');
 button.setAttribute('aria-label',tr('English','Polski'));
 button.onclick=()=>{
  if(active||!save())return;
  // Preserve unsaved setup fields and current filters across the locale reload.
  const page=['team','new','home','archive'].find(p=>!$(p+'Page').hidden);
  const fields=page==='team'||page==='new'?Array.from($(page+'Page').querySelectorAll('input:not([type=file]),select'),el=>el.type==='checkbox'?el.checked:el.value):[];
  const state={page:$('matchDialog').open?page:'court',fields,rows:$('playerList').childElementCount,
   quick:!$('quick').hidden,number:$('number').value,suffix:quickSuffix,filter:reportFilter()};
  sessionStorage.setItem(languageKey,JSON.stringify(state));
  localStorage.setItem(languageKey,tr('en','pl'));
  location.reload();
 };
}
function restoreLanguagePage(){
 const state=JSON.parse(sessionStorage.getItem(languageKey)||'null');
 if(!state)return;
 sessionStorage.removeItem(languageKey);
 if(state.page==='court'){
  if(state.quick){$('number').value=state.number;quickSuffix=state.suffix;switchMode(true);}
  $('sideFilter').value=state.filter.side||'';
  $('setFilter').value=state.filter.set||'';
  renderReport();
  return;
 }
 showPage(state.page);
 if(state.page==='team'){
  $('playerList').replaceChildren();
  for(let i=0;i<state.rows;i++)addPlayer();
 }
 if(!state.fields.length)return;
 const apply=()=>$(state.page+'Page').querySelectorAll('input:not([type=file]),select').forEach((el,i)=>{
  if(el.type==='checkbox'){el.checked=state.fields[i];if(el.classList.contains("enabled"))el.onchange();}
  else el.value=state.fields[i];
 });
 apply();
 if(state.page==='new'){
  renderLineup();
  apply();
  $('initialRotation').querySelector('.enabled').onchange();
 }
}
