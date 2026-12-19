let lang = "en", grid = [], currentWeight = 0, score = 0, itemsPacked = 0;
let timeLeft = 75, timerId = null, tray = [], selectedIdx = 0, hoverPos = null;

const ITEMS_CATALOG = [
  { id: "socks", icon: "🧦", en: "Rolled Socks", it: "Calzini Arrotolati", w: 1, h: 1, kg: 0.2, pts: 60, color: "#38bdf8" },
  { id: "moka", icon: "☕", en: "Bialetti Moka Pot", it: "Moka Bialetti", w: 1, h: 2, kg: 0.8, pts: 150, color: "#94a3b8" },
  { id: "parmigiano", icon: "🧀", en: "Vacuum Parmigiano", it: "Parmigiano Sottovuoto", w: 2, h: 1, kg: 1.5, pts: 240, color: "#facc15" },
  { id: "sweater", icon: "🧶", en: "Chunky Sweater", it: "Maglione Pesante", w: 2, h: 2, kg: 1.1, pts: 220, color: "#a855f7" },
  { id: "shoes", icon: "👟", en: "Sneakers Pair", it: "Paio di Scarpe", w: 2, h: 2, kg: 1.3, pts: 250, color: "#ec4899" },
  { id: "sugo", icon: "🥫", en: "Nonna's Tomato Jars", it: "Barattoli di Sugo", w: 1, h: 3, kg: 2.2, pts: 380, color: "#ef4444" },
  { id: "oil", icon: "🫒", en: "Olive Oil / Limoncello", it: "Olio EVO / Limoncello", w: 1, h: 3, kg: 2.5, pts: 420, color: "#10b981" },
  { id: "laptop", icon: "💻", en: "Laptop & Charger", it: "Laptop e Caricatore", w: 3, h: 2, kg: 1.9, pts: 340, color: "#6366f1" }
];

const TEXTS = {
  en: {
    subtitle: "55×40×20 cm • Max 10.0 kg • Beat the Gate Scanner!",
    heroBadge: "ARCADE PACKING CHALLENGE • FREE",
    heroTitle: "Pack Everything Without Paying £65 Gate Fee!",
    heroDesc: "Fit Bialetti moka pots, vacuum-sealed Parmigiano, grandma's tomato jars, and winter sweaters into your 8×8 cabin trolley before boarding closes.",
    tag1: "FLIGHT 1", m1Title: "Weekend Return", m1Meta: "75 Seconds • Empty Trolley • 10.0 kg Max",
    m1Desc: "Classic gate rush. Pack as many high-value items as possible without exceeding 10.0 kg.", btnPlay1: "✈️ Board Flight 1",
    tag2: "HARD MODE", m2Title: "Sunday Night Return from Nonna", m2Meta: "65 Seconds • Pre-packed Coat • 10.0 kg Max",
    m2Desc: "Your heavy jacket is already inside taking up space! Precision packing required.", btnPlay2: "🔥 Board Hard Flight",
    lblWeight: "WEIGHT", lblScore: "SCORE", lblTime: "GATE CLOSES",
    lblNext: "Select Item & Tap Grid to Pack:", btnRotate: "🔄 Rotate (R)", btnReroll: "🎲 New Items (-50 pt)",
    btnZip: "🤐 Zip Bag & Go to Gate!", gameTip: "Tip: Hover or tap the suitcase grid to place the selected item. Press R to rotate.",
    overBadge: "GATE SCANNER RESULT", btnDl: "📸 Download Boarding Pass (.PNG)",
    btnCopy: "🔗 Copy Challenge Link", btnAgain: "↻ Play Again",
    promoTitle: "Built by SocialAi Studio — Explore our web & creator tools:"
  },
  it: {
    subtitle: "55×40×20 cm • Max 10.0 kg • Supera il Controllo al Gate!",
    heroBadge: "SFIDA ARCADE VALIGIA • GRATIS",
    heroTitle: "Incastraci Tutto Senza Pagare £65 di Penale al Gate!",
    heroDesc: "Incastra moka Bialetti, parmigiano sottovuoto, barattoli di sugo della nonna e maglioni nel trolley cabina 8×8 prima che chiuda l'imbarco.",
    tag1: "VOLO 1", m1Title: "Rientro Weekend", m1Meta: "75 Secondi • Trolley Vuoto • Max 10.0 kg",
    m1Desc: "Corsa classica al gate. Metti più oggetti di valore possibile senza sforare i 10.0 kg.", btnPlay1: "✈️ Imbarco Volo 1",
    tag2: "DIFFICILE", m2Title: "Rientro Domenica Sera dalla Nonna", m2Meta: "65 Secondi • Cappotto già dentro • Max 10.0 kg",
    m2Desc: "Il tuo giubbotto pesante occupa già spazio in valigia! Serve precisione chirurgica.", btnPlay2: "🔥 Imbarco Volo Difficile",
    lblWeight: "PESO", lblScore: "PUNTEGGIO", lblTime: "CHIUSURA GATE",
    lblNext: "Scegli Oggetto e Tocca la Valigia:", btnRotate: "🔄 Ruota (R)", btnReroll: "🎲 Cambia (-50 pt)",
    btnZip: "🤐 Chiudi Valigia e Vai al Gate!", gameTip: "Consiglio: Tocca la griglia del trolley per inserire l'oggetto. Premi R per ruotarlo.",
    overBadge: "ESITO CONTROLLO GATE", btnDl: "📸 Scarica Carta d'Imbarco (.PNG)",
    btnCopy: "🔗 Copia Link Sfida", btnAgain: "↻ Gioca Ancora",
    promoTitle: "Creato da SocialAi Studio — Scopri i nostri tool per creator e web:"
  }
};

