const helpTopics=[
 [tr('Przed meczem','Before the match'),
 tr('Wpisz nazwę zespołu, numery, nazwiska i pozycje. Skrót pojawi się na boisku i w tabelach. Zapisz kadrę, aby użyć jej w kolejnych meczach. W Nowym meczu wybierz zawodników na mecz, podaj przeciwnika i datę.',
 'Enter your team name, jersey numbers, names and positions. The short name appears on court and in tables. Save for future matches. In New match, select the roster, opponent and date.')],
 [tr('Zapis akcji','Recording a play'),
 tr('Pisz jeden kod w strefie zawodnika. W trybie Mecz rozpoznane kody liczą się od razu. Po ataku lub zagrywce przeciągnij kreskę z tej samej strefy przez siatkę do celu. W Szybkim zapisie wybierz numer i kod, potem dotknij strefy lub przeciągnij do celu.',
 'Write one code in the player’s zone. Match mode counts recognised codes immediately. After an attack or serve, draw from that zone across the net to the target. For Quick entry choose a number and code, then tap a zone or drag to a target.')],
 [tr('Błąd osobisty · 10E','Personal error · 10E'),
 tr('Napisz numer i dużą literę E, bez oceny. To strata punktu przypisana zawodnikowi. Błędy indywidualne to suma kodów E, bez błędów ataku i zagrywki. Przyznaj punkt przeciwnikowi przyciskiem +1.',
 'Write the number and a capital E without a grade. This records a point-losing error for the player. Individual errors total only E codes, separate from attack and serve errors. Award the other side the point with +1.')],
 [tr('Panel boczny i prezentacja','Sidebar and presentation'),
 tr('Wybierz Statystyki, Zawodnicy, Notatki lub Mapy. Aplikacja zapamięta widok. Filtry drużyny i seta obejmują również raport. Wybierz Prezentuj i przesuwaj slajdy palcem lub strzałkami.',
 'Choose Stats, Players, Notes or Maps. InkScout remembers your view. Side and set filters also apply to reports. Choose Present and swipe or use the arrows to change slides.')],
 [tr('Kontrola meczu','Match controls'),
 tr('Dotknij Korekta przy wyniku. Możesz poprawić wynik, ustawienie i numer całego bieżącego seta. Zapisane akcje pozostają w statystykach. Zakończ set blokuje boisko do wznowienia lub rozpoczęcia kolejnego seta.',
 'Tap Edit by the score to correct the score, lineup or number of the entire current set. Recorded rallies remain in the stats. End set locks the court until you reopen it or start another set.')],
 [tr('Wystawa czy zagrywka?','Set or serve?'),
 tr('10=S oznacza atak w grze po złej wystawie. 1+S to punkt mimo złej wystawy, a 1-S to błąd. S przed oceną oznacza zagrywkę, np. 1S+. Pisz S osobno, po znaku oceny.',
 '10=S keeps play alive after a poor set. 1+S scores despite a poor set, and 1-S is an error. S before the grade means serve, as in 1S+. Write the final S separately after the grade.')],
 [tr('Wynik i rotacja','Score and rotation'),
 tr('Włącz rotację, wybierz sześć numerów, strefę rozgrywającego i stronę zagrywającą. Zapisuj każdy wynik akcji przyciskiem +1. Po odzyskaniu zagrywki drużyna obraca się automatycznie. Dotknij koła, aby poprawić ustawienie. Przed setem ustaw szóstkę strzałkami w obu kierunkach i sprawdź strefę rozgrywającego.',
 'Enable rotations, select six players, the setter zone and serving team. Tap +1 for each rally winner. Your team rotates automatically when regaining serve. Tap the wheel to correct the lineup. Before each set use either arrow to rotate the six and check the setter’s zone.')],
 ['Libero',tr('Ustaw sześciu zawodników bez libero. Sprawdź propozycje z kadry lub wybierz libero i jednego albo dwóch zawodników do zastąpienia. Libero gra w Z5, Z6 i w Z1 przy przyjęciu. Białe pole z L pokazuje jego miejsce. Wymiany libero nie zwiększają licznika ZM.',
 'Set six regular starters. Check the roster suggestions or choose a libero and one or two players to cover. The libero plays in Z5, Z6 and Z1 on reception. A white L marks the libero. Replacements do not count as SUB.')],
 [tr('Przerwy i zmiany','Timeouts and substitutions'),tr('T zapisuje przerwę po wskazaniu drużyny. W ZM wybierz stronę i numery zawodników schodzącego i wchodzącego. Liczniki dotyczą bieżącego seta. Cofnij przy wyniku usuwa ostatnią czynność. Statystyki indywidualne obejmują też zawodników bez kontaktu z piłką.',
 'Tap TO and choose a team to record a timeout. For SUB, choose the team, outgoing player and substitute. Counts reset each set. Undo beside the score reverses the last action. The report includes players who played without a touch.')],
 [tr('Wpływ zawodnika na wynik','On-court performance'),tr('Bilans to różnica między liczbą akcji wygranych i przegranych przez drużynę, gdy zawodnik był na boisku. Wybierz set, by zobaczyć, kto był w wyjściowej szóstce i przy jakim wyniku weszli zmiennicy.',
 'Net is the team’s rallies won minus rallies lost with the player on court. Select a set to see its starting six and the score when each substitute entered.')],
 [tr('Korekty i raport','Corrections and report'),
 tr('Do sprawdzenia pokazuje wstępne i pominięte notatki. W Edytuj popraw kod lub cel. Filtry strony i seta dotyczą również raportu. Wynik i rotacje liczą się z przycisków +1. Porównując rotacje, sprawdź liczbę akcji N. W raporcie wybierz Pobierz PDF lub Drukuj.',
 'Review shows provisional and excluded notes. Edit the code or target to correct it. Side and set filters apply to the report. Score and rotations use the +1 buttons. Check rally counts (N) before comparing rotations. Select Download PDF or Print in the report.')],
 [tr('iPad i kopie zapasowe','iPad and backups'),
 tr('Przed meczem sprawdź stan offline w Ustawieniach. Bez rysika wyłącz Tylko rysik. Zapisz plik tworzy kopię meczu. W Drużynie pobierz profil z kadrą, językiem i wzorcami pisma. Kopie przechowuj w Plikach. Dane lokalne mogą zniknąć po wyczyszczeniu Safari.',
 'Check offline status in Settings before the match. Disable Stylus only to write with a finger. Save file backs up a match. Export your profile from Team for roster, language and handwriting samples. Keep backups in Files. Clearing Safari can erase local data.')]
];
for(const button of document.querySelectorAll('[data-help]'))button.onclick=()=>{
 $('helpContent').innerHTML=helpTopics.map(([title,text],i)=>'<section><h3>'+(i+1)+' · '+title+'</h3><p>'+text+'</p></section>').join('')+
  '<dl class="code-guide">'+document.querySelector('.code-guide').innerHTML+'</dl>';
 $('helpDialog').showModal();$('helpDialog').scrollTop=0;
};

$('credits').querySelector('summary').textContent=tr('Oprogramowanie open source i licencje','Open source software and licenses');
const notices=[
 ['fflate 0.8.4 · MIT','fflate/LICENSE'],
 ['millirec 0.3.0 · MIT','millirec/LICENSE'],
 [tr('Dane treningowe millirec','millirec training data'),'millirec/ATTRIBUTION.txt'],
 ['pdfmake 0.2.20 · MIT','pdf/LICENSE'],
 ['Roboto · Google · Apache 2.0','pdf/Roboto-LICENSE']
];
for(const [title,path] of notices){
 const entry=document.createElement('details');
 const label=document.createElement('summary');
 label.textContent=title;
 const body=document.createElement('pre');
 entry.append(label,body);
 entry.ontoggle=async()=>{
  if(!entry.open||entry.dataset.loaded)return;
  try{
   const result=await fetch(path);
   if(!result.ok)throw Error('notice');
   body.textContent=await result.text();
   entry.dataset.loaded='1';
  }catch{
   body.textContent=tr('Nie można otworzyć pliku.','Unable to open file.')+' '+path;
  }
 };
 $('credits').querySelector('div').append(entry);
}
