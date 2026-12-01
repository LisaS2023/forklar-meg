// Ordhopp: et enkelt hoppespill for å øve på ordene i et tema.
// Figuren løper mot høyre. Over hver port henger tre blokker med ord.
// Hopp opp i blokka med riktig ord, så åpner porten seg.

let stoppSpill = null;

function visSpill(temaId) {
  const tema = finnTema(temaId);
  if (!tema) return visIkkeFunnet();
  document.title = `Ordhopp: ${tema.navn} – Forklar meg`;
  const alleOrd = data.begreper.filter((b) => b.tema === temaId);
  const ANTALL = Math.min(10, alleOrd.length);

  innhold.innerHTML = `
    <a class="tilbake" href="#/tema/${esc(temaId)}">← ${esc(tema.navn)}</a>
    <h1>Ordhopp</h1>
    <p class="hjelp">Se på bildet eller les forklaringen. Hopp opp i blokka med riktig ord.</p>
    <div class="spill">
      <canvas width="800" height="450" aria-label="Spill: hopp opp i blokka med riktig ord"></canvas>
      <div class="spill-melding" hidden></div>
    </div>
    <div class="spill-knapper">
      <button type="button" class="sk" data-k="venstre" aria-label="Gå til venstre">◀</button>
      <button type="button" class="sk" data-k="hoyre" aria-label="Gå til høyre">▶</button>
      <button type="button" class="sk hopp" data-k="hopp" aria-label="Hopp">Hopp ⤒</button>
    </div>
    <p class="hjelp pc-hjelp">På PC: piltastene ← → for å gå, og mellomrom eller ↑ for å hoppe.</p>
  `;
  document.body.classList.add('oppgavemodus');

  const lerret = innhold.querySelector('canvas');
  const ctx = lerret.getContext('2d');
  const melding = innhold.querySelector('.spill-melding');
  const W = 800; const H = 450; const BAKKE = 390;

  // Bilder
  const last = (src) => { const i = new Image(); i.src = src; return i; };
  const figur = last('bilder/ord/bevegelse.webp');

  // Spørsmål: annenhver gang bilde og forklaring
  const sporsmal = stokk([...alleOrd]).slice(0, ANTALL).map((b, i) => {
    const andre = stokk(alleOrd.filter((x) => x.id !== b.id)).slice(0, 2);
    const valg = stokk([b, ...andre]);
    const medBilde = b.bilde && i % 2 === 0;
    return { b, valg, medBilde, bilde: medBilde ? last(b.bilde) : null };
  });

  // Banen: én stasjon (tre blokker og en port) per spørsmål
  const START = 520; const AVSTAND = 900;
  const stasjoner = sporsmal.map((s, i) => {
    const x0 = START + i * AVSTAND;
    return {
      ...s,
      blokker: s.valg.map((b, j) => ({ x: x0 + j * 210, y: BAKKE - 175, w: 170, h: 54, ord: b.ord, riktig: b.id === s.b.id, rist: 0, feil: false })),
      port: x0 + 3 * 210 + 30,
      apen: false,
    };
  });
  const MAL = START + ANTALL * AVSTAND + 100;

  const spiller = { x: 80, y: BAKKE - 110, w: 70, h: 110, vx: 0, vy: 0, paBakken: true, retning: 1 };
  let hjerter = 3; let poeng = 0; let ferdig = false; let kamera = 0; let tid = 0;
  const tast = { venstre: false, hoyre: false, hopp: false };
  const stjerner = [];

  const naa = () => stasjoner.find((s) => !s.apen);

  function hopp() {
    if (spiller.paBakken && !ferdig) { spiller.vy = -860; spiller.paBakken = false; }
  }

  function treff(blokk, st) {
    if (st.apen || blokk.feil) return;
    if (blokk.riktig) {
      st.apen = true; poeng++;
      si(blokk.ord);
      for (let i = 0; i < 8; i++) stjerner.push({ x: blokk.x + blokk.w / 2, y: blokk.y, vx: (Math.random() - 0.5) * 300, vy: -200 - Math.random() * 250, liv: 0.9 });
    } else {
      blokk.feil = true; blokk.rist = 0.4; hjerter--;
      if (hjerter <= 0) slutt(false);
    }
  }

  function slutt(vant) {
    ferdig = true;
    melding.hidden = false;
    melding.innerHTML = vant
      ? `<p class="stor">🏁 Mål!</p><p>Du fikk ${poeng} av ${ANTALL} riktig.</p><button type="button" class="knapp" id="igjen">Spill igjen</button>`
      : `<p class="stor">Prøv igjen!</p><p>Du fikk ${poeng} riktig før hjertene var brukt opp.</p><button type="button" class="knapp" id="igjen">Spill igjen</button>`;
    melding.querySelector('#igjen').addEventListener('click', () => visSpill(temaId));
  }

  function oppdater(dt) {
    tid += dt;
    if (!ferdig) {
      const fart = 280;
      spiller.vx = (tast.hoyre ? fart : 0) - (tast.venstre ? fart : 0);
      if (spiller.vx) spiller.retning = Math.sign(spiller.vx);
      if (tast.hopp) hopp();
    } else spiller.vx = 0;
    spiller.vy += 2300 * dt;
    const forrigeY = spiller.y;
    spiller.x += spiller.vx * dt;
    spiller.y += spiller.vy * dt;
    spiller.x = Math.max(0, spiller.x);
    // Lukket port stopper figuren
    const st = naa();
    if (st && spiller.x + spiller.w > st.port) spiller.x = st.port - spiller.w;
    // Bakken
    spiller.paBakken = false;
    if (spiller.y + spiller.h >= BAKKE) { spiller.y = BAKKE - spiller.h; spiller.vy = 0; spiller.paBakken = true; }
    // Blokker: slå hodet i undersiden, eller stå oppå
    stasjoner.forEach((s) => s.blokker.forEach((k) => {
      const overlappX = spiller.x + spiller.w - 12 > k.x && spiller.x + 12 < k.x + k.w;
      if (!overlappX) return;
      if (spiller.vy < 0 && forrigeY >= k.y + k.h - 2 && spiller.y < k.y + k.h) {
        spiller.y = k.y + k.h; spiller.vy = 60; treff(k, s);
      } else if (spiller.vy >= 0 && forrigeY + spiller.h <= k.y + 2 && spiller.y + spiller.h > k.y) {
        spiller.y = k.y - spiller.h; spiller.vy = 0; spiller.paBakken = true;
      }
      k.rist = Math.max(0, k.rist - dt);
    }));
    if (!ferdig && spiller.x > MAL) slutt(true);
    // Ved en stasjon viser kameraet alle tre blokkene og porten
    let mal = spiller.x - 220;
    if (st && spiller.x > st.blokker[0].x - 380) mal = st.blokker[0].x - 90;
    kamera += (mal - kamera) * Math.min(1, dt * 5);
    kamera = Math.max(0, kamera);
    for (const s of stjerner) { s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 900 * dt; s.liv -= dt; }
    while (stjerner.length && stjerner[0].liv <= 0) stjerner.shift();
  }

  function avrundet(x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  function tegn() {
    // Himmel og åser
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#bfe3f7'); g.addColorStop(1, '#eaf6fb');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#cfe8c9';
    for (let i = -1; i < 6; i++) {
      const x = i * 260 - (kamera * 0.3) % 260;
      ctx.beginPath(); ctx.ellipse(x + 130, BAKKE + 10, 170, 90, 0, Math.PI, 0); ctx.fill();
    }
    ctx.save(); ctx.translate(-Math.round(kamera), 0);
    // Bakke
    ctx.fillStyle = '#7cc26d'; ctx.fillRect(kamera - 10, BAKKE, W + 20, 14);
    ctx.fillStyle = '#c99a6b'; ctx.fillRect(kamera - 10, BAKKE + 14, W + 20, H - BAKKE);
    // Stasjoner
    stasjoner.forEach((s) => {
      s.blokker.forEach((k) => {
        const dx = k.rist ? Math.sin(k.rist * 60) * 5 : 0;
        avrundet(k.x + dx, k.y, k.w, k.h, 10);
        ctx.fillStyle = s.apen ? (k.riktig ? '#2b8a3e' : '#d8dee4') : (k.feil ? '#f1b0a0' : '#ffd25e');
        ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#8a5a00'; if (!s.apen || k.riktig) ctx.stroke();
        ctx.fillStyle = s.apen && k.riktig ? '#fff' : '#1a1d21';
        ctx.font = 'bold 22px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(k.ord, k.x + dx + k.w / 2, k.y + k.h / 2 + 1, k.w - 12);
      });
      // Port
      if (!s.apen) {
        ctx.fillStyle = '#5b6b7a';
        for (let i = 0; i < 4; i++) ctx.fillRect(s.port + i * 9, BAKKE - 230, 5, 230);
        ctx.fillRect(s.port - 4, BAKKE - 236, 36, 8);
      }
    });
    // Mål
    ctx.fillStyle = '#495057'; ctx.fillRect(MAL, BAKKE - 200, 6, 200);
    ctx.fillStyle = '#2b8a3e'; ctx.beginPath(); ctx.moveTo(MAL + 6, BAKKE - 200); ctx.lineTo(MAL + 70, BAKKE - 178); ctx.lineTo(MAL + 6, BAKKE - 156); ctx.fill();
    // Stjerner
    ctx.fillStyle = '#ffb703';
    stjerner.forEach((s) => { ctx.globalAlpha = Math.max(0, s.liv); ctx.font = '22px system-ui'; ctx.fillText('★', s.x, s.y); });
    ctx.globalAlpha = 1;
    // Figuren
    const hopper = !spiller.paBakken;
    const vipp = spiller.vx && !hopper ? Math.sin(tid * 18) * 3 : 0;
    ctx.save();
    ctx.translate(spiller.x + spiller.w / 2, spiller.y + vipp);
    ctx.scale(spiller.retning, 1);
    if (figur.complete && figur.naturalWidth) {
      const hh = spiller.h; const ww = hh * figur.naturalWidth / figur.naturalHeight;
      ctx.drawImage(figur, -ww / 2, 0, ww, hh);
    } else { ctx.fillStyle = '#1f8a8a'; ctx.fillRect(-spiller.w / 2, 0, spiller.w, spiller.h); }
    ctx.restore();
    ctx.restore();

    // Spørsmålet øverst
    const st = naa();
    if (st && !ferdig) {
      avrundet(12, 10, W - 24, 92, 14); ctx.fillStyle = 'rgba(255,255,255,.94)'; ctx.fill();
      ctx.strokeStyle = '#1f5f8b'; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = '#1a1d21'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      let tx = 28;
      if (st.medBilde && st.bilde.complete && st.bilde.naturalWidth) {
        const hh = 76; const ww = Math.min(110, hh * st.bilde.naturalWidth / st.bilde.naturalHeight);
        ctx.drawImage(st.bilde, 24, 18, ww, hh); tx = 24 + ww + 16;
        ctx.font = 'bold 26px system-ui, sans-serif'; ctx.fillText('Hva heter dette?', tx, 56);
      } else {
        ctx.font = 'bold 18px system-ui, sans-serif'; ctx.fillStyle = '#1f5f8b'; ctx.fillText('Hvilket ord passer?', tx, 34);
        ctx.font = '22px system-ui, sans-serif'; ctx.fillStyle = '#1a1d21';
        // Del forklaringen i to linjer hvis den er lang
        const maks = W - 70; const ord = st.b.kort.split(' '); const linjer = [''];
        ord.forEach((o) => {
          const prov = linjer[linjer.length - 1] ? `${linjer[linjer.length - 1]} ${o}` : o;
          if (ctx.measureText(prov).width > maks && linjer[linjer.length - 1]) linjer.push(o);
          else linjer[linjer.length - 1] = prov;
        });
        if (linjer.length === 1) ctx.fillText(linjer[0], tx, 70, maks);
        else { ctx.fillText(linjer[0], tx, 60, maks); ctx.fillText(linjer.slice(1).join(' '), tx, 86, maks); }
      }
    }
    // Hjerter og poeng
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillStyle = '#1a1d21';
    ctx.fillText(`${'❤️'.repeat(Math.max(0, hjerter))}  ⭐ ${poeng}/${ANTALL}`, W - 26, st && !ferdig ? 124 : 30);
  }

  let forrige = performance.now(); let aktiv = true;
  function sloyfe(t) {
    if (!aktiv) return;
    const dt = Math.min(0.033, (t - forrige) / 1000); forrige = t;
    oppdater(dt); tegn();
    requestAnimationFrame(sloyfe);
  }
  requestAnimationFrame(sloyfe);
  // For automatiske tester
  lerret.tilstand = () => ({ x: spiller.x, w: spiller.w, paBakken: spiller.paBakken, st: naa(), poeng, hjerter, ferdig });

  // Tastatur
  const kart = { ArrowLeft: 'venstre', ArrowRight: 'hoyre', ArrowUp: 'hopp', ' ': 'hopp', a: 'venstre', d: 'hoyre', w: 'hopp' };
  const ned = (e) => { const k = kart[e.key]; if (!k) return; e.preventDefault(); tast[k] = true; };
  const opp = (e) => { const k = kart[e.key]; if (!k) return; tast[k] = false; };
  window.addEventListener('keydown', ned);
  window.addEventListener('keyup', opp);
  // Knapper på skjermen (flere fingre samtidig)
  innhold.querySelectorAll('.sk').forEach((knapp) => {
    const k = knapp.dataset.k;
    const pa = (e) => { e.preventDefault(); tast[k] = true; knapp.classList.add('trykket'); };
    const av = () => { tast[k] = false; knapp.classList.remove('trykket'); };
    knapp.addEventListener('pointerdown', pa);
    knapp.addEventListener('pointerup', av);
    knapp.addEventListener('pointercancel', av);
    knapp.addEventListener('pointerleave', av);
    knapp.addEventListener('contextmenu', (e) => e.preventDefault());
  });

  stoppSpill = () => {
    aktiv = false;
    window.removeEventListener('keydown', ned);
    window.removeEventListener('keyup', opp);
    stoppSpill = null;
  };
}