function setLang(l) {
  lang = l;
  document.getElementById("btn-en").classList.toggle("active", l === "en");
  document.getElementById("btn-it").classList.toggle("active", l === "it");
  const t = TEXTS[l];
  const map = {
    "subtitle": t.subtitle, "hero-badge": t.heroBadge, "hero-title": t.heroTitle, "hero-desc": t.heroDesc,
    "tag-1": t.tag1, "m1-title": t.m1Title, "m1-meta": t.m1Meta, "m1-desc": t.m1Desc, "btn-play-1": t.btnPlay1,
    "tag-2": t.tag2, "m2-title": t.m2Title, "m2-meta": t.m2Meta, "m2-desc": t.m2Desc, "btn-play-2": t.btnPlay2,
    "lbl-weight": t.lblWeight, "lbl-score": t.lblScore, "lbl-time": t.lblTime, "lbl-next": t.lblNext,
    "btn-rotate": t.btnRotate, "btn-reroll": t.btnReroll, "btn-zip": t.btnZip, "game-tip": t.gameTip,
    "over-badge": t.overBadge, "btn-dl": t.btnDl, "btn-copy": t.btnCopy, "btn-again": t.btnAgain, "promo-title": t.promoTitle
  };
  Object.entries(map).forEach(([id, val]) => { document.getElementById(id).textContent = val; });
  if (document.getElementById("view-game").style.display !== "none") renderTray();
}
function startGame(level) {
  grid = Array.from({ length: 8 }, () => Array(8).fill(null));
  currentWeight = 0; score = 0; itemsPacked = 0;
  timeLeft = level === 1 ? 75 : 65;

  if (level === 2) {
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 3; c++) { grid[r][c] = { icon: "🧥", color: "#475569" }; }
    }
    currentWeight = 1.6;
  }

  document.getElementById("view-home").style.display = "none";
  document.getElementById("view-over").style.display = "none";
  document.getElementById("view-game").style.display = "block";

  refillTray(); updateHUD(); renderBoard();
  clearInterval(timerId);
  timerId = setInterval(() => {
    timeLeft--; updateHUD();
    if (timeLeft <= 0) { clearInterval(timerId); zipAndBoard(); }
  }, 1000);
}

