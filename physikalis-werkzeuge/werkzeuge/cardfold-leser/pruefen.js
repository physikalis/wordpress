// Prüffeld der Cardfold-Leser-Downloadseite: rechnet nur im Browser, überträgt nichts. GPL-3.0-or-later, (C) 2026 Physikalis (physikalis.de)
'use strict';
( () => {
	const kasten = document.querySelector( '.ph-cf-pruefen' );
	if ( ! kasten || ! window.crypto || ! crypto.subtle || typeof CardfoldPruefcode === 'undefined' ) { return; }
	const t = JSON.parse( kasten.dataset.texte ), soll = kasten.dataset.soll, sprache = kasten.dataset.sprache;
	const feld = kasten.querySelector( '.ph-cf-feld' ), eingabe = feld.querySelector( 'input' ), ausgabe = kasten.querySelector( '.ph-cf-ergebnis' );
	const neu = ( art, text, klasse ) => { const e = document.createElement( art ); if ( text !== undefined ) { e.textContent = text; } if ( klasse ) { e.className = klasse; } return e; };
	let lauf = 0;
	async function pruefe( datei ) {
		if ( ! datei ) { return; }
		const nr = ++lauf;
		ausgabe.replaceChildren( neu( 'p', t.rechnet ) );
		let teile;
		try {
			const summe = await CardfoldPruefcode.summe( datei ), code = await CardfoldPruefcode.ausSumme( summe );
			const gut = summe === soll; // Entscheidend ist die volle Prüfsumme, die Emojis sind für den Vergleich durch Menschen
			const liste = neu( 'ul', undefined, 'ph-cf-code wp-exclude-emoji' );
			for ( const c of code ) { const li = neu( 'li' ); li.append( neu( 'span', c.emoji ), c[ sprache ] ); liste.append( li ); }
			const zeile = neu( 'p', datei.name + ' · SHA-256 ' );
			zeile.append( neu( 'code', summe, 'ph-cf-hash' ) );
			teile = [ neu( 'p', gut ? t.gut : t.schlecht, 'ph-cf-urteil ' + ( gut ? 'ph-cf-gut' : 'ph-cf-schlecht' ) ), liste, zeile ];
			if ( ! gut ) { teile.push( neu( 'p', t.warum ) ); }
		} catch ( e ) { teile = [ neu( 'p', t.fehler, 'ph-cf-urteil ph-cf-schlecht' ) ]; }
		if ( nr === lauf ) { ausgabe.replaceChildren( ...teile ); }
	}
	feld.hidden = false;
	eingabe.addEventListener( 'change', () => { pruefe( eingabe.files[ 0 ] ); eingabe.value = ''; } );
	// Die ganze Seite nimmt Dateien an, sonst öffnet der Browser eine knapp daneben abgelegte Datei
	const mitDatei = ( e ) => e.dataTransfer && Array.from( e.dataTransfer.types ).includes( 'Files' );
	addEventListener( 'dragover', ( e ) => { if ( mitDatei( e ) ) { e.preventDefault(); feld.classList.add( 'ph-cf-drueber' ); } } );
	addEventListener( 'dragleave', ( e ) => { if ( ! e.relatedTarget ) { feld.classList.remove( 'ph-cf-drueber' ); } } );
	addEventListener( 'drop', ( e ) => { if ( mitDatei( e ) ) { e.preventDefault(); feld.classList.remove( 'ph-cf-drueber' ); pruefe( e.dataTransfer.files[ 0 ] ); } } );
} )();
