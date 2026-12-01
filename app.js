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
    boks.innerHTML = `<p class="antall">Alle ord (${ord.length})</p>${ordliste(sortert(ord))}`;
    return;
  }
  const n = normaliser(q);
  const treff = ord.filter((b) =>
    normaliser(b.ord).includes(n) || normaliser(b.kort).includes(n));
  // Ord som starter med søket kommer først
  treff.sort((a, b) =>
    (normaliser(b.ord).startsWith(n) - normaliser(a.ord).startsWith(n)) ||
    a.ord.localeCompare(b.ord, 'nb'));
  boks.innerHTML = `<p class="antall">${treff.length} treff</p>${ordliste(treff)}`;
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
      <h2>Oppgave</h2>
      <ul class="ordliste">${oppgaveLenke(`#/sorter/${esc(id)}`, '🗂️ Sorter ordene', 'Dra ordene til riktig kategori.')}</ul>` : ''}
    ${bildeSeksjon(bilder)}
    ${liste.length ? `${deler.length || bilder.length ? `<h2>${deler.length ? 'Flere ord' : 'Ord'}</h2>` : ''}${ordliste(liste)}` : ''}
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
    ${bildeSeksjon((del.bilder || []).map((b) => (data.bilder || []).find((x) => x.id === b)).filter(Boolean),
      delOrd(del).length >= 3 ? oppgaveLenke(`#/koble/${esc(temaId)}/${esc(delId)}`, '🔗 Koble ord til forklaring', 'Finn riktig forklaring til hvert ord.') : '')}
    ${del.ord ? `${del.bilder ? '<h2>Ord</h2>' : ''}${ordliste(del.ord.map(finnBegrep).filter(Boolean))}` : ''}
    ${(del.grupper || []).map((g) => `
      <section class="gruppe">
        <h2>${esc(g.navn)}</h2>
        ${ordliste(g.ord.map(finnBegrep).filter(Boolean))}
      </section>`).join('')}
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
      <h1>${esc(b.ord)}</h1>
      ${b.bilde ? `<div class="ordbilde"><img src="${esc(b.bilde)}" alt="Bilde: ${esc(b.ord)}"></div>` : ''}
      <p class="kortsvar">${esc(b.kort)}</p>
      <ul class="forklaring">${(b.forklaring || []).map((s) => `<li>${esc(s)}</li>`).join('')}</ul>
      ${b.eksempel ? `<p class="eksempel"><span class="etikett">Eksempel</span>${esc(b.eksempel)}</p>` : ''}
      ${'speechSynthesis' in window ? '<button class="lytt" type="button">🔊 Lytt</button>' : ''}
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

function visOppgave(id) {
  const b = (data.bilder || []).find((x) => x.id === id);
  if (!b) return visIkkeFunnet();
  document.title = `Oppgave: ${b.tittel} – Forklar meg`;
  const rekkefolge = stokk(b.punkter.map((_, i) => i));
  innhold.innerHTML = `
    <a class="tilbake" href="#/bilde/${esc(b.id)}">← ${esc(b.tittel)}</a>
    <h1>Dra ordene: ${esc(b.tittel)}</h1>
    <p class="hjelp">Dra et ord til riktig ring. Du kan også trykke på et ord og så på en ring.</p>
    <div class="bildeboks oppgave" style="aspect-ratio: ${b.bredde} / ${b.hoyde}; --forhold: ${b.bredde / b.hoyde}">
      <img src="${esc(b.fil)}" alt="${esc(b.alt || b.tittel)}" width="${b.bredde}" height="${b.hoyde}">
      ${b.punkter.map((p, i) => `
        <button type="button" class="mal" data-mal="${i}" style="left:${p.x}%;top:${p.y}%"
          aria-label="Tom ring ${i + 1}"><span class="merke"></span></button>`).join('')}
    </div>
    <div class="brett">
      <p class="status" aria-live="polite">0 av ${b.punkter.length} riktig</p>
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
    total: b.punkter.length,
    igjen: () => visOppgave(id),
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
function dragOgSlipp(boks, { total, igjen, finnMal, vedRiktig }) {
  const status = innhold.querySelector('.status');
  const brikker = innhold.querySelector('.brikker');
  let riktige = 0;
  let valgt = null;

  const oppdaterStatus = () => {
    if (riktige === total) {
      status.innerHTML = `🎉 Alle ${riktige} riktig! <button type="button" class="knapp" id="igjen">Prøv igjen</button>`;
      status.querySelector('#igjen').addEventListener('click', igjen);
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
  const ord = stokk([...new Set(delOrd(del))].map(finnBegrep).filter(Boolean)).slice(0, 6);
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

// Oppgave: sorter ordene i riktig del av temaet
function visSorter(temaId) {
  const tema = finnTema(temaId);
  if (!tema || !tema.deler) return visIkkeFunnet();
  document.title = `Sorter ordene: ${tema.navn} – Forklar meg`;
  const teller = {};
  tema.deler.forEach((d) => new Set(delOrd(d)).forEach((o) => { teller[o] = (teller[o] || 0) + 1; }));
  // Bare ord som hører til én del, to fra hver del
  const ord = stokk(tema.deler.flatMap((d) =>
    stokk([...new Set(delOrd(d))].filter((o) => teller[o] === 1).map(finnBegrep).filter(Boolean))
      .slice(0, 2).map((b) => ({ nokkel: d.id, tekst: b.ord }))));
  innhold.innerHTML = `
    ${oppgaveTopp(`<a class="tilbake" href="#/tema/${esc(temaId)}">← ${esc(tema.navn)}</a>`,
      'Sorter ordene', 'Dra hvert ord til riktig kategori. Du kan også trykke på et ord og så på en kategori.')}
    <ul class="sorter">${tema.deler.map((d, i) => `
      <li><button type="button" class="mal sortboks" data-mal="${esc(d.id)}">
        ${d.bilde ? `<img src="${esc(d.bilde)}" alt="">` : ''}
        <strong>${i + 1}. ${esc(d.navn)}</strong>
        <span class="lagt"></span>
      </button></li>`).join('')}</ul>
    ${brett(ord.length, ord)}
  `;
  document.body.classList.add('oppgavemodus');
  const boks = innhold.querySelector('.sorter');
  dragOgSlipp(boks, {
    total: ord.length,
    igjen: () => visSorter(temaId),
    finnMal: (x, y) => malUnder(boks, x, y),
    vedRiktig: (brikke, mal) => {
      const lapp = document.createElement('span');
      lapp.className = 'lapp';
      lapp.textContent = brikke.textContent;
      mal.querySelector('.lagt').appendChild(lapp);
      brikke.remove();
    },
  });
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
  document.body.classList.remove('oppgavemodus');
  document.getElementById('hero').hidden = true;
  document.body.classList.remove('forside');
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  const deler = location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent);
  if (deler[0] === 'koble' && deler[1] && deler[2]) visKoble(deler[1], deler[2]);
  else if (deler[0] === 'sorter' && deler[1]) visSorter(deler[1]);
  else if (deler[0] === 'tema' && deler[1] && deler[2]) visDel(deler[1], deler[2]);
  else if (deler[0] === 'tema' && deler[1]) visTema(deler[1]);
  else if (deler[0] === 'ord' && deler[1]) visBegrep(deler[1]);
  else if (deler[0] === 'bilde' && deler[1]) visBilde(deler[1]);
  else if (deler[0] === 'oppgave' && deler[1]) visOppgave(deler[1]);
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