function refillTray() {
  tray = [];
  for (let i = 0; i < 3; i++) {
    const base = ITEMS_CATALOG[Math.floor(Math.random() * ITEMS_CATALOG.length)];
    tray.push({ ...base });
  }
  selectedIdx = 0; renderTray();
}

function renderTray() {
  const box = document.getElementById("tray-items");
  box.innerHTML = "";
  tray.forEach((item, idx) => {
    const div = document.createElement("div");
    div.className = "tray-card" + (idx === selectedIdx ? " selected" : "");
    const title = lang === "en" ? item.en : item.it;
    div.innerHTML = `<div class="tray-info"><strong>${item.icon} ${title}</strong><span>${item.w}×${item.h} ${lang==="en"?"slots":"caselle"} • <b>${item.kg.toFixed(1)} kg</b> • +${item.pts} pt</span></div><div style="font-size:1.3rem;">${idx === selectedIdx ? "👈" : ""}</div>`;
    div.onclick = () => { selectedIdx = idx; renderTray(); renderBoard(); };
    box.appendChild(div);
  });
}

function rotateSelected() {
  const it = tray[selectedIdx];
  if (!it) return;
  const tmp = it.w; it.w = it.h; it.h = tmp;
  renderTray(); renderBoard();
}

function skipTray() {
  if (score >= 50) score -= 50;
  refillTray(); updateHUD();
}

document.addEventListener("keydown", (e) => {
  if (e.key === "r" || e.key === "R" || e.key === "ArrowUp") rotateSelected();
});

function canPlace(r0, c0, w, h) {
  if (r0 + h > 8 || c0 + w > 8) return false;
  for (let r = r0; r < r0 + h; r++) {
    for (let c = c0; c < c0 + w; c++) { if (grid[r][c] !== null) return false; }
  }
  return true;
}

function renderBoard() {
  const board = document.getElementById("grid-board");
  board.innerHTML = "";
  const sel = tray[selectedIdx];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const cell = document.createElement("div");
      cell.className = "cell";
      if (grid[r][c]) {
        cell.style.background = grid[r][c].color; cell.textContent = grid[r][c].icon;
      } else if (hoverPos && sel) {
        const inBox = r >= hoverPos.r && r < hoverPos.r + sel.h && c >= hoverPos.c && c < hoverPos.c + sel.w;
        if (inBox) cell.classList.add(canPlace(hoverPos.r, hoverPos.c, sel.w, sel.h) ? "preview-ok" : "preview-bad");
      }
      cell.onmouseenter = () => { if (!hoverPos || hoverPos.r !== r || hoverPos.c !== c) { hoverPos = { r, c }; updatePreview(); } };
      cell.onmousedown = () => placeItem(r, c);
      cell.ontouchstart = (e) => { e.preventDefault(); placeItem(r, c); };
      board.appendChild(cell);
    }
  }
}

function placeItem(r0, c0) {
  const sel = tray[selectedIdx];
  if (!sel || !canPlace(r0, c0, sel.w, sel.h)) return;
  for (let r = r0; r < r0 + sel.h; r++) {
    for (let c = c0; c < c0 + sel.w; c++) { grid[r][c] = { icon: sel.icon, color: sel.color }; }
  }
  currentWeight = Math.round((currentWeight + sel.kg) * 10) / 10;
  score += sel.pts; itemsPacked++;
  tray.splice(selectedIdx, 1);
  if (tray.length === 0) refillTray(); else { selectedIdx = 0; renderTray(); }
  updateHUD(); renderBoard();
  if (currentWeight > 10.0) setTimeout(() => { clearInterval(timerId); zipAndBoard(); }, 350);
}

