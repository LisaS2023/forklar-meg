// Forklar meg – enkel app uten byggesteg.
// Alle ord ligger i data/begreper.json.

const innhold = document.getElementById('innhold');
let data = { temaer: [], begreper: [] };

function esc(tekst) {
  return String(tekst).replace(/[&<>"']/g, (t) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[t]));
}

function finnTema(id) { return data.temaer.find((t) => t.id === id); }
// Et merke kan ha "id" når teksten på bildet ikke er lik ordet (f.eks. «pumper blod» → hjertet)
function ordForPunkt(p) { return (p.id && finnBegrep(p.id)) || finnOrd(p.ord); }
function finnOrd(ord) { return data.begreper.find((b) => b.ord.toLowerCase() === ord.toLowerCase()); }
function finnBegrep(id) { return data.begreper.find((b) => b.id === id); }
function sortert(liste) {
  return [...liste].sort((a, b) => a.ord.localeCompare(b.ord, 'nb'));
}

function ordliste(liste) {
  if (!liste.length) return '<p class="tom">Ingen ord funnet.</p>';
  return '<ul class="ordliste">' + liste.map((b) =>
    `<li><a href="#/ord/${esc(b.id)}"${b.bilde ? ' class="med-bilde"' : ''}>
      ${b.bilde ? `<img class="miniatyr" src="${esc(b.bilde)}" alt="" loading="lazy">` : ''}
      <span class="tekst"><strong>${esc(b.ord)}</strong><span>${esc(b.kort)}</span></span></a></li>`
  ).join('') + '</ul>';
}

// Hero øverst: forsiden (tema = null) eller et tema med "hero" i dataene
function visHero(tema) {
  const hero = document.getElementById('hero');
  const h = tema && tema.hero;
  hero.querySelector('h1').textContent = h ? tema.navn : 'Forklar meg';
  hero.querySelector('p').textContent = h ? h.tekst : 'Lær ord og begreper til ulike tema';
  hero.querySelector('.hero-bilde').setAttribute('aria-label', h ? h.alt : 'To elever ser i et atlas sammen.');
  hero.classList.toggle('temahero', !!h);
  hero.style.setProperty('--hero-mobil', h ? `url("${h.mobil}")` : '');
  hero.style.setProperty('--hero-bred', h ? `url("${h.bred}")` : '');
  if (!h) { hero.style.removeProperty('--hero-mobil'); hero.style.removeProperty('--hero-bred'); }
  hero.hidden = false;
}

function visForside(q = '') {
  document.title = 'Forklar meg';
  visHero(null);
  document.body.classList.add('forside');
  innhold.innerHTML = `
    <h2 class="forside-tittel">Hva vil du lære?</h2>
    <ul class="temaer">
      ${data.temaer.map((t) => `
        <li>${t.kommer_snart ? `<div class="tema snart" aria-disabled="true">` : `<a class="tema" href="#/tema/${esc(t.id)}">`}
          ${t.bilde
            ? `<img class="temabilde" src="${esc(t.bilde)}" alt="" loading="lazy">`
            : `<span class="ikon" aria-hidden="true">${esc(t.ikon)}</span>`}
          <strong>${esc(t.navn)}</strong>
          <span class="liten">${esc(t.kort)}</span>
          ${t.kommer_snart ? '<span class="snartmerke">Kommer snart</span></div>' : '</a>'}</li>`).join('')}
    </ul>
    <h2 id="ordtittel">Finn et ord</h2>
    <label class="sok">
      <span class="skjult">Søk etter et ord</span>
      <input id="sok" type="search" placeholder="🔍 Søk etter et ord …" autocomplete="off" enterkeyhint="search">
    </label>
    <div id="treff"></div>
  `;
  const felt = document.getElementById('sok');
  felt.value = q;
  visTreff(q);
  felt.addEventListener('input', () => {
    const verdi = felt.value.trim();
    history.replaceState(null, '', verdi ? '#/sok/' + encodeURIComponent(verdi) : '#/');
    visTreff(verdi);
  });
  felt.addEventListener('keydown', (e) => { if (e.key === 'Enter') felt.blur(); });
}

// Ord fra temaer som ikke er klare ennå («kommer snart»), vises ikke i søket
function synligeOrd() {
  const skjult = new Set(data.temaer.filter((t) => t.kommer_snart).map((t) => t.id));
  return data.begreper.filter((b) => !skjult.has(b.tema));
}

function visTreff(q) {
  const boks = document.getElementById('treff');
  const ord = synligeOrd();
  if (!q) {
    boks.innerHTML = `<p class="antall">Skriv et ord for å søke blant ${ord.length} ord.</p>`;
    return;
  }
  const n = normaliser(q);
  const treff = ord.filter((b) =>
    normaliser(b.ord).includes(n) || normaliser(b.kort).includes(n));
  // Ord som starter med søket kommer først
  treff.sort((a, b) =>
    (normaliser(b.ord).startsWith(n) - normaliser(a.ord).startsWith(n)) ||
    a.ord.localeCompare(b.ord, 'nb'));
  boks.innerHTML = treff.length
    ? `<p class="antall">${treff.length} treff</p>${ordliste(treff)}`
    : `<p class="antall">Fant ingen ord. Prøv et annet ord.</p>`;
}

function visTema(id) {
  const tema = finnTema(id);
  if (!tema) return visIkkeFunnet();
  document.title = `${tema.navn} – Forklar meg`;
  if (tema.kommer_snart) {
    innhold.innerHTML = `<a class="tilbake" href="#/">← Tilbake</a><h1>${esc(tema.navn)}</h1><p>Dette temaet kommer snart.</p>`;
    return;
  }
  const deler = tema.deler || [];
  const iGruppe = new Set(deler.flatMap(delOrd));
  const iDel = new Set(deler.flatMap((d) => d.bilder || []));
  const liste = sortert(data.begreper.filter((b) => b.tema === id && !iGruppe.has(b.id)));
  const bilder = (data.bilder || []).filter((b) => b.tema === id && !iDel.has(b.id));
  if (tema.hero) visHero(tema);
  innhold.innerHTML = `
    <a class="tilbake" href="#/">← Tilbake</a>
    ${tema.hero ? '' : `<h1>${esc(tema.ikon)} ${esc(tema.navn)}</h1>`}
    ${deler.length ? `<ul class="deler">${deler.map((d, i) => `
      <li><a class="del" href="#/tema/${esc(id)}/${esc(d.id)}">
        <span class="delnr">${i + 1}</span>
        <span class="deltekst"><strong>${esc(d.navn)}</strong><small>${esc(d.kort)}</small></span>
        ${d.bilde ? `<img class="delbilde" src="${esc(d.bilde)}" alt="" loading="lazy">` : ''}
      </a></li>`).join('')}</ul>
      ${(tema.tidslinje || []).length ? `<h2>Tidslinje</h2>
      <ul class="ordliste">${oppgaveLenke(`#/tidslinje/${esc(id)}`, '📅 Se tidslinja', 'Viktige år i historien, fra først til sist.')}${oppgaveLenke(`#/tidsoppgave/${esc(id)}`, '⏳ Hva skjedde først?', 'Sett hendelsene i riktig rekkefølge.')}</ul>` : ''}
      ${(tema.sammenhenger || []).length ? `<h2>Slik henger det sammen</h2>
      <ul class="sammenhenger">${tema.sammenhenger.map((sh) => `
        <li><a href="#/sammenheng/${esc(id)}/${esc(sh.id)}">
          <span class="sh-bilder">${sh.steg.slice(0, 3).map((st) => `<img src="${esc(finnBegrep(st.ord[0]).bilde)}" alt="" loading="lazy">`).join('<span aria-hidden="true">→</span>')}</span>
          <strong>${esc(sh.tittel)}</strong><small>${esc(sh.kort)}</small>
        </a></li>`).join('')}</ul>` : ''}
      <h2>Spill</h2>
      <ul class="ordliste">${oppgaveLenke(`#/spill/${esc(id)}`, '🎮 Ordhopp', 'Et spill: hopp opp i blokka med riktig ord.')}</ul>` : ''}
    ${bildeSeksjon(bilder)}
    ${liste.length ? `${deler.length || bilder.length ? `<h2>${deler.length ? esc(tema.flere_navn || 'Flere ord') : 'Ord'}</h2>` : ''}${ordliste(liste)}` : ''}
  `;
}

function visDel(temaId, delId) {
  const tema = finnTema(temaId);
  const del = tema && (tema.deler || []).find((d) => d.id === delId);
  if (!del) return visIkkeFunnet();
  const nr = tema.deler.indexOf(del) + 1;
  document.title = `${del.navn} – Forklar meg`;
  innhold.innerHTML = `
    <a class="tilbake" href="#/tema/${esc(temaId)}">← ${esc(tema.navn)}</a>
    <h1>${nr}. ${esc(del.navn)}</h1>
    <p class="ingress">${esc(del.kort)}</p>
    ${del.ord ? `<h2>Ord</h2>${ordliste(del.ord.map(finnBegrep).filter(Boolean))}` : ''}
    ${(del.grupper || []).map((g) => `
      <section class="gruppe">
        <h2>${esc(g.navn)}</h2>
        ${ordliste(g.ord.map(finnBegrep).filter(Boolean))}
      </section>`).join('')}
    ${bildeSeksjon((del.bilder || []).map((b) => (data.bilder || []).find((x) => x.id === b)).filter(Boolean),
      (delOrd(del).length >= 3 ? oppgaveLenke(`#/koble/${esc(temaId)}/${esc(delId)}`, '🔗 Koble ord til forklaring', 'Finn riktig forklaring til hvert ord.') : '') +
      (del.retninger ? oppgaveLenke(`#/retning/${esc(temaId)}/${esc(delId)}`, '🧭 Hvor ligger det?', 'Se på kartet. Svar med nord, sør, øst eller vest.') : ''))}
  `;
}

function delOrd(d) {
  return [...(d.ord || []), ...(d.grupper || []).flatMap((g) => g.ord)];
}

// Finn delen et bilde hører til, så tilbake-lenker går riktig sted
function delForBilde(b) {
  const tema = finnTema(b.tema);
  const del = (tema?.deler || []).find((d) => (d.bilder || []).includes(b.id));
  return del ? { href: `#/tema/${b.tema}/${del.id}`, navn: del.navn } : { href: `#/tema/${b.tema}`, navn: tema ? tema.navn : 'Tilbake' };
}

function oppgaveLenke(href, tittel, tekst) {
  return `<li><a href="${href}"><span class="tekst"><strong>${tittel}</strong><span>${esc(tekst)}</span></span></a></li>`;
}

function bildeSeksjon(bilder, ekstra = '') {
  if (!bilder.length) return ekstra ? `<h2>Oppgaver</h2><ul class="ordliste">${ekstra}</ul>` : '';
  return `<h2>Bilder</h2><ul class="bildeliste">${bilder.map((b) => `
      <li><a href="#/bilde/${esc(b.id)}">
        <img src="${esc(b.fil)}" alt="" loading="lazy">
        <span>${esc(b.tittel)}<small>${b.punkter.length} ord</small></span>
      </a></li>`).join('')}</ul>
    <h2>Oppgaver</h2>
    <ul class="ordliste">${bilder.map((b) => `
      <li><a href="#/oppgave/${esc(b.id)}"><span class="tekst"><strong>✋ Dra ordene: ${esc(b.tittel)}</strong>
        <span>Dra hvert ord til riktig sted på bildet.</span></span></a></li>`).join('')}${ekstra}</ul>`;
}

let forrigeHash = '';

// Tilbake til der eleven kom fra (forsiden, et tema, en del eller et søk)
function tilbakeLenke(b, tema) {
  const bm = forrigeHash.match(/^#\/bilde\/([^/]+)$/);
  if (bm) {
    const bilde = (data.bilder || []).find((x) => x.id === bm[1]);
    if (bilde) return `<a class="tilbake" href="${esc(forrigeHash)}">← ${esc(bilde.tittel)}</a>`;
  }
  const m = forrigeHash.match(/^#\/tema\/([^/]+)\/([^/]+)$/);
  if (m) {
    const del = (finnTema(m[1])?.deler || []).find((d) => d.id === m[2]);
    if (del) return `<a class="tilbake" href="${esc(forrigeHash)}">← ${esc(del.navn)}</a>`;
  }
  if (forrigeHash === '#/' || forrigeHash === '' || forrigeHash.startsWith('#/sok/')) {
    if (forrigeHash) return `<a class="tilbake" href="${esc(forrigeHash)}">← Forsiden</a>`;
  }
  return `<a class="tilbake" href="#/tema/${esc(b.tema)}">← ${tema ? esc(tema.navn) : 'Tilbake'}</a>`;
}

function visBegrep(id) {
  const b = finnBegrep(id);
  if (!b) return visIkkeFunnet();
  const tema = finnTema(b.tema);
  document.title = `${b.ord} – Forklar meg`;
  const relaterte = (b.se_ogsa || []).map(finnBegrep).filter(Boolean);
  innhold.innerHTML = `
    ${tilbakeLenke(b, tema)}
    <article class="begrep">
      <div class="ordtopp">
        <h1>${esc(b.ord)}</h1>
        ${'speechSynthesis' in window ? '<button class="lytt" type="button">🔊 Lytt</button>' : ''}
      </div>
      <p class="kortsvar">${esc(b.kort)}</p>
      ${b.bilde ? `<div class="ordbilde"><img src="${esc(b.bilde)}" alt="Bilde: ${esc(b.ord)}"></div>` : ''}
      <ul class="forklaring">${(b.forklaring || []).map((s) => `<li>${esc(s)}</li>`).join('')}</ul>
      ${b.eksempel ? `<p class="eksempel"><span class="etikett">Eksempel</span>${esc(b.eksempel)}</p>` : ''}
    </article>
    ${relaterte.length ? `<h2>Se også</h2><ul class="knapper">${relaterte.map((r) =>
      `<li><a href="#/ord/${esc(r.id)}">${esc(r.ord)}</a></li>`).join('')}</ul>` : ''}
  `;
  const knapp = innhold.querySelector('.lytt');
  if (knapp) knapp.addEventListener('click', () => les(b));
}

function visBilde(id) {
  const b = (data.bilder || []).find((x) => x.id === id);
  if (!b) return visIkkeFunnet();
  const tema = finnTema(b.tema);
  document.title = `${b.tittel} – Forklar meg`;
  innhold.innerHTML = `
    <a class="tilbake" href="${esc(delForBilde(b).href)}">← ${esc(delForBilde(b).navn)}</a>
    <h1>${esc(b.tittel)}</h1>
    <p class="hjelp">Trykk på et tall eller et ord.</p>
    <div class="bildeboks" style="aspect-ratio: ${b.bredde} / ${b.hoyde}">
      <img src="${esc(b.fil)}" alt="${esc(b.alt || b.tittel)}" width="${b.bredde}" height="${b.hoyde}">
      ${b.punkter.map((p, i) => `
        <button type="button" class="punkt" data-i="${i}" style="left:${p.x}%;top:${p.y}%"
          aria-label="${i + 1}: ${esc(p.ord)}">${i + 1}<span class="merke">${esc(p.ord)}</span></button>`).join('')}
    </div>
    <label class="ovebryter"><input type="checkbox" id="ove"> Øv: skjul ordene</label>
    <p><a class="knapp" href="#/oppgave/${esc(b.id)}">✋ Oppgave: dra ordene til bildet</a></p>
    <ol class="merkeliste">
      ${b.punkter.map((p, i) => `
        <li><button type="button" data-i="${i}">
          <span class="nr">${i + 1}</span>
          <span class="ordtekst"><strong>${esc(p.ord)}</strong>${p.form ? `<small>${esc(p.form)}</small>` : ''}</span>
        </button>${ordForPunkt(p) ? `<a class="lesmer" href="#/ord/${esc(ordForPunkt(p).id)}">Les mer →</a>` : ''}</li>`).join('')}
    </ol>
  `;
  const velg = (i) => {
    innhold.querySelectorAll('[data-i]').forEach((el) =>
      el.classList.toggle('aktiv', el.dataset.i === String(i)));
    innhold.querySelector(`.merkeliste [data-i="${i}"]`).classList.add('vist');
    si(b.punkter[i].ord);
  };
  innhold.querySelectorAll('[data-i]').forEach((el) =>
    el.addEventListener('click', () => velg(el.dataset.i)));
  innhold.querySelector('#ove').addEventListener('change', (e) => {
    innhold.querySelector('.merkeliste').classList.toggle('ovemodus', e.target.checked);
    innhold.querySelectorAll('.vist').forEach((el) => el.classList.remove('vist'));
  });
}

function stokk(liste) {
  const a = [...liste];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Store bilder deles i runder med høyst 6 ord, så hver oppgave blir kort
function runder(antall, maks = 6) {
  const n = Math.ceil(antall / maks); const str = Math.ceil(antall / n);
  return Array.from({ length: n }, (_, r) => Array.from({ length: Math.min(str, antall - r * str) }, (_, i) => r * str + i));
}

function visOppgave(id, runde = 1) {
  const b = (data.bilder || []).find((x) => x.id === id);
  if (!b) return visIkkeFunnet();
  document.title = `Oppgave: ${b.tittel} – Forklar meg`;
  const alleRunder = runder(b.punkter.length);
  runde = Math.min(Math.max(1, Number(runde) || 1), alleRunder.length);
  const iRunde = alleRunder[runde - 1];
  const rekkefolge = stokk([...iRunde]);
  innhold.innerHTML = `
    <a class="tilbake" href="#/bilde/${esc(b.id)}">← ${esc(b.tittel)}</a>
    <h1>Dra ordene: ${esc(b.tittel)}</h1>
    <p class="hjelp">${alleRunder.length > 1 ? `<strong>Runde ${runde} av ${alleRunder.length}.</strong> ` : ''}Dra et ord til riktig ring. Du kan også trykke på et ord og så på en ring.</p>
    <div class="bildeboks oppgave" style="aspect-ratio: ${b.bredde} / ${b.hoyde}; --forhold: ${b.bredde / b.hoyde}">
      <img src="${esc(b.fil)}" alt="${esc(b.alt || b.tittel)}" width="${b.bredde}" height="${b.hoyde}">
      ${iRunde.map((i) => { const p = b.punkter[i]; return `
        <button type="button" class="mal" data-mal="${i}" style="left:${p.x}%;top:${p.y}%"
          aria-label="Tom ring"><span class="merke"></span></button>`; }).join('')}
    </div>
    <div class="brett">
      <p class="status" aria-live="polite">0 av ${iRunde.length} riktig</p>
      <div class="brikker">
        ${rekkefolge.map((i) => `<button type="button" class="brikke" data-ord="${i}">${esc(b.punkter[i].ord)}</button>`).join('')}
      </div>
    </div>
  `;
  document.body.classList.add('oppgavemodus');
  const boks = innhold.querySelector('.bildeboks');
  requestAnimationFrame(() => {
    if (window.innerHeight < 900) window.scrollTo(0, boks.getBoundingClientRect().top + window.scrollY - 8);
  });
  dragOgSlipp(boks, {
    total: iRunde.length,
    igjen: () => visOppgave(id),
    neste: runde < alleRunder.length ? { tekst: `Runde ${runde + 1} →`, fn: () => { location.hash = `#/oppgave/${id}/${runde + 1}`; } } : null,
    finnMal: (x, y) => {
      let best = null; let bestAvstand = 40;
      boks.querySelectorAll('.mal:not(.riktig)').forEach((m) => {
        const r = m.getBoundingClientRect();
        const d = Math.hypot(r.left + r.width / 2 - x, r.top + r.height / 2 - y);
        if (d < bestAvstand) { best = m; bestAvstand = d; }
      });
      return best;
    },
    vedRiktig: (brikke, mal) => {
      mal.classList.add('riktig');
      mal.querySelector('.merke').textContent = brikke.textContent;
      mal.setAttribute('aria-label', brikke.textContent);
      brikke.remove();
    },
  });
}

// Felles motor for dra-og-slipp (og trykk-og-trykk) i alle oppgaver.
// boks: området med målene (.mal). Brikkene ligger i .brikker i .brett.
function dragOgSlipp(boks, { total, igjen, finnMal, vedRiktig, neste }) {
  const status = innhold.querySelector('.status');
  const brikker = innhold.querySelector('.brikker');
  let riktige = 0;
  let valgt = null;

  const oppdaterStatus = () => {
    if (riktige === total) {
      status.innerHTML = neste
        ? `🎉 Alle ${riktige} riktig! <button type="button" class="knapp" id="neste">${esc(neste.tekst)}</button>`
        : `🎉 Alle ${riktige} riktig! <button type="button" class="knapp" id="igjen">Prøv igjen</button>`;
      if (neste) status.querySelector('#neste').addEventListener('click', neste.fn);
      else status.querySelector('#igjen').addEventListener('click', igjen);
    } else {
      status.textContent = `${riktige} av ${total} riktig`;
    }
  };

  const provSlipp = (brikke, mal) => {
    if (!mal) return false;
    if (mal.dataset.mal === brikke.dataset.ord) {
      vedRiktig(brikke, mal);
      riktige++;
      si(brikke.textContent);
      oppdaterStatus();
      return true;
    }
    mal.classList.add('feil');
    brikke.classList.add('feil');
    setTimeout(() => { mal.classList.remove('feil'); brikke.classList.remove('feil'); }, 500);
    return false;
  };

  const velgBrikke = (brikke) => {
    if (valgt) valgt.classList.remove('valgt');
    valgt = valgt === brikke ? null : brikke;
    if (valgt) valgt.classList.add('valgt');
    boks.classList.toggle('venter', !!valgt);
  };

  boks.querySelectorAll('.mal').forEach((mal) => mal.addEventListener('click', () => {
    if (!valgt || mal.classList.contains('riktig')) return;
    const b2 = valgt; velgBrikke(valgt);
    provSlipp(b2, mal);
  }));

  brikker.querySelectorAll('.brikke').forEach((brikke) => {
    let start = null; let kopi = null;
    brikke.addEventListener('pointerdown', (e) => {
      if (e.button > 0) return;
      start = { x: e.clientX, y: e.clientY };
      brikke.setPointerCapture(e.pointerId);
    });
    brikke.addEventListener('pointermove', (e) => {
      if (!start) return;
      if (!kopi && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 6) {
        kopi = brikke.cloneNode(true);
        kopi.classList.add('drar');
        document.body.appendChild(kopi);
        brikke.classList.add('borte');
      }
      if (kopi) {
        // Rull siden hvis fingeren er nær toppen eller bunnen av bildet
        const tray = innhold.querySelector('.brett').getBoundingClientRect().top;
        if (e.clientY < 60) window.scrollBy(0, -12);
        else if (e.clientY > tray - 30 && e.clientY < tray) window.scrollBy(0, 12);
        kopi.style.left = e.clientX + 'px';
        kopi.style.top = e.clientY + 'px';
        boks.querySelectorAll('.mal').forEach((m) => m.classList.remove('over'));
        const m = finnMal(e.clientX, e.clientY);
        if (m) m.classList.add('over');
      }
    });
    const slutt = (e, avbrutt) => {
      if (!start) return;
      if (kopi) {
        kopi.remove(); kopi = null;
        brikke.classList.remove('borte');
        boks.querySelectorAll('.mal').forEach((m) => m.classList.remove('over'));
        if (!avbrutt) {
          if (valgt) velgBrikke(valgt);
          provSlipp(brikke, finnMal(e.clientX, e.clientY));
        }
      } else if (!avbrutt) {
        velgBrikke(brikke);
      }
      start = null;
    };
    brikke.addEventListener('pointerup', (e) => slutt(e, false));
    brikke.addEventListener('pointercancel', (e) => slutt(e, true));
  });
}

// Finn målet (et kort/en boks) som fingeren er over
function malUnder(boks, x, y) {
  return [...boks.querySelectorAll('.mal:not(.riktig)')].find((m) => {
    const r = m.getBoundingClientRect();
    return x >= r.left - 8 && x <= r.right + 8 && y >= r.top - 8 && y <= r.bottom + 8;
  }) || null;
}

function oppgaveTopp(tilbake, tittel, hjelp) {
  return `${tilbake}<h1>${esc(tittel)}</h1><p class="hjelp">${esc(hjelp)}</p>`;
}

function brett(antall, ord) {
  return `<div class="brett">
      <p class="status" aria-live="polite">0 av ${antall} riktig</p>
      <div class="brikker">${ord.map((o) => `<button type="button" class="brikke" data-ord="${esc(o.nokkel)}">${esc(o.tekst)}</button>`).join('')}</div>
    </div>`;
}

// Oppgave: koble ord til forklaring (i en del av et tema)
function visKoble(temaId, delId) {
  const tema = finnTema(temaId);
  const del = tema && (tema.deler || []).find((d) => d.id === delId);
  if (!del) return visIkkeFunnet();
  document.title = `Koble ord: ${del.navn} – Forklar meg`;
  const ord = stokk([...new Set(delOrd(del))].map(finnBegrep).filter(Boolean)).slice(0, 5);
  const kort = stokk([...ord]);
  innhold.innerHTML = `
    ${oppgaveTopp(`<a class="tilbake" href="#/tema/${esc(temaId)}/${esc(delId)}">← ${esc(del.navn)}</a>`,
      'Koble ord til forklaring', 'Dra hvert ord til riktig forklaring. Du kan også trykke på et ord og så på en forklaring.')}
    <ul class="koble">${kort.map((b) => `
      <li><button type="button" class="mal koblekort" data-mal="${esc(b.id)}">
        <span class="luke">?</span><span class="forkl">${esc(b.kort)}</span>
      </button></li>`).join('')}</ul>
    ${brett(ord.length, ord.map((b) => ({ nokkel: b.id, tekst: b.ord })))}
  `;
  document.body.classList.add('oppgavemodus');
  const boks = innhold.querySelector('.koble');
  dragOgSlipp(boks, {
    total: ord.length,
    igjen: () => visKoble(temaId, delId),
    finnMal: (x, y) => malUnder(boks, x, y),
    vedRiktig: (brikke, mal) => {
      mal.classList.add('riktig');
      mal.querySelector('.luke').textContent = brikke.textContent;
      brikke.remove();
    },
  });
}

// «Slik henger det sammen»: en kort bildeserie, ett steg om gangen,
// og til slutt en oppgave der eleven setter stegene i riktig rekkefølge.
function visSammenheng(temaId, shId, steg = 0) {
  const tema = finnTema(temaId);
  const sh = tema && (tema.sammenhenger || []).find((x) => x.id === shId);
  if (!sh) return visIkkeFunnet();
  document.title = `${sh.tittel} – Forklar meg`;
  const n = sh.steg.length;
  if (steg >= n) return visRekkefolge(temaId, sh);
  const st = sh.steg[steg];
  const hoved = finnBegrep(st.ord[0]);
  const lenker = st.ord.map(finnBegrep).filter(Boolean);
  innhold.innerHTML = `
    <a class="tilbake" href="#/tema/${esc(temaId)}">← ${esc(tema.navn)}</a>
    <h1>${esc(sh.tittel)}</h1>
    <div class="steg-prikker" aria-label="Steg ${steg + 1} av ${n}">${sh.steg.map((_, i) => `<span class="${i < steg ? 'ferdig' : i === steg ? 'naa' : ''}"></span>`).join('')}<span class="${'mal-prikk'}">✓</span></div>
    <article class="stegkort">
      <p class="stegnr">Steg ${steg + 1} av ${n}</p>
      <div class="ordbilde"><img src="${esc(hoved.bilde)}" alt="Bilde: ${esc(hoved.ord)}"></div>
      <p class="stegtekst">${esc(st.tekst)}</p>
      ${'speechSynthesis' in window ? '<button class="lytt" type="button">🔊 Lytt</button>' : ''}
      <p class="stegord">${lenker.map((b) => `<a href="#/ord/${esc(b.id)}">${esc(b.ord)}</a>`).join(' ')}</p>
    </article>
    <div class="stegknapper">
      ${steg > 0 ? '<button type="button" class="knapp sekundar" id="forrige">← Tilbake</button>' : '<span></span>'}
      <button type="button" class="knapp" id="neste">${steg < n - 1 ? 'Neste →' : 'Test deg selv →'}</button>
    </div>
  `;
  const lytt = innhold.querySelector('.lytt');
  if (lytt) lytt.addEventListener('click', () => si(st.tekst));
  innhold.querySelector('#neste').addEventListener('click', () => { visSammenheng(temaId, shId, steg + 1); window.scrollTo(0, 0); });
  const f = innhold.querySelector('#forrige');
  if (f) f.addEventListener('click', () => { visSammenheng(temaId, shId, steg - 1); window.scrollTo(0, 0); });
}

function visRekkefolge(temaId, sh) {
  const n = sh.steg.length;
  const blandet = stokk(sh.steg.map((_, i) => i));
  innhold.innerHTML = `
    <a class="tilbake" href="#/tema/${esc(temaId)}">← ${esc(finnTema(temaId).navn)}</a>
    <h1>Riktig rekkefølge</h1>
    <p class="hjelp">Trykk på bildene i riktig rekkefølge. Hva skjer først?</p>
    <ol class="rekke-svar">${sh.steg.map((_, i) => `<li data-plass="${i}"><span>${i + 1}</span></li>`).join('')}</ol>
    <ul class="rekke-valg">${blandet.map((i) => {
      const b = finnBegrep(sh.steg[i].ord[0]);
      return `<li><button type="button" data-i="${i}"><img src="${esc(b.bilde)}" alt=""><span>${esc(b.ord)}</span></button></li>`;
    }).join('')}</ul>
    <p class="status" aria-live="polite">0 av ${n} riktig</p>
  `;
  let neste = 0;
  const status = innhold.querySelector('.status');
  innhold.querySelectorAll('.rekke-valg button').forEach((k) => k.addEventListener('click', () => {
    const i = Number(k.dataset.i);
    if (i !== neste) {
      k.classList.add('feil'); setTimeout(() => k.classList.remove('feil'), 500);
      return;
    }
    const plass = innhold.querySelector(`.rekke-svar li[data-plass="${i}"]`);
    plass.innerHTML = `<img src="${esc(finnBegrep(sh.steg[i].ord[0]).bilde)}" alt=""><small>${esc(sh.steg[i].tekst)}</small>`;
    plass.classList.add('riktig');
    k.parentElement.remove();
    si(finnBegrep(sh.steg[i].ord[0]).ord);
    neste++;
    if (neste === n) {
      status.innerHTML = `🎉 Riktig rekkefølge! <button type="button" class="knapp" id="igjen">Se serien igjen</button>`;
      status.querySelector('#igjen').addEventListener('click', () => { visSammenheng(temaId, sh.id, 0); window.scrollTo(0, 0); });
    } else status.textContent = `${neste} av ${n} riktig`;
  }));
}

// Oppgave: retninger. Eleven ser et kart og svarer nord, sør, øst eller vest.
const RETNING = { nord: { navn: 'nord', pil: '↑', tips: 'Nord er opp på kartet.' }, ost: { navn: 'øst', pil: '→', tips: 'Øst er til høyre på kartet.' },
  sor: { navn: 'sør', pil: '↓', tips: 'Sør er ned på kartet.' }, vest: { navn: 'vest', pil: '←', tips: 'Vest er til venstre på kartet.' } };

function visRetning(temaId, delId, nr = 0, liste = null, riktige = 0) {
  const tema = finnTema(temaId);
  const del = tema && (tema.deler || []).find((d) => d.id === delId);
  if (!del || !del.retninger) return visIkkeFunnet();
  document.title = `Hvor ligger det? – Forklar meg`;
  liste = liste || stokk(del.retninger).slice(0, 5);
  const tilbake = `<a class="tilbake" href="#/tema/${esc(temaId)}/${esc(delId)}">← ${esc(del.navn)}</a>`;
  const prikker = `<div class="steg-prikker" aria-label="Spørsmål ${Math.min(nr + 1, liste.length)} av ${liste.length}">${liste.map((_, i) =>
    `<span class="${i < nr ? 'ferdig' : i === nr ? 'naa' : ''}"></span>`).join('')}</div>`;
  if (nr >= liste.length) {
    innhold.innerHTML = `${tilbake}<h1>Hvor ligger det?</h1>${prikker}
      <p class="ferdigmelding">🎉 Ferdig! Du fikk ${riktige} av ${liste.length} riktig på første forsøk.</p>
      <p><button type="button" class="knapp" id="igjen">Prøv nye spørsmål</button></p>`;
    innhold.querySelector('#igjen').addEventListener('click', () => visRetning(temaId, delId));
    return;
  }
  const sp = liste[nr];
  const kart = (data.bilder || []).find((b) => b.id === sp.bilde);
  const [foer, etter] = sp.tekst.split('___');
  const knapp = (r) => `<button type="button" class="r-${r}" data-r="${r}"><span aria-hidden="true">${RETNING[r].pil}</span>${RETNING[r].navn}</button>`;
  innhold.innerHTML = `${tilbake}<h1>Hvor ligger det?</h1>${prikker}
    ${kart ? `<div class="retning-kart"><img src="${esc(kart.fil)}" alt="${esc(kart.alt || kart.tittel)}"></div>` : ''}
    <p class="retning-tekst">${esc(foer)}<span class="luke">?</span>${esc(etter)}</p>
    <div class="kompassvalg">${knapp('nord')}${knapp('vest')}<span class="midt" aria-hidden="true">🧭</span>${knapp('ost')}${knapp('sor')}</div>
    <p class="status" aria-live="polite">Trykk på riktig retning.</p>`;
  const status = innhold.querySelector('.status');
  let forsoek = 0;
  innhold.querySelectorAll('.kompassvalg button').forEach((k) => k.addEventListener('click', () => {
    if (innhold.querySelector('.kompassvalg.ferdig')) return;
    const r = k.dataset.r;
    if (r !== sp.svar) {
      forsoek++;
      k.classList.add('feil'); setTimeout(() => k.classList.remove('feil'), 500);
      status.textContent = `Ikke riktig. ${RETNING[r].tips} Prøv igjen.`;
      return;
    }
    if (forsoek === 0) riktige++;
    k.classList.add('riktig');
    innhold.querySelector('.kompassvalg').classList.add('ferdig');
    const luke = innhold.querySelector('.retning-tekst .luke');
    luke.textContent = RETNING[r].navn; luke.classList.add('riktig');
    si(sp.tekst.replace('___', RETNING[r].navn));
    status.innerHTML = `✅ Riktig! <button type="button" class="knapp" id="neste">${nr + 1 < liste.length ? 'Neste →' : 'Se resultat'}</button>`;
    status.querySelector('#neste').addEventListener('click', () => { visRetning(temaId, delId, nr + 1, liste, riktige); window.scrollTo(0, 0); });
  }));
}

// Tidslinje: viktige hendelser (tema.tidslinje: {ar, vis, tekst, ord}), fra først til sist
function tidsliste(temaId) {
  const tema = finnTema(temaId);
  return tema && (tema.tidslinje || []).length ? [...tema.tidslinje].sort((a, b) => a.ar - b.ar) : null;
}

function visTidslinje(temaId) {
  const liste = tidsliste(temaId);
  if (!liste) return visIkkeFunnet();
  const tema = finnTema(temaId);
  document.title = `Tidslinje: ${tema.navn} – Forklar meg`;
  innhold.innerHTML = `
    <a class="tilbake" href="#/tema/${esc(temaId)}">← ${esc(tema.navn)}</a>
    <h1>Tidslinje</h1>
    <p class="hjelp">Det som skjedde først, står øverst. Trykk på en hendelse for å lære ordet.</p>
    <ol class="tidslinje">${liste.map((h) => {
      const b = finnBegrep(h.ord);
      return `<li><span class="aar">${esc(h.vis)}</span>
        <a class="hendelse" href="#/ord/${esc(h.ord)}">${b && b.bilde ? `<img src="${esc(b.bilde)}" alt="" loading="lazy">` : ''}
          <span><strong>${esc(h.tekst)}</strong>${b ? `<small>${esc(b.ord)}</small>` : ''}</span></a></li>`;
    }).join('')}</ol>
    <p><a class="knapp" href="#/tidsoppgave/${esc(temaId)}">⏳ Test deg selv: hva skjedde først?</a></p>
  `;
}

// Oppgave: 5 tilfeldige hendelser. Eleven trykker på den som skjedde først, så den neste osv.
function visTidsoppgave(temaId) {
  const alle = tidsliste(temaId);
  if (!alle) return visIkkeFunnet();
  const tema = finnTema(temaId);
  document.title = `Hva skjedde først? – Forklar meg`;
  const utvalg = stokk(alle).slice(0, 5).sort((a, b) => a.ar - b.ar);
  const n = utvalg.length;
  const bilde = (h) => { const b = finnBegrep(h.ord); return b && b.bilde ? `<img src="${esc(b.bilde)}" alt="">` : ''; };
  innhold.innerHTML = `
    <a class="tilbake" href="#/tema/${esc(temaId)}">← ${esc(tema.navn)}</a>
    <h1>Hva skjedde først?</h1>
    <p class="hjelp">Trykk på hendelsene i riktig rekkefølge. Start med det som skjedde først.</p>
    <ol class="rekke-svar tid-svar">${utvalg.map((_, i) => `<li data-plass="${i}"><span>${i + 1}</span></li>`).join('')}</ol>
    <ul class="rekke-valg tid-valg">${stokk(utvalg.map((_, i) => i)).map((i) =>
      `<li><button type="button" data-i="${i}">${bilde(utvalg[i])}<span>${esc(utvalg[i].tekst)}</span></button></li>`).join('')}</ul>
    <p class="status" aria-live="polite">Hva skjedde først?</p>
  `;
  let neste = 0; let feil = 0;
  const status = innhold.querySelector('.status');
  innhold.querySelectorAll('.tid-valg button').forEach((k) => k.addEventListener('click', () => {
    const i = Number(k.dataset.i);
    if (i !== neste) {
      feil++;
      k.classList.add('feil'); setTimeout(() => k.classList.remove('feil'), 500);
      status.textContent = 'Nei, det skjedde senere. Prøv en annen.';
      return;
    }
    const h = utvalg[i];
    const plass = innhold.querySelector(`.tid-svar li[data-plass="${i}"]`);
    plass.innerHTML = `<span class="aar">${esc(h.vis)}</span>${bilde(h)}<small>${esc(h.tekst)}</small>`;
    plass.classList.add('riktig');
    k.parentElement.remove();
    si(`${h.vis}. ${h.tekst}`);
    neste++;
    if (neste === n) {
      status.innerHTML = `🎉 Riktig rekkefølge!${feil ? '' : ' Ingen feil!'} <button type="button" class="knapp" id="igjen">Nye hendelser</button>`;
      status.querySelector('#igjen').addEventListener('click', () => { visTidsoppgave(temaId); window.scrollTo(0, 0); });
    } else status.textContent = `✅ Riktig! Hva skjedde etterpå?`;
  }));
}

function si(tekst) {
  if (!('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  const ytring = new SpeechSynthesisUtterance(tekst);
  ytring.lang = 'nb-NO';
  ytring.rate = 0.85;
  const stemme = speechSynthesis.getVoices().find((v) => /^(nb|no|nn)/i.test(v.lang));
  if (stemme) ytring.voice = stemme;
  speechSynthesis.speak(ytring);
}

function les(b) {
  speechSynthesis.cancel();
  const tekst = [b.ord, b.kort, ...(b.forklaring || []), b.eksempel || ''].join('. ');
  const ytring = new SpeechSynthesisUtterance(tekst);
  ytring.lang = 'nb-NO';
  ytring.rate = 0.85;
  const stemme = speechSynthesis.getVoices().find((v) => /^(nb|no|nn)/i.test(v.lang));
  if (stemme) ytring.voice = stemme;
  speechSynthesis.speak(ytring);
}

function normaliser(t) { return t.toLowerCase().trim(); }

function visIkkeFunnet() {
  innhold.innerHTML = '<h1>Fant ikke siden</h1><p><a href="#/">Gå til forsiden</a></p>';
}

function ruter() {
  if (stoppSpill) stoppSpill();
  document.body.classList.remove('oppgavemodus');
  document.getElementById('hero').hidden = true;
  document.body.classList.remove('forside');
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  const deler = location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent);
  if (deler[0] === 'koble' && deler[1] && deler[2]) visKoble(deler[1], deler[2]);
  else if (deler[0] === 'spill' && deler[1]) visSpill(deler[1]);
  else if (deler[0] === 'tema' && deler[1] && deler[2]) visDel(deler[1], deler[2]);
  else if (deler[0] === 'tema' && deler[1]) visTema(deler[1]);
  else if (deler[0] === 'ord' && deler[1]) visBegrep(deler[1]);
  else if (deler[0] === 'bilde' && deler[1]) visBilde(deler[1]);
  else if (deler[0] === 'oppgave' && deler[1]) visOppgave(deler[1], deler[2]);
  else if (deler[0] === 'sammenheng' && deler[1] && deler[2]) visSammenheng(deler[1], deler[2]);
  else if (deler[0] === 'retning' && deler[1] && deler[2]) visRetning(deler[1], deler[2]);
  else if (deler[0] === 'tidslinje' && deler[1]) visTidslinje(deler[1]);
  else if (deler[0] === 'tidsoppgave' && deler[1]) visTidsoppgave(deler[1]);
  else if (deler[0] === 'sok') {
    visForside(deler.slice(1).join('/'));
    return; // behold plassen på siden
  }
  else visForside();
  window.scrollTo(0, 0);
}

window.addEventListener('hashchange', (e) => {
  const gammel = new URL(e.oldURL).hash;
  // Husk siste liste-side, ikke et annet ord
  if (!gammel.startsWith('#/ord/')) forrigeHash = gammel || '#/';
  ruter();
});

fetch('data/begreper.json', { cache: 'no-cache' })
  .then((r) => r.json())
  .then((json) => {
    data = json;
    ruter();
  })
  .catch(() => {
    innhold.innerHTML = '<p>Kunne ikke laste ordene. Prøv igjen senere.</p>';
  });
