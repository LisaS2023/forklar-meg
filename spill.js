// Ordhopp: et hoppespill for å øve på ordene i et tema.
// Figuren løper mot høyre. Mellom stasjonene er det stjerner å samle,
// kasser å hoppe opp på og bakterier å hoppe over eller hoppe på.
// På hver stasjon henger tre blokker med ord: hopp opp i blokka med riktig ord,
// så åpner porten seg. Riktige svar på rad gir kombo og mer fart.

let stoppSpill = null;
let spillLyd = true;

function visSpill(temaId) {
  const tema = finnTema(temaId);
  if (!tema) return visIkkeFunnet();
  document.title = `Ordhopp: ${tema.navn} – Forklar meg`;
  const alleOrd = data.begreper.filter((b) => b.tema === temaId);
  const ANTALL = Math.min(5, alleOrd.length);

  innhold.innerHTML = `
    <a class="tilbake" href="#/tema/${esc(temaId)}">← ${esc(tema.navn)}</a>
    <div class="spill-topp">
      <h1>Ordhopp</h1>
      <button type="button" class="lydknapp" aria-pressed="${spillLyd}">${spillLyd ? '🔊 Lyd på' : '🔇 Lyd av'}</button>
    </div>
    <p class="hjelp">Hopp opp i blokka med riktig ord. Samle stjerner. Hopp over bakteriene, eller hopp på dem!</p>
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

  // ---------- Lyd (lages med Web Audio, ingen lydfiler) ----------
  let ac = null;
  const lydKnapp = innhold.querySelector('.lydknapp');
  lydKnapp.addEventListener('click', () => {
    spillLyd = !spillLyd;
    lydKnapp.textContent = spillLyd ? '🔊 Lyd på' : '🔇 Lyd av';
    lydKnapp.setAttribute('aria-pressed', spillLyd);
  });
  const vekkLyd = () => {
    if (!ac && (window.AudioContext || window.webkitAudioContext)) ac = new (window.AudioContext || window.webkitAudioContext)();
    if (ac && ac.state === 'suspended') ac.resume();
  };
  function tone(frek, til, varighet, type = 'square', styrke = 0.08, forsinkelse = 0) {
    if (!spillLyd || !ac) return;
    const t = ac.currentTime + forsinkelse;
    const o = ac.createOscillator(); const g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(frek, t);
    o.frequency.exponentialRampToValueAtTime(til, t + varighet);
    g.gain.setValueAtTime(styrke, t); g.gain.exponentialRampToValueAtTime(0.001, t + varighet);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + varighet + 0.02);
  }
  const lyd = {
    hopp: () => tone(320, 640, 0.15),
    stjerne: () => { tone(988, 988, 0.07, 'square', 0.06); tone(1319, 1319, 0.12, 'square', 0.06, 0.07); },
    riktig: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.12, 'triangle', 0.12, i * 0.08)),
    feil: () => tone(220, 110, 0.35, 'sawtooth', 0.07),
    au: () => tone(400, 80, 0.3, 'sawtooth', 0.08),
    knus: () => tone(600, 90, 0.18, 'square', 0.08),
    mal: () => [523, 659, 784, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.16, 'triangle', 0.12, i * 0.12)),
  };

  // ---------- Bilder og spørsmål ----------
  const last = (src) => { const i = new Image(); i.src = src; return i; };
  const figur = last('bilder/ord/bevegelse.webp');
  const sporsmal = stokk([...alleOrd]).slice(0, ANTALL).map((b, i) => {
    const andre = stokk(alleOrd.filter((x) => x.id !== b.id)).slice(0, 2);
    const medBilde = b.bilde && !tema.spill_uten_bilder && i % 2 === 0; // kart er for små som spørsmål
    return { b, valg: stokk([b, ...andre]), medBilde, bilde: medBilde ? last(b.bilde) : null };
  });

  // ---------- Banen ----------
  // Hver del: en løpestrekning (stjerner, kasse, bakterier) og så en stasjon med tre ordblokker og en port.
  const START = 760; const AVSTAND = 1450;
  const kasser = []; const samle = []; const bakterier = [];
  const stasjoner = sporsmal.map((s, i) => {
    const x0 = START + i * AVSTAND;
    // Løpestrekningen før stasjonen
    const fra = i === 0 ? 220 : x0 - AVSTAND + 720;
    const til = x0 - 60;
    const midt = (fra + til) / 2;
    const kasse = { x: midt - 35, y: BAKKE - 70, w: 70, h: 70 };
    kasser.push(kasse);
    for (let j = 0; j < 5; j++) {
      samle.push({ x: midt - 120 + j * 60, y: BAKKE - 150 - Math.sin((j / 4) * Math.PI) * 70, tatt: false });
    }
    const antallB = i < 2 ? 1 : 2;
    for (let j = 0; j < antallB; j++) {
      const venstre = j === 0 ? fra + 20 : kasse.x + kasse.w + 10;
      const hoyre = j === 0 ? (antallB === 1 ? til - 20 : kasse.x - 10) : til - 20;
      bakterier.push({ x: (venstre + hoyre) / 2, y: BAKKE - 46, w: 50, h: 46, min: venstre, max: hoyre - 50,
        vx: (70 + i * 12) * (Math.random() < 0.5 ? -1 : 1), levende: true, knust: 0 });
    }
    return {
      ...s,
      blokker: s.valg.map((b, j) => ({ x: x0 + j * 210, y: BAKKE - 175, w: 170, h: 54, ord: b.ord, riktig: b.id === s.b.id, rist: 0, feil: false, dytt: 0 })),
      port: x0 + 3 * 210 + 30,
      apen: false,
      portY: 0,
      forsok: 0,
    };
  });
  const MAL = START + ANTALL * AVSTAND - 600;
  const skyer = Array.from({ length: 8 }, (_, i) => ({ x: i * 340 + Math.random() * 120, y: 40 + Math.random() * 90, s: 0.6 + Math.random() * 0.6 }));

  // ---------- Tilstand ----------
  const spiller = { x: 80, y: BAKKE - 110, w: 60, h: 110, vx: 0, vy: 0, paBakken: true, retning: 1 };
  let hjerter = 3; let riktige = 0; let poeng = 0; let kombo = 0; let ferdig = false;
  let kamera = 0; let tid = 0; let usarbar = 0; let rist = 0;
  const tast = { venstre: false, hoyre: false, hopp: false };
  let hoppKo = 0;
  const partikler = []; const tekster = [];

  const naa = () => stasjoner.find((s) => !s.apen);
  const sprut = (x, y, farger, n = 10, kraft = 300) => {
    for (let i = 0; i < n; i++) {
      partikler.push({ x, y, vx: (Math.random() - 0.5) * kraft * 2, vy: -Math.random() * kraft - 80, liv: 0.8 + Math.random() * 0.4,
        farge: farger[i % farger.length], r: 3 + Math.random() * 4 });
    }
  };
  const flyt = (x, y, txt, farge = '#1f5f8b', stor = false) => tekster.push({ x, y, txt, farge, liv: 1.1, stor });

  function treff(blokk, st) {
    blokk.dytt = 0.15;
    if (st.apen || blokk.feil) return;
    st.forsok++;
    if (blokk.riktig) {
      st.apen = true; riktige++;
      kombo = st.forsok === 1 ? kombo + 1 : 0;
      const fikk = 100 * Math.max(1, kombo);
      poeng += fikk;
      lyd.riktig();
      setTimeout(() => si(blokk.ord), 350);
      sprut(blokk.x + blokk.w / 2, blokk.y, ['#ffd25e', '#2b8a3e', '#ffffff'], 16, 320);
      flyt(blokk.x + blokk.w / 2, blokk.y - 20, `+${fikk}`, '#2b8a3e', true);
      if (kombo >= 2) flyt(blokk.x + blokk.w / 2, blokk.y - 56, `Kombo ×${kombo}!`, '#d9480f', true);
    } else {
      blokk.feil = true; blokk.rist = 0.4; kombo = 0;
      lyd.feil();
      mistHjerte();
    }
  }

  function mistHjerte() {
    hjerter--; rist = 0.3;
    if (hjerter <= 0) slutt(false);
  }

  function slutt(vant) {
    if (ferdig) return;
    ferdig = true;
    if (vant) {
      lyd.mal();
      for (let i = 0; i < 6; i++) sprut(MAL + (Math.random() - 0.5) * 300, BAKKE - 200, ['#ff595e', '#ffca3a', '#8ac926', '#1982c4', '#6a4c93'], 14, 380);
    }
    setTimeout(() => {
      melding.hidden = false;
      const knapp = '<button type="button" class="knapp" id="igjen">Spill igjen</button>';
      melding.innerHTML = vant
        ? `<p class="stor">🏁 Mål!</p><p>Du fikk ${riktige} av ${ANTALL} ord riktig.</p><p class="poengsum">⭐ ${poeng} poeng</p>${knapp}`
        : `<p class="stor">Prøv igjen!</p><p>Du fikk ${riktige} ord riktig og ${poeng} poeng.</p>${knapp}`;
      melding.querySelector('#igjen').addEventListener('click', () => visSpill(temaId));
    }, vant ? 900 : 400);
  }

  const overlapp = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

  function oppdater(dt) {
    tid += dt; usarbar = Math.max(0, usarbar - dt); rist = Math.max(0, rist - dt);
    const st = naa();
    // Styring. Farten øker litt for hvert riktige ord.
    if (!ferdig) {
      const fart = 280 + riktige * 14;
      spiller.vx = (tast.hoyre ? fart : 0) - (tast.venstre ? fart : 0);
      if (spiller.vx) spiller.retning = Math.sign(spiller.vx);
      // Et trykk på hopp huskes en liten stund, så korte trykk alltid virker
      if (hoppKo > 0 && spiller.paBakken) { spiller.vy = -880; spiller.paBakken = false; hoppKo = 0; lyd.hopp(); }
      hoppKo = Math.max(0, hoppKo - dt);
    } else spiller.vx = 0;

    const faste = [...kasser, ...stasjoner.flatMap((s) => s.blokker)];
    // Vannrett
    spiller.x += spiller.vx * dt;
    spiller.x = Math.max(0, spiller.x);
    if (st && spiller.x + spiller.w > st.port) spiller.x = st.port - spiller.w;
    faste.forEach((k) => {
      if (!overlapp(spiller, k)) return;
      if (spiller.vx > 0) spiller.x = k.x - spiller.w; else if (spiller.vx < 0) spiller.x = k.x + k.w;
    });
    // Loddrett
    spiller.vy += 2300 * dt;
    spiller.y += spiller.vy * dt;
    spiller.paBakken = false;
    if (spiller.y + spiller.h >= BAKKE) { spiller.y = BAKKE - spiller.h; spiller.vy = 0; spiller.paBakken = true; }
    faste.forEach((k) => {
      if (!overlapp(spiller, k)) return;
      if (spiller.vy > 0) { spiller.y = k.y - spiller.h; spiller.vy = 0; spiller.paBakken = true; }
      else if (spiller.vy < 0) {
        spiller.y = k.y + k.h; spiller.vy = 80;
        const s = stasjoner.find((x) => x.blokker.includes(k));
        if (s) treff(k, s);
      }
    });

    // Stjerner å samle
    samle.forEach((s) => {
      if (s.tatt) return;
      if (Math.abs(spiller.x + spiller.w / 2 - s.x) < 40 && Math.abs(spiller.y + spiller.h / 2 - s.y) < 70) {
        s.tatt = true; poeng += 10; lyd.stjerne(); sprut(s.x, s.y, ['#ffd25e', '#ffb703'], 6, 160);
      }
    });

    // Bakterier
    bakterier.forEach((b) => {
      if (!b.levende) { b.knust = Math.max(0, b.knust - dt); return; }
      b.x += b.vx * dt;
      if (b.x < b.min) { b.x = b.min; b.vx *= -1; }
      if (b.x > b.max) { b.x = b.max; b.vx *= -1; }
      const boks = { x: b.x + 6, y: b.y + 6, w: b.w - 12, h: b.h - 6 };
      if (ferdig || !overlapp(spiller, boks)) return;
      const fraOven = spiller.vy > 0 && spiller.y + spiller.h - spiller.vy * dt <= b.y + 14;
      if (fraOven) {
        b.levende = false; b.knust = 0.5; spiller.vy = -620; poeng += 50;
        lyd.knus(); sprut(b.x + b.w / 2, b.y + 10, ['#7bc96f', '#4f9a45'], 12, 240);
        flyt(b.x + b.w / 2, b.y - 10, '+50', '#4f9a45');
      } else if (!usarbar) {
        usarbar = 1.5; spiller.vy = -420;
        spiller.x += spiller.x < b.x ? -60 : 60;
        lyd.au(); flyt(spiller.x + 30, spiller.y - 10, 'Au!', '#d9480f');
        mistHjerte();
      }
    });

    stasjoner.forEach((s) => s.blokker.forEach((k) => { k.rist = Math.max(0, k.rist - dt); k.dytt = Math.max(0, k.dytt - dt); }));
    stasjoner.forEach((s) => { if (s.apen) s.portY = Math.min(240, s.portY + dt * 600); });
    if (!ferdig && spiller.x > MAL) slutt(true);

    // Kamera: ved en stasjon vises alle tre blokkene og porten
    let mal = spiller.x - 240;
    if (st && spiller.x > st.blokker[0].x - 380) mal = st.blokker[0].x - 90;
    kamera += (mal - kamera) * Math.min(1, dt * 5);
    kamera = Math.max(0, kamera);

    partikler.forEach((p) => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 900 * dt; p.liv -= dt; });
    tekster.forEach((t) => { t.y -= 50 * dt; t.liv -= dt; });
    for (const liste of [partikler, tekster]) {
      for (let i = liste.length - 1; i >= 0; i--) if (liste[i].liv <= 0) liste.splice(i, 1);
    }
  }

  // ---------- Tegning ----------
  function avrundet(x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  function tegnBakterie(b) {
    const cx = b.x + b.w / 2; const bunn = b.y + b.h;
    if (!b.levende) {
      if (!b.knust) return;
      ctx.globalAlpha = b.knust * 2; ctx.fillStyle = '#7bc96f';
      ctx.beginPath(); ctx.ellipse(cx, bunn - 6, 30, 7, 0, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
      return;
    }
    const pust = Math.sin(tid * 8 + b.x) * 3;
    const r = 22 + pust * 0.4;
    const cy = bunn - r;
    // Små hår rundt
    ctx.strokeStyle = '#4f9a45'; ctx.lineWidth = 3;
    for (let i = 0; i < 10; i++) {
      const v = (i / 10) * Math.PI * 2 + tid * 2;
      ctx.beginPath(); ctx.moveTo(cx + Math.cos(v) * r, cy + Math.sin(v) * r);
      ctx.lineTo(cx + Math.cos(v) * (r + 7), cy + Math.sin(v) * (r + 7)); ctx.stroke();
    }
    ctx.fillStyle = '#7bc96f'; ctx.beginPath(); ctx.ellipse(cx, cy, r + 2, r - pust * 0.3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5fae54';
    [[-10, 8, 5], [9, 10, 4], [12, -8, 3]].forEach(([dx, dy, rr]) => { ctx.beginPath(); ctx.arc(cx + dx, cy + dy, rr, 0, Math.PI * 2); ctx.fill(); });
    // Øyne som ser dit den går
    const se = Math.sign(b.vx) * 3;
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(cx - 8, cy - 6, 7, 0, Math.PI * 2); ctx.arc(cx + 8, cy - 6, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1a1d21';
    ctx.beginPath(); ctx.arc(cx - 8 + se, cy - 5, 3.5, 0, Math.PI * 2); ctx.arc(cx + 8 + se, cy - 5, 3.5, 0, Math.PI * 2); ctx.fill();
    // Sinte øyenbryn
    ctx.strokeStyle = '#2d5a28'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx - 15, cy - 16); ctx.lineTo(cx - 3, cy - 12); ctx.moveTo(cx + 15, cy - 16); ctx.lineTo(cx + 3, cy - 12); ctx.stroke();
  }

  function tegnStjerne(x, y, r, farge) {
    ctx.fillStyle = farge; ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const v = -Math.PI / 2 + (i * Math.PI) / 5; const rr = i % 2 ? r * 0.45 : r;
      ctx.lineTo(x + Math.cos(v) * rr, y + Math.sin(v) * rr);
    }
    ctx.closePath(); ctx.fill();
  }

  function tegn() {
    ctx.save();
    if (rist) ctx.translate((Math.random() - 0.5) * 12 * (rist / 0.3), (Math.random() - 0.5) * 8 * (rist / 0.3));
    // Himmel
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#8fd0f2'); g.addColorStop(1, '#e6f6fc');
    ctx.fillStyle = g; ctx.fillRect(-10, -10, W + 20, H + 20);
    // Skyer (langsom)
    ctx.fillStyle = 'rgba(255,255,255,.9)';
    skyer.forEach((s) => {
      const x = ((s.x - kamera * 0.15 + tid * 8) % 2720 + 2720) % 2720 - 200;
      ctx.beginPath(); ctx.ellipse(x, s.y, 46 * s.s, 18 * s.s, 0, 0, Math.PI * 2); ctx.ellipse(x + 30 * s.s, s.y - 10 * s.s, 32 * s.s, 18 * s.s, 0, 0, Math.PI * 2); ctx.fill();
    });
    // Åser i to lag
    [['#bfe0b5', 0.25, 120], ['#a6d49a', 0.5, 70]].forEach(([farge, f, hoyde]) => {
      ctx.fillStyle = farge;
      for (let i = -1; i < 6; i++) {
        const x = i * 260 - ((kamera * f) % 260);
        ctx.beginPath(); ctx.ellipse(x + 130, BAKKE + 10, 170, hoyde, 0, Math.PI, 0); ctx.fill();
      }
    });
    ctx.save(); ctx.translate(-Math.round(kamera), 0);
    // Bakke med striper
    ctx.fillStyle = '#7cc26d'; ctx.fillRect(kamera - 20, BAKKE, W + 40, 14);
    ctx.fillStyle = '#c99a6b'; ctx.fillRect(kamera - 20, BAKKE + 14, W + 40, H - BAKKE);
    ctx.fillStyle = '#b88a5c';
    for (let x = Math.floor(kamera / 60) * 60; x < kamera + W + 60; x += 60) ctx.fillRect(x, BAKKE + 30, 30, 6);
    // Kasser
    kasser.forEach((k) => {
      if (k.x > kamera + W || k.x + k.w < kamera) return;
      ctx.fillStyle = '#c47f3a'; ctx.fillRect(k.x, k.y, k.w, k.h);
      ctx.strokeStyle = '#7a4a1d'; ctx.lineWidth = 4; ctx.strokeRect(k.x + 2, k.y + 2, k.w - 4, k.h - 4);
      ctx.beginPath(); ctx.moveTo(k.x + 6, k.y + 6); ctx.lineTo(k.x + k.w - 6, k.y + k.h - 6); ctx.moveTo(k.x + k.w - 6, k.y + 6); ctx.lineTo(k.x + 6, k.y + k.h - 6); ctx.stroke();
    });
    // Stjerner å samle
    samle.forEach((s) => {
      if (s.tatt || s.x > kamera + W + 30 || s.x < kamera - 30) return;
      const sv = Math.sin(tid * 4 + s.x) * 4;
      tegnStjerne(s.x, s.y + sv, 15, '#ffb703'); tegnStjerne(s.x, s.y + sv, 8, '#ffe066');
    });
    // Bakterier
    bakterier.forEach((b) => { if (b.x < kamera + W + 60 && b.x > kamera - 80) tegnBakterie(b); });
    // Stasjoner
    stasjoner.forEach((s) => {
      if (s.blokker[0].x > kamera + W + 50 || s.port < kamera - 50) return;
      s.blokker.forEach((k) => {
        const dx = k.rist ? Math.sin(k.rist * 60) * 5 : 0;
        const dy = -Math.sin((k.dytt / 0.15) * Math.PI) * 10;
        avrundet(k.x + dx, k.y + dy, k.w, k.h, 10);
        const gul = 0.5 + Math.sin(tid * 5) * 0.08;
        ctx.fillStyle = s.apen ? (k.riktig ? '#2b8a3e' : '#d8dee4') : (k.feil ? '#f1b0a0' : `hsl(45, 100%, ${gul * 100 + 18}%)`);
        ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#8a5a00'; if (!s.apen || k.riktig) ctx.stroke();
        ctx.fillStyle = s.apen && k.riktig ? '#fff' : '#1a1d21';
        ctx.font = 'bold 22px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(k.ord, k.x + dx + k.w / 2, k.y + dy + k.h / 2 + 1, k.w - 12);
      });
      // Port som glir ned i bakken når svaret er riktig
      if (s.portY < 240) {
        ctx.save(); ctx.beginPath(); ctx.rect(s.port - 10, 0, 50, BAKKE); ctx.clip();
        ctx.fillStyle = '#5b6b7a';
        for (let i = 0; i < 4; i++) ctx.fillRect(s.port + i * 9, BAKKE - 230 + s.portY, 5, 230);
        ctx.fillRect(s.port - 4, BAKKE - 236 + s.portY, 36, 8);
        ctx.restore();
      }
    });
    // Mål
    ctx.fillStyle = '#495057'; ctx.fillRect(MAL, BAKKE - 220, 6, 220);
    const vift = Math.sin(tid * 6) * 6;
    ctx.fillStyle = '#2b8a3e'; ctx.beginPath(); ctx.moveTo(MAL + 6, BAKKE - 220); ctx.quadraticCurveTo(MAL + 40, BAKKE - 210 + vift, MAL + 80, BAKKE - 196); ctx.lineTo(MAL + 6, BAKKE - 170); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 18px system-ui'; ctx.textAlign = 'center'; ctx.fillText('MÅL', MAL + 3, BAKKE - 232);
    // Figuren (blinker når den er truffet)
    if (!(usarbar && Math.floor(tid * 12) % 2)) {
      const hopper = !spiller.paBakken;
      const vipp = spiller.vx && !hopper ? Math.sin(tid * 18) * 3 : 0;
      const strekk = hopper ? 1.04 : 1;
      ctx.save();
      ctx.translate(spiller.x + spiller.w / 2, spiller.y + vipp);
      ctx.scale(spiller.retning / strekk, strekk);
      if (figur.complete && figur.naturalWidth) {
        const hh = spiller.h; const ww = hh * figur.naturalWidth / figur.naturalHeight;
        ctx.drawImage(figur, -ww / 2, 0, ww, hh);
      } else { ctx.fillStyle = '#1f8a8a'; ctx.fillRect(-spiller.w / 2, 0, spiller.w, spiller.h); }
      ctx.restore();
    }
    // Partikler og tekster
    partikler.forEach((p) => { ctx.globalAlpha = Math.max(0, Math.min(1, p.liv)); ctx.fillStyle = p.farge; ctx.fillRect(p.x - p.r / 2, p.y - p.r / 2, p.r, p.r); });
    tekster.forEach((t) => {
      ctx.globalAlpha = Math.max(0, Math.min(1, t.liv)); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = `bold ${t.stor ? 30 : 22}px system-ui, sans-serif`;
      ctx.lineWidth = 5; ctx.strokeStyle = '#fff'; ctx.strokeText(t.txt, t.x, t.y); ctx.fillStyle = t.farge; ctx.fillText(t.txt, t.x, t.y);
    });
    ctx.globalAlpha = 1;
    ctx.restore();

    // Spørsmålet øverst
    const st = naa();
    if (st && !ferdig) {
      avrundet(12, 10, W - 24, 92, 14); ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.fill();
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
    // Hjerter, ord, poeng og kombo
    const y = st && !ferdig ? 126 : 30;
    avrundet(W - 330, y - 18, 316, 36, 18); ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fill();
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.font = 'bold 20px system-ui, sans-serif'; ctx.fillStyle = '#1a1d21';
    ctx.fillText(`${'❤️'.repeat(Math.max(0, hjerter))}${'🤍'.repeat(Math.max(0, 3 - hjerter))}`, W - 318, y + 1);
    ctx.fillText(`📖 ${riktige}/${ANTALL}`, W - 214, y + 1);
    ctx.fillText(`⭐ ${poeng}`, W - 120, y + 1);
    if (kombo >= 2 && !ferdig) {
      ctx.textAlign = 'left'; ctx.font = 'bold 20px system-ui, sans-serif'; ctx.fillStyle = '#d9480f';
      ctx.fillText(`🔥 Kombo ×${kombo}`, 20, y + 1);
    }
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
  lerret.tilstand = () => ({ x: spiller.x, y: spiller.y, w: spiller.w, paBakken: spiller.paBakken, st: naa(), riktige, poeng, hjerter, ferdig, kasser, bakterier });

  // Tastatur
  const kart = { ArrowLeft: 'venstre', ArrowRight: 'hoyre', ArrowUp: 'hopp', ' ': 'hopp', a: 'venstre', d: 'hoyre', w: 'hopp' };
  const ned = (e) => { const k = kart[e.key]; if (!k) return; e.preventDefault(); vekkLyd(); if (k === 'hopp' && !tast.hopp) hoppKo = 0.15; tast[k] = true; };
  const opp = (e) => { const k = kart[e.key]; if (!k) return; tast[k] = false; };
  window.addEventListener('keydown', ned);
  window.addEventListener('keyup', opp);
  // Knapper på skjermen (flere fingre samtidig)
  innhold.querySelectorAll('.sk').forEach((knapp) => {
    const k = knapp.dataset.k;
    const pa = (e) => { e.preventDefault(); vekkLyd(); if (k === 'hopp') hoppKo = 0.15; tast[k] = true; knapp.classList.add('trykket'); };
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
    if (ac) ac.close();
    stoppSpill = null;
  };
}