function updateHUD() {
  const wEl = document.getElementById("hud-weight");
  wEl.textContent = `${currentWeight.toFixed(1)} / 10.0 kg`;
  wEl.className = currentWeight > 10.0 ? "weight-over" : (currentWeight >= 8.8 ? "weight-warn" : "weight-ok");
  document.getElementById("hud-score").textContent = score;
  const m = String(Math.floor(timeLeft / 60)).padStart(2, "0");
  const s = String(timeLeft % 60).padStart(2, "0");
  document.getElementById("hud-timer").textContent = `${m}:${s}`;
}
function zipAndBoard() {
  clearInterval(timerId);
  document.getElementById("view-game").style.display = "none";
  document.getElementById("view-over").style.display = "block";

  const over = currentWeight > 10.0;
  const sweetSpot = !over && currentWeight >= 9.0;
  let finalScore = score;
  if (sweetSpot) finalScore += 500;
  if (over) finalScore = Math.max(0, Math.round(finalScore * 0.4));

  window.lastBagResult = { finalScore, weight: currentWeight.toFixed(1), itemsPacked, over };
  const circle = document.getElementById("over-circle"), numEl = document.getElementById("over-score");
  numEl.textContent = finalScore;

  if (over) {
    circle.style.borderColor = "#ef4444"; numEl.style.color = "#ef4444";
    document.getElementById("over-title").textContent = lang === "en" ? "🚨 GATE ALARM! +£65 Oversize Fee!" : "🚨 ALLARME GATE! Penale da £65!";
    document.getElementById("over-subtitle").textContent = lang === "en" ? `${currentWeight.toFixed(1)} kg — Over the 10.0 kg limit!` : `${currentWeight.toFixed(1)} kg — Hai superato il limite di 10.0 kg!`;
    document.getElementById("over-rank").textContent = lang === "en" ? "Caught by the Gate Sizer" : "Fermato al Controllo Misure";
    document.getElementById("over-bonus").textContent = lang === "en" ? "60% score penalty for overweight bag" : "Penalità del 60% per bagaglio fuori peso";
    document.getElementById("over-bonus").style.color = "#ef4444";
  } else {
    circle.style.borderColor = "#10b981"; numEl.style.color = "#10b981";
    document.getElementById("over-title").textContent = lang === "en" ? "✅ Boarding Approved!" : "✅ Imbarco Approvato!";
    document.getElementById("over-subtitle").textContent = lang === "en" ? `${currentWeight.toFixed(1)} kg — Passed the metal sizer!` : `${currentWeight.toFixed(1)} kg — Passato al controllo senza penali!`;
    document.getElementById("over-rank").textContent = sweetSpot ? (lang === "en" ? "Legendary Expat Packer" : "Maestro Leggendario del Trolley") : (lang === "en" ? "Smart Cabin Flyer" : "Viaggiatore Esperto");
    document.getElementById("over-bonus").textContent = sweetSpot ? (lang === "en" ? "+500 pt Sweet-Spot Bonus (9.0–10.0 kg)!" : "+500 pt Bonus Peso Perfetto (9.0–10.0 kg)!") : (lang === "en" ? "Tip: Reach 9.0–10.0 kg for +500 pt bonus!" : "Consiglio: Arriva a 9.0–10.0 kg per +500 pt bonus!");
    document.getElementById("over-bonus").style.color = "#10b981";
  }

  document.getElementById("over-details").textContent = lang === "en"
    ? `Items packed: ${itemsPacked} • Final weight: ${currentWeight.toFixed(1)} / 10.0 kg`
    : `Oggetti incastrati: ${itemsPacked} • Peso finale: ${currentWeight.toFixed(1)} / 10.0 kg`;

  const base = ["https:", "//niemmola.", "gumroad.", "com/l/"].join("");
  const tools = [
    { name: "⚡ MarkupSnap Studio", en: "Zero-bloat HTML image wrapper & local batch .ZIP optimizer.", it: "Generatore HTML pulito per immagini e ottimizzatore batch .ZIP.", url: base + "markupsnap" },
    { name: "📚 KDP-Squeeze", en: "Amazon A9 keyword & niche research assistant for publishers.", it: "Ricerca nicchie e keyword Amazon A9 per self-publisher.", url: base + "kdpsqueeze" },
    { name: "🎬 AlgoSqueeze", en: "YouTube traffic & metadata optimization utility for creators.", it: "Ottimizzazione metadati e traffico YouTube per creator.", url: base + "algosqueeze" }
  ];
  document.getElementById("promo-links").innerHTML = tools.map(t => `<div class="promo-item"><div><h5>${t.name}</h5><p>${lang==="en"?t.en:t.it}</p></div><a href="${t.url}" target="_blank" class="btn" style="font-size:0.8rem;padding:8px 12px;">${lang==="en"?"Explore Tool →":"Scopri il Tool →"}</a></div>`).join("");
}

