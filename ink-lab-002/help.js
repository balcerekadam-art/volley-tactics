const helpTopics=[
 [tr('Przed meczem','Before the match'),
 tr('W Drużynie wpisz numery, nazwiska i pozycje. Zapisz kadrę, aby użyć jej w kolejnych meczach. W Nowym meczu wybierz skład, podaj przeciwnika i datę.',
 'Add jersey numbers, names and positions in Team. Save for future matches. In New match, select the roster, opponent and date.')],
 [tr('Zapis akcji','Recording a play'),
 tr('Pisz jeden kod w strefie zawodnika. W trybie Mecz rozpoznane kody liczą się od razu. Po ataku lub zagrywce przeciągnij kreskę z tej samej strefy przez siatkę do celu. W Szybkim zapisie wybierz numer i kod, potem dotknij strefy lub przeciągnij do celu.',
 'Write one code in the player’s zone. Match mode counts recognised codes immediately. After an attack or serve, draw from that zone across the net to the target. For Quick entry choose a number and code, then tap a zone or drag to a target.')],
 [tr('Wystawa czy zagrywka?','Set or serve?'),
 tr('10=S oznacza atak w grze po złej wystawie. 1+S to punkt mimo złej wystawy, a 1-S to błąd. S przed oceną oznacza zagrywkę, np. 1S+. Pisz S osobno, po znaku oceny.',
 '10=S keeps play alive after a poor set. 1+S scores despite a poor set, and 1-S is an error. S before the grade means serve, as in 1S+. Write the final S separately after the grade.')],
 [tr('Wynik i rotacja','Score and rotation'),
 tr('Włącz rotację, wybierz sześć numerów, strefę rozgrywającego i stronę zagrywającą. Zapisuj każdy wynik akcji przyciskiem +1. Po odzyskaniu zagrywki drużyna obraca się automatycznie. Dotknij R przy wyniku, aby zmienić skład lub poprawić ustawienie. Cofnij punkt przywraca ustawienie sprzed akcji.',
 'Enable rotations, select six players, the setter zone and serving team. Tap +1 for each rally winner. Your team rotates automatically when regaining serve. Tap R beside the score for substitutions or corrections. Undo point restores the pre-rally lineup.')],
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
