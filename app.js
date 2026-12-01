// Forklar meg – enkel app uten byggesteg.
// Alle ord ligger i data/begreper.json.

const innhold = document.getElementById('innhold');
const sokefelt = document.getElementById('sok');
let data = { temaer: [], begreper: [] };

function esc(tekst) {
  return String(tekst).replace(/[&<>"']/g, (t) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[t]));
}

function finnTema(id) { return data.temaer.find((t) => t.id === id); }
function finnBegrep(id) { return data.begreper.find((b) => b.id === id); }
function sortert(liste) {
  return [...liste].sort((a, b) => a.ord.localeCompare(b.ord, 'nb'));
}

function ordliste(liste) {
  if (!liste.length) return '<p class="tom">Ingen ord funnet.</p>';
  return '<ul class="ordliste">' + liste.map((b) =>
    `<li><a href="#/ord/${esc(b.id)}"><strong>${esc(b.ord)}</strong><span>${esc(b.kort)}</span></a></li>`
  ).join('') + '</ul>';
}

function visForside() {
  document.title = 'Forklar meg';
  innhold.innerHTML = `
    <h1>Hva vil du lære?</h1>
    <ul class="temaer">
      ${data.temaer.map((t) => `
        <li><a class="tema" href="#/tema/${esc(t.id)}">
          <span class="ikon" aria-hidden="true">${esc(t.ikon)}</span>
          <strong>${esc(t.navn)}</strong>
          <span class="liten">${esc(t.kort)}</span>
        </a></li>`).join('')}
    </ul>
    <h2>Alle ord (${data.begreper.length})</h2>
    ${ordliste(sortert(data.begreper))}
  `;
}

function visTema(id) {
  const tema = finnTema(id);
  if (!tema) return visIkkeFunnet();
  document.title = `${tema.navn} – Forklar meg`;
  const liste = sortert(data.begreper.filter((b) => b.tema === id));
  innhold.innerHTML = `
    <a class="tilbake" href="#/">← Tilbake</a>
    <h1>${esc(tema.ikon)} ${esc(tema.navn)}</h1>
    ${ordliste(liste)}
  `;
}

function visBegrep(id) {
  const b = finnBegrep(id);
  if (!b) return visIkkeFunnet();
  const tema = finnTema(b.tema);
  document.title = `${b.ord} – Forklar meg`;
  const relaterte = (b.se_ogsa || []).map(finnBegrep).filter(Boolean);
  innhold.innerHTML = `
    <a class="tilbake" href="#/tema/${esc(b.tema)}">← ${tema ? esc(tema.navn) : 'Tilbake'}</a>
    <article class="begrep">
      <h1>${esc(b.ord)}</h1>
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

function visSok(q) {
  const n = normaliser(q);
  const treff = data.begreper.filter((b) =>
    normaliser(b.ord).includes(n) || normaliser(b.kort).includes(n)
  );
  // Ord som starter med søket kommer først
  treff.sort((a, b) =>
    (normaliser(b.ord).startsWith(n) - normaliser(a.ord).startsWith(n)) ||
    a.ord.localeCompare(b.ord, 'nb'));
  innhold.innerHTML = `<h1>Søk: «${esc(q)}»</h1>${ordliste(treff)}`;
}

function visIkkeFunnet() {
  innhold.innerHTML = '<h1>Fant ikke siden</h1><p><a href="#/">Gå til forsiden</a></p>';
}

function ruter() {
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  const deler = location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent);
  if (deler[0] === 'tema' && deler[1]) visTema(deler[1]);
  else if (deler[0] === 'ord' && deler[1]) visBegrep(deler[1]);
  else if (deler[0] === 'sok') visSok(deler.slice(1).join('/'));
  else visForside();
  window.scrollTo(0, 0);
}

sokefelt.addEventListener('input', () => {
  const q = sokefelt.value.trim();
  const ny = q ? '#/sok/' + encodeURIComponent(q) : '#/';
  history.replaceState(null, '', ny);
  q ? visSok(q) : visForside();
});
sokefelt.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') sokefelt.blur();
});

window.addEventListener('hashchange', () => {
  if (!location.hash.startsWith('#/sok/')) sokefelt.value = '';
  ruter();
});

fetch('data/begreper.json', { cache: 'no-cache' })
  .then((r) => r.json())
  .then((json) => {
    data = json;
    if (location.hash.startsWith('#/sok/')) {
      sokefelt.value = decodeURIComponent(location.hash.slice(6));
    }
    ruter();
  })
  .catch(() => {
    innhold.innerHTML = '<p>Kunne ikke laste ordene. Prøv igjen senere.</p>';
  });