function downloadBagCard() {
  const r = window.lastBagResult || { finalScore: 1200, weight: "9.8", itemsPacked: 10, over: false };
  const c = document.getElementById("bag-canvas"), ctx = c.getContext("2d");
  ctx.fillStyle = "#0f172a"; ctx.fillRect(0, 0, 1080, 1080);
  ctx.strokeStyle = r.over ? "#ef4444" : "#10b981"; ctx.lineWidth = 8; ctx.strokeRect(50, 50, 980, 980);
  ctx.fillStyle = "#f97316"; ctx.font = "bold 34px sans-serif"; ctx.fillText("CABINBAG PANIC • GATE BOARDING PASS", 100, 140);
  ctx.fillStyle = "#f8fafc"; ctx.font = "bold 56px sans-serif"; ctx.fillText(r.over ? "GATE PENALTY: +£65 FEE" : "GATE PASSED: 0£ FEE!", 100, 230);
  ctx.fillStyle = r.over ? "#ef4444" : "#10b981"; ctx.font = "bold 200px sans-serif"; ctx.fillText(String(r.finalScore), 100, 460);
  ctx.fillStyle = "#38bdf8"; ctx.font = "bold 44px sans-serif"; ctx.fillText(`Weight: ${r.weight} / 10.0 kg  •  Items: ${r.itemsPacked}`, 100, 550);
  ctx.fillStyle = "#1e293b"; ctx.fillRect(100, 740, 880, 190);
  ctx.fillStyle = "#f8fafc"; ctx.font = "bold 32px sans-serif"; ctx.fillText("Can you pack Moka, Parmigiano & Sugo under 10kg?", 135, 820);
  ctx.fillStyle = "#94a3b8"; ctx.font = "28px sans-serif"; ctx.fillText("Play free at CabinBag Panic • SocialAi Studio", 135, 880);
  const a = document.createElement("a"); a.download = `CabinBag-Score-${r.finalScore}.png`; a.href = c.toDataURL("image/png"); a.click();
}

function copyChallenge() {
  const r = window.lastBagResult || { finalScore: 1200, weight: "9.8" };
  const txt = lang === "en"
    ? `I scored ${r.finalScore} pts (${r.weight}/10.0 kg) packing Moka & Parmigiano in CabinBag Panic! Can you beat the gate scanner? ${window.location.href}`
    : `Ho fatto ${r.finalScore} pt (${r.weight}/10.0 kg) incastrando Moka e Parmigiano su CabinBag Panic! Riesci a non pagare la penale al gate? ${window.location.href}`;
  navigator.clipboard.writeText(txt);
  document.getElementById("share-msg").textContent = lang === "en" ? "✅ Challenge text copied! Paste it in your group." : "✅ Testo sfida copiato! Incollalo nel gruppo.";
}

function goHome() {
  clearInterval(timerId);
  document.getElementById("view-game").style.display = "none";
  document.getElementById("view-over").style.display = "none";
  document.getElementById("view-home").style.display = "block";
}

function updatePreview() {
  const cells = document.querySelectorAll("#grid-board .cell");
  const sel = tray[selectedIdx];
  cells.forEach((cell, idx) => {
    const r = Math.floor(idx / 8), c = idx % 8;
    cell.classList.remove("preview-ok", "preview-bad");
    if (!grid[r][c] && hoverPos && sel) {
      if (r >= hoverPos.r && r < hoverPos.r + sel.h && c >= hoverPos.c && c < hoverPos.c + sel.w) {
        cell.classList.add(canPlace(hoverPos.r, hoverPos.c, sel.w, sel.h) ? "preview-ok" : "preview-bad");
      }
    }
  });
}
