let musicOn = true;
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

let lang = "en", soundOn = true, state = "MENU";
let currentLevel = 1, totalScore = 0, itemsCollected = 0, targetItems = 3;
let playerLane = 1, playerX = 210, entities = new Array(), particles = new Array(), shake = 0, actTimer = 0;
let myBagColor = "#f97316", myBagTag = "⭐", beltBags = new Array(), beltSpawnTimer = 0, bagsFound = 0;
let menuTick = 0, queueOffset = 0, stampAnim = 0, spawnTick = 0;
let lives = 3, packTimer = 1800, combo = 0, targetBags = 2;
let bestScore = parseInt(localStorage.getItem("flightrush_best") || "0");

const LANES = new Array(88, 210, 332);
const ITEM_ERAS = Array.of(
  { maxLvl: 5,   items: Array.of("🧦", "🎧", "☕", "👕", "👟", "📷", "📚", "🧀", "✂️", "🧴", "🕶️", "🔌") },
  { maxLvl: 15,  items: Array.of("🩱", "🕶️", "🧴", "🩴", "👒", "🤿", "🍉", "🍦", "🩳", "📸", "🍹", "🐚") },
  { maxLvl: 30,  items: Array.of("🧣", "🧤", "🧥", "🎿", "🍫", "🧶", "⌚", "🥾", "🎒", "🔦", "🧭") },
  { maxLvl: 45,  items: Array.of("💻", "🛂", "🔌", "📱", "👔", "💼", "🔑", "🎫", "🖊️", "💳", "🔋") },
  { maxLvl: 999, items: Array.of("👑", "💎", "🏆", "🎸", "🍕", "🍣", "🚀", "🎭", "🎨", "🕹️", "🌍") }
);
function getEraPool(lvl) {
  let pool = new Array();
  for (let i = 0; i < ITEM_ERAS.length; i++) {
    pool = pool.concat(ITEM_ERAS[i].items);
    if (lvl <= ITEM_ERAS[i].maxLvl) break;
  }
  return Array.from(new Set(pool));
}
let ALL_ITEMS = getEraPool(1);
const LEVEL_LISTS = [
  ["🧦", "🎧", "☕"],
  ["👕", "👟", "📷", "☕"],
  ["📚", "🎧", "👕", "👟", "🧀"],
  ["📷", "☕", "👟", "📚", "👕", "🧀"],
  ["🎧", "☕", "📷", "👟", "📚", "👕", "🧀"]
];
let requiredChecklist = new Array();

function getLevelConfig(lvl) {
  const spd = Math.min(5.4, 1.85 + (lvl - 1) * 0.18);
  const bSpd = Math.min(6.2, 2.25 + (lvl - 1) * 0.20);
  return {
    lvl: lvl,
    target: lvl <= 5 ? LEVEL_LISTS[lvl - 1].length : Math.min(8, 5 + Math.floor((lvl - 4) / 3)),
    dropSpeed: spd,
    spawnRate: Math.max(44, Math.round(215 / spd)),
    beltSpeed: bSpd,
    beltTime: Math.max(16, 25 - Math.floor(lvl / 3))
  };
}

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  const cx = canvas.width / 2;
  const gap = Math.min(155, Math.floor((canvas.width - 90) / 2));
  LANES[0] = cx - gap; LANES[1] = cx; LANES[2] = cx + gap;
  if (state === "MENU") playerX = cx;
}
window.addEventListener("resize", resizeCanvas);
resizeCanvas();

const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
function playBeep(freq, type, dur, vol) {
  if (!soundOn) return;
  if (audioCtx.state === "suspended") audioCtx.resume();
  const osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
  osc.type = type || "sine"; osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
  gain.gain.setValueAtTime(vol || 0.12, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + (dur || 0.12));
  osc.connect(gain); gain.connect(audioCtx.destination);
  osc.start(); osc.stop(audioCtx.currentTime + (dur || 0.12));
}
function playDing() { playBeep(880, "sine", 0.3, 0.14); setTimeout(() => playBeep(1174, "sine", 0.45, 0.12), 130); }
function playCoin() { playBeep(620, "triangle", 0.08, 0.12); setTimeout(() => playBeep(930, "triangle", 0.14, 0.12), 65); }
function playCrash() { playBeep(135, "sawtooth", 0.25, 0.16); shake = 10; }
function playStamp() { playBeep(240, "square", 0.07, 0.08); }

function toggleSound() { soundOn = !soundOn; document.getElementById("btn-sound").textContent = soundOn ? "🔊 SFX" : "🔇 MUTE"; }
function toggleLang() {
  lang = lang === "en" ? "it" : "en";
  if (state === "MENU") {
    document.getElementById("ov-desc").textContent = lang === "en"
      ? "Pack the listed items into your suitcase before time runs out, catch your flight, and grab your bags on the belt!"
      : "Infila in valigia gli oggetti della lista prima che scada il tempo, prendi il volo e recupera i tuoi bagagli sul nastro attraverso livelli infiniti sempre più veloci!";
    document.getElementById("ov-badge").textContent = lang === "en" ? "ENDLESS AIRPORT CHALLENGE" : "SFIDA AEROPORTO INFINITA";
    document.getElementById("btn-start").textContent = lang === "en" ? "▶ START LEVEL 1" : "▶ INIZIA LIVELLO 1";
  }
}

document.addEventListener("keydown", (e) => {
  if (state === "ACT1_GATE") {
    if ((e.key === "ArrowLeft" || e.key === "a") && playerLane > 0) playerLane--;
    if ((e.key === "ArrowRight" || e.key === "d") && playerLane < 2) playerLane++;
  }
});

canvas.addEventListener("pointerdown", (e) => {
  const rect = canvas.getBoundingClientRect();
  const x = (e.clientX - rect.left) * (canvas.width / rect.width);
  const y = (e.clientY - rect.top) * (canvas.height / rect.height);
  if (state === "ACT1_GATE") {
    if (x < canvas.width / 2 && playerLane > 0) playerLane--;
    else if (x >= canvas.width / 2 && playerLane < 2) playerLane++;
  } else if (state === "ACT3_BELT") checkBeltTap(x, y);
});

function spawnFloatingText(x, y, text, color) { particles.push({ x: x, y: y, text: text, color: color, life: 45 }); }

function drawSuitcase(x, y, color, sticker, scale) {
  ctx.save(); ctx.translate(x, y); ctx.scale(scale || 1, scale || 1);
  ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-10, -30); ctx.lineTo(-10, -44); ctx.lineTo(10, -44); ctx.lineTo(10, -30); ctx.stroke();
  ctx.fillStyle = "#0f172a"; ctx.beginPath(); ctx.arc(-16, 33, 5, 0, Math.PI*2); ctx.arc(16, 33, 5, 0, Math.PI*2); ctx.fill();
  ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(-25, -30, 50, 60, 10); ctx.fill();
  ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.strokeStyle = "rgba(0,0,0,0.28)"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-23, -10); ctx.lineTo(23, -10); ctx.moveTo(-23, 12); ctx.lineTo(23, 12); ctx.stroke();
  ctx.fillStyle = "#fef08a"; ctx.fillRect(14, -36, 10, 14);
  if (sticker) { ctx.font = "20px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(sticker, 0, 1); }
  ctx.restore();
}
function drawAirportScene() {
  menuTick++;
  const W = canvas.width, H = canvas.height, cx = W / 2, horizon = Math.round(H * 0.44);
  const skyGrad = ctx.createLinearGradient(0, 0, 0, horizon);
  skyGrad.addColorStop(0, "#0284c7"); skyGrad.addColorStop(1, "#7dd3fc");
  ctx.fillStyle = skyGrad; ctx.fillRect(0, 0, W, horizon);

  ctx.fillStyle = "rgba(255,255,255,0.8)";
  for (let c = 0; c < 4; c++) {
    const cloudX = ((c * (W / 3) + menuTick * 0.5) % (W + 160)) - 80;
    ctx.beginPath(); ctx.arc(cloudX, 65 + (c % 2) * 38, 28, 0, Math.PI*2); ctx.arc(cloudX+26, 65 + (c % 2) * 38, 22, 0, Math.PI*2); ctx.fill();
  }

  const px = (menuTick * 2.2) % (W + 140) - 70;
  const py = horizon * 0.48 - Math.sin((px / W) * Math.PI) * 45;
  ctx.font = "44px sans-serif"; ctx.textAlign = "center"; ctx.fillText("✈️", px, py);

  ctx.strokeStyle = "#1e293b"; ctx.lineWidth = 6; ctx.strokeRect(0, 0, W, horizon);
  for (let x = 140; x < W; x += 140) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, horizon); ctx.stroke(); }

  const bw = Math.min(340, W - 40);
  ctx.fillStyle = "#0f172a"; ctx.fillRect(cx - bw/2, 56, bw, 46);
  ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 2; ctx.strokeRect(cx - bw/2, 56, bw, 46);
  ctx.fillStyle = "#facc15"; ctx.font = "bold 12px monospace"; ctx.fillText("DEPARTURES • GATE B12 • BOARDING NOW", cx, 75);
  ctx.fillStyle = "#38bdf8"; ctx.font = "11px monospace"; ctx.fillText("EDI ✈ FCO   |   STN ✈ PMO   |   LGW ✈ MXP", cx, 93);

  ctx.fillStyle = "#e2e8f0"; ctx.fillRect(0, horizon, W, H - horizon);
  ctx.fillStyle = "#cbd5e1"; ctx.fillRect(0, horizon, W, 26);

  const deskX = cx + 65;
  ctx.fillStyle = "#0284c7"; ctx.fillRect(deskX, horizon - 22, 125, 82);
  ctx.fillStyle = "#f97316"; ctx.fillRect(deskX, horizon - 22, 125, 16);
  ctx.fillStyle = "#fff"; ctx.font = "bold 12px sans-serif"; ctx.fillText("GATE B12", deskX + 62, horizon + 12);
  ctx.font = "48px sans-serif"; ctx.fillText("👩‍✈️", deskX + 62, horizon - 38);

  queueOffset += 0.5;
  if (queueOffset >= 56) { queueOffset = 0; stampAnim = 24; if (state === "MENU" && menuTick % 140 === 0) playStamp(); }
  const paxIcons = ["🧍‍♀️", "🧍‍♂️", "🧳", "👩‍💼", "🧔", "👵"];
  for (let i = 0; i < 6; i++) {
    const xPos = deskX - 28 - i * 56 + queueOffset;
    if (xPos > 20 && xPos < deskX - 10) {
      ctx.font = "40px sans-serif";
      ctx.fillText(paxIcons[i], xPos, horizon + 34 + Math.sin((menuTick + i * 10) * 0.15) * 3);
    }
  }
  if (stampAnim > 0) {
    stampAnim--; ctx.fillStyle = "#10b981"; ctx.font = "bold 14px sans-serif";
    ctx.fillText("PASSPORT STAMPED! ✅", deskX + 55, horizon - 76 - (24 - stampAnim) * 0.5);
  }
}
function startLevel(lvl) {
  if (lvl === 1) totalScore = 0;
  currentLevel = lvl;
  ALL_ITEMS = getEraPool(lvl);
  const shuffled = ALL_ITEMS.slice().sort(() => Math.random() - 0.5);
  const list = lvl <= LEVEL_LISTS.length ? LEVEL_LISTS[lvl - 1] : shuffled.slice(0, Math.min(8, 6 + Math.floor(lvl / 10)));
  requiredChecklist = list.map(ic => ({ icon: ic, done: false }));
  targetItems = requiredChecklist.length;
  itemsCollected = 0; lives = 3; combo = 0; prepCountdown = 180;
  packTimer = Math.max(20, 34 - lvl * 2) * 60;
  playerLane = 1; playerX = canvas.width / 2;
  entities = new Array(); particles = new Array(); shake = 0;
  const colors = ["#f97316", "#0284c7", "#10b981", "#9333ea", "#e11d48"];
  const tags = ["⭐", "⚡", "❤️", "🍀", "🔥"];
  myBagColor = colors[(lvl - 1) % colors.length];
  myBagTag = tags[(lvl - 1) % tags.length];
  state = "ACT1_GATE";
  document.getElementById("ui-overlay").style.display = "none";
  playDing();
}

function updateAct1() {
  const cfg = getLevelConfig(currentLevel);
  packTimer--;
  if (packTimer <= 0) { playCrash(); endRun(false, lang === "en" ? "GATE CLOSED! TOO SLOW!" : "GATE CHIUSO! TEMPO SCADUTO!"); return; }
  playerX += (LANES[playerLane] - playerX) * 0.25;
  spawnTick++;
  if (spawnTick % cfg.spawnRate === 0) {
    const lane = Math.floor(Math.random() * 3);
    const missing = requiredChecklist.filter(item => !item.done);
    const chosen = (missing.length > 0 && Math.random() < 0.48)
      ? missing[Math.floor(Math.random() * missing.length)].icon
      : ALL_ITEMS[Math.floor(Math.random() * ALL_ITEMS.length)];
    entities.push({ lane: lane, y: -40, icon: chosen });
  }
  for (let i = entities.length - 1; i >= 0; i--) {
    const en = entities[i]; en.y += cfg.dropSpeed;
    if (Math.abs(LANES[en.lane] - playerX) < 28 && Math.abs(en.y - (canvas.height - 135)) < 34) {
      const match = requiredChecklist.find(item => item.icon === en.icon && !item.done);
      if (match) {
        match.done = true; itemsCollected++; combo++;
        const pts = 200 * combo; totalScore += pts; playDing();
        spawnFloatingText(playerX, 510, combo > 1 ? `🔥 COMBO x${combo}! +${pts}` : `✅ ${en.icon} +${pts}`, "#10b981");
        if (itemsCollected >= targetItems) { totalScore += Math.ceil(packTimer / 60) * 25; playDing(); state = "ACT2_FLIGHT"; actTimer = 180; return; }
      } else {
        lives--; combo = 0; playCrash();
        spawnFloatingText(playerX, 510, lang === "en" ? "❌ WRONG ITEM! -1 ❤️" : "❌ OGGETTO SBAGLIATO! -1 ❤️", "#ef4444");
        if (lives <= 0) { endRun(false, lang === "en" ? "TOO MANY WRONG ITEMS!" : "TROPPI OGGETTI SBAGLIATI!"); return; }
      }
      entities.splice(i, 1); continue;
    }
    if (en.y > canvas.height + 50) entities.splice(i, 1);
  }
}

function drawAct1() {
  const W = canvas.width, H = canvas.height;
  ctx.fillStyle = "#f8fafc"; ctx.fillRect(0, 0, W, H);
  Array.of(LANES[0]-46, LANES[1]-46, LANES[2]-46).forEach((x, idx) => { ctx.fillStyle = idx % 2 === 0 ? "#e2e8f0" : "#f1f5f9"; ctx.fillRect(x, 0, 92, H); });
  const hudW = Math.min(410, W - 16);
  const hudX = W/2 - hudW/2;
  ctx.fillStyle = "#0f172a"; ctx.fillRect(hudX, 54, hudW, 98);
  ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 2.5; ctx.strokeRect(hudX, 54, hudW, 98);
  ctx.font = "13px sans-serif"; ctx.textAlign = "left";
  ctx.fillText("❤️".repeat(Math.max(0, lives)) + "🖤".repeat(Math.max(0, 3 - lives)), hudX + 10, 75);
  ctx.fillStyle = packTimer < 420 ? "#ef4444" : "#facc15"; ctx.font = "bold 13px monospace"; ctx.textAlign = "center";
  ctx.fillText(`LVL ${currentLevel} • ⏱ ${Math.ceil(packTimer / 60)}s`, W/2, 75);
  ctx.textAlign = "right"; ctx.fillStyle = "#38bdf8"; ctx.fillText(`${totalScore} PT`, hudX + hudW - 10, 75);
  const slotStep = Math.min(46, Math.floor((hudW - 20) / Math.max(1, requiredChecklist.length)));
  const slotW = slotStep - 6;
  const totalSlotsW = requiredChecklist.length * slotStep - 6;
  const startSlotsX = W/2 - totalSlotsW / 2;
  requiredChecklist.forEach((item, idx) => {
    const bx = startSlotsX + idx * slotStep;
    ctx.fillStyle = item.done ? "#10b981" : "#1e293b";
    ctx.beginPath(); ctx.roundRect(bx, 88, slotW, 50, 8); ctx.fill();
    ctx.strokeStyle = item.done ? "#6ee7b7" : "#f97316"; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.font = "21px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(item.done ? "✅" : item.icon, bx + slotW/2, 113);
  });
  entities.forEach(en => {
    const x = LANES[en.lane];
    ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.arc(x, en.y, 30, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#64748b"; ctx.lineWidth = 3; ctx.stroke();
    ctx.font = "34px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(en.icon, x, en.y + 2);
  });
  drawSuitcase(playerX, H - 135, myBagColor, myBagTag, 1.15);
}
function drawCartoonPlane(x, y, angle, tick) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
  ctx.fillStyle = "#f97316"; ctx.beginPath(); ctx.moveTo(-75, -10); ctx.lineTo(-95, -52); ctx.lineTo(-55, -14); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#0f172a"; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.ellipse(0, 0, 88, 36, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#f97316"; ctx.fillRect(-68, 4, 142, 10);
  ctx.fillStyle = "#bae6fd"; ctx.beginPath(); ctx.arc(24, -12, 26, Math.PI, 0, false); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#fed7aa"; ctx.beginPath(); ctx.arc(24, -18, 12, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#1e293b"; ctx.beginPath(); ctx.arc(24, -23, 12, Math.PI, 0); ctx.fill(); ctx.fillRect(24, -24, 16, 4);
  ctx.fillStyle = "#0f172a"; ctx.beginPath(); ctx.arc(28, -19, 2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#38bdf8"; ctx.beginPath(); ctx.ellipse(-6, 18, 30, 13, 0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#f97316"; ctx.beginPath(); ctx.arc(86, 0, 11, -Math.PI/2, Math.PI/2); ctx.fill();
  const propH = Math.sin(tick * 0.9) * 32;
  ctx.strokeStyle = "#1e293b"; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(96, -propH); ctx.lineTo(96, propH); ctx.stroke();
  ctx.restore();
}

function updateAndDrawAct2() {
  actTimer--; const W = canvas.width, H = canvas.height;
  const sky = ctx.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, "#0284c7"); sky.addColorStop(1, "#7dd3fc");
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#fde047"; ctx.beginPath(); ctx.arc(W - 80, 95, 42, 0, Math.PI * 2); ctx.fill();
  const progress = 1 - actTimer / 180;
  drawCartoonPlane(80 + progress * (W - 160), H * 0.56 - Math.sin(progress * Math.PI) * 140, -Math.cos(progress * Math.PI) * 0.25, actTimer);
  ctx.fillStyle = "#0f172a"; ctx.fillRect(W/2 - 175, 58, 350, 68);
  ctx.strokeStyle = "#facc15"; ctx.lineWidth = 3; ctx.strokeRect(W/2 - 175, 58, 350, 68);
  ctx.fillStyle = "#fff"; ctx.font = "bold 20px sans-serif"; ctx.textAlign = "center";
  ctx.fillText(lang === "en" ? `LEVEL ${currentLevel} FLIGHT IN PROGRESS!` : `VOLO LIVELLO ${currentLevel} IN CORSO!`, W/2, 86);
  ctx.font = "14px sans-serif"; ctx.fillStyle = "#38bdf8";
  ctx.fillText(lang === "en" ? "Next: Grab your suitcases on the belt!" : "Tra poco: Prendi le tue valigie sul nastro!", W/2, 110);
  if (actTimer <= 0) { const cfg = getLevelConfig(currentLevel); state = "ACT3_BELT"; actTimer = cfg.beltTime * 60; beltBags = new Array(); bagsFound = 0; }
}

function updateAndDrawAct3() {
  const cfg = getLevelConfig(currentLevel);
  targetBags = currentLevel <= 2 ? 2 : (currentLevel <= 4 ? 3 : 4);
  const twoBelts = currentLevel >= 2;
  const W = canvas.width, H = canvas.height;
  actTimer--; beltSpawnTimer++;
  const spawnInterval = Math.max(22, Math.round(115 / cfg.beltSpeed));
  if (beltSpawnTimer % spawnInterval === 0) {
    const colors = ["#f97316", "#0284c7", "#10b981", "#9333ea", "#e11d48"];
    const stickers = ["⭐", "⚡", "❤️", "🍀", "🔥"];
    const roll = Math.random();
    let c, st, isMine = false;
    if (roll < 0.35) { c = myBagColor; st = myBagTag; isMine = true; }
    else if (roll < 0.65) { c = myBagColor; st = stickers.filter(s => s !== myBagTag)[Math.floor(Math.random() * 4)]; }
    else { c = colors.filter(col => col !== myBagColor)[Math.floor(Math.random() * 4)]; st = stickers[Math.floor(Math.random() * 5)]; }
    const beltRow = (twoBelts && Math.random() < 0.5) ? 1 : 0;
    beltBags.push({ x: beltRow === 0 ? -50 : W + 50, y: twoBelts ? (beltRow === 0 ? 335 : 465) : 370, dir: beltRow === 0 ? 1 : -1, color: c, sticker: st, mine: isMine, grabbed: false });
  }
  ctx.fillStyle = "#cbd5e1"; ctx.fillRect(0, 0, W, H);
  const beltPositions = twoBelts ? Array.of(285, 415) : Array.of(320);
  for (let bIdx = 0; bIdx < beltPositions.length; bIdx++) {
    const by = beltPositions[bIdx];
    ctx.fillStyle = "#090d16"; ctx.fillRect(0, by, W, 100);
    ctx.fillStyle = "#facc15"; ctx.fillRect(0, by, W, 6); ctx.fillRect(0, by + 94, W, 6);
    const dir = bIdx === 0 ? 1 : -1;
    const off = ((actTimer * cfg.beltSpeed * dir) % 44 + 44) % 44;
    ctx.strokeStyle = "#334155"; ctx.lineWidth = 4;
    for (let x = W - off; x > -44; x -= 44) { ctx.beginPath(); ctx.moveTo(x, by + 8); ctx.lineTo(x, by + 92); ctx.stroke(); }
  }
  ctx.fillStyle = "#0f172a"; ctx.fillRect(W/2 - 175, 114, 350, 132);
  ctx.strokeStyle = myBagColor; ctx.lineWidth = 4; ctx.strokeRect(W/2 - 175, 114, 350, 132);
  ctx.fillStyle = "#fff"; ctx.font = "bold 14px sans-serif"; ctx.textAlign = "center";
  ctx.fillText(lang === "en" ? `MATCH COLOR + STICKER (${bagsFound}/${targetBags})` : `CERCA COLORE + ADESIVO (${bagsFound}/${targetBags})`, W/2, 138);
  drawSuitcase(W/2, 192, myBagColor, myBagTag, 0.85);
  for (let i = beltBags.length - 1; i >= 0; i--) {
    const b = beltBags[i]; b.x += cfg.beltSpeed * b.dir;
    if (!b.grabbed) drawSuitcase(b.x, b.y, b.color, b.sticker, 0.95);
    if (b.x > W + 70 || b.x < -70) beltBags.splice(i, 1);
  }
  const bHudW = Math.min(400, W - 16);
  ctx.fillStyle = "#0f172a"; ctx.fillRect(W/2 - bHudW/2, 54, bHudW, 48);
  ctx.fillStyle = "#facc15"; ctx.font = "bold 14px monospace"; ctx.textAlign = "left";
  ctx.fillText(`LVL ${currentLevel} • TIME: ${Math.ceil(actTimer / 60)}s`, W/2 - bHudW/2 + 12, 83);
  ctx.textAlign = "right"; ctx.fillStyle = "#10b981";
  ctx.fillText(`BAGS: ${bagsFound}/${targetBags} • ${totalScore} PT`, W/2 + bHudW/2 - 12, 83);
  if (actTimer <= 0) endRun(false, lang === "en" ? `TIME UP! FOUND ${bagsFound}/${targetBags} SUITCASES!` : `TEMPO SCADUTO! PRESE ${bagsFound}/${targetBags} VALIGIE!`);
}
function checkBeltTap(x, y) {
  for (let i = beltBags.length - 1; i >= 0; i--) {
    const b = beltBags[i];
    if (!b.grabbed && Math.abs(x - b.x) < 42 && Math.abs(y - b.y) < 46) {
      b.grabbed = true;
      if (b.mine) {
        totalScore += 300 * currentLevel; bagsFound++; playCoin();
        spawnFloatingText(b.x, b.y - 32, `+${300*currentLevel} MY BAG!`, "#10b981");
        if (bagsFound >= targetBags) setTimeout(() => levelCleared(), 420);
      } else {
        totalScore = Math.max(0, totalScore - 150); playCrash();
        spawnFloatingText(b.x, b.y - 32, lang === "en" ? "WRONG BAG! -150" : "VALIGIA SBAGLIATA! -150", "#ef4444");
      }
      break;
    }
  }
}

function levelCleared() {
  if (totalScore > bestScore) { bestScore = totalScore; localStorage.setItem("flightrush_best", String(bestScore)); }
  state = "LEVEL_UP"; const ov = document.getElementById("ui-overlay"); ov.style.display = "flex";
  document.getElementById("ov-badge").textContent = `LEVEL ${currentLevel} CLEARED`;
  document.getElementById("ov-title").textContent = lang === "en" ? `FLIGHT ${currentLevel} COMPLETE!` : `VOLO ${currentLevel} COMPLETATO!`;
  document.getElementById("ov-desc").textContent = lang === "en" ? `Next: Level ${currentLevel + 1} (${getLevelConfig(currentLevel + 1).target} items)!` : `Prossimo: Livello ${currentLevel + 1} (${getLevelConfig(currentLevel + 1).target} oggetti)!`;
  document.getElementById("ov-stats").style.display = "block"; document.getElementById("ov-score").textContent = totalScore;
  document.getElementById("ov-rank").textContent = `BEST RECORD: ${bestScore} PT`; document.getElementById("ov-detail").textContent = "";
  const btn = document.getElementById("btn-start"); btn.textContent = lang === "en" ? `▶ START LEVEL ${currentLevel + 1}` : `▶ INIZIA LIVELLO ${currentLevel + 1}`;
  btn.onclick = () => startLevel(currentLevel + 1); document.getElementById("share-row").style.display = "grid";
}

function endRun(win, reason) {
  if (totalScore > bestScore) { bestScore = totalScore; localStorage.setItem("flightrush_best", String(bestScore)); }
  state = "GAMEOVER"; const ov = document.getElementById("ui-overlay"); ov.style.display = "flex";
  document.getElementById("ov-badge").textContent = `REACHED LEVEL ${currentLevel}`;
  document.getElementById("ov-title").textContent = lang === "en" ? "GAME OVER" : "PARTITA FINITA";
  document.getElementById("ov-desc").textContent = reason;
  document.getElementById("ov-stats").style.display = "block"; document.getElementById("ov-score").textContent = totalScore;
  document.getElementById("ov-rank").textContent = `BEST RECORD: ${bestScore} PT`; document.getElementById("ov-detail").textContent = "";
  const btn = document.getElementById("btn-start"); btn.textContent = lang === "en" ? "↻ PLAY FROM LEVEL 1" : "↻ RIGIOCA DAL LIVELLO 1";
  btn.onclick = () => startLevel(1); document.getElementById("share-row").style.display = "grid";
}

function downloadPoster() {
  const c = document.getElementById("shareCanvas"), x = c.getContext("2d");
  x.fillStyle = "#0f172a"; x.fillRect(0, 0, 1080, 1080); x.strokeStyle = "#38bdf8"; x.lineWidth = 10; x.strokeRect(40, 40, 1000, 1000);
  x.fillStyle = "#f97316"; x.font = "bold 42px sans-serif"; x.fillText("FLIGHT RUSH • AIRPORT ARCADE", 90, 140);
  x.fillStyle = "#10b981"; x.font = "bold 200px sans-serif"; x.fillText(String(totalScore), 90, 410);
  x.fillStyle = "#f8fafc"; x.font = "bold 46px sans-serif"; x.fillText(`Reached Level ${currentLevel} • Best: ${bestScore} PT`, 90, 520);
  x.fillStyle = "#1e293b"; x.fillRect(90, 740, 900, 180); x.fillStyle = "#38bdf8"; x.font = "bold 34px sans-serif"; x.fillText("Play free at Flight Rush • SocialAi Studio", 130, 845);
  const a = document.createElement("a"); a.download = `FlightRush-${totalScore}.png`; a.href = c.toDataURL("image/png"); a.click();
}

function shareScore() {
  navigator.clipboard.writeText(`I scored ${totalScore} pts (Level ${currentLevel}) on Flight Rush Arcade! Can you beat me? ${window.location.href}`);
  document.getElementById("ov-detail").textContent = "✅ Challenge copied! Paste it in your group.";
}

let lastFrameTime = 0;
function mainLoop(now) {
  requestAnimationFrame(mainLoop);
  if (!now) now = performance.now();
  if (now - lastFrameTime < 15.5) return; // Lock constant 60fps speed across 60Hz/120Hz screens
  lastFrameTime = now;

  ctx.save();
  if (shake > 0) { ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake); shake *= 0.85; if (shake < 0.5) shake = 0; }
  if (state === "MENU" || state === "LEVEL_UP" || state === "GAMEOVER") drawAirportScene();
  else if (state === "ACT1_GATE") { updateAct1(); drawAct1(); }
  else if (state === "ACT2_FLIGHT") updateAndDrawAct2();
  else if (state === "ACT3_BELT") updateAndDrawAct3();
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i]; p.y -= 1.2; p.life--;
    ctx.fillStyle = p.color; ctx.font = "bold 16px sans-serif"; ctx.textAlign = "center"; ctx.fillText(p.text, p.x, p.y);
    if (p.life <= 0) particles.splice(i, 1);
  }
  ctx.restore();
}
requestAnimationFrame(mainLoop);
let bgmTimer = null, bgmStep = 0;

// Note exact frequencies (Hz)
const N = {
  _: 0,
  G3: 196.00, A3: 220.00, B3: 246.94,
  C4: 261.63, D4: 293.66, Ds4: 311.13, E4: 329.63, F4: 349.23, Fs4: 369.99, G4: 392.00, Gs4: 415.30, A4: 440.00, B4: 493.88,
  C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99
};

// Exact 6/8 score: [melodyNote, bassChordNote] per eighth-note tick
const MONO_NOTES = [
  // STROFA FRASE 1 + FRASE 2 IDENTICA
  { f: 392.00, d: 200 },
  { f: 523.25, d: 1600 },
  { f: 523.25, d: 200 }, { f: 493.88, d: 400 }, { f: 493.88, d: 200 },
  { f: 392.00, d: 400 }, { f: 392.00, d: 200 },
  { f: 440.00, d: 400 }, { f: 440.00, d: 200 },
  { f: 329.63, d: 600 }, { f: 329.63, d: 1000 },
  { f: 329.63, d: 200 }, { f: 293.66, d: 400 }, { f: 293.66, d: 200 },
  { f: 261.63, d: 1600 },
  { f: 329.63, d: 200 }, { f: 293.66, d: 400 }, { f: 293.66, d: 200 },
  { f: 261.63, d: 1800 }, { f: 0, d: 400 },
  { f: 392.00, d: 200 },
  { f: 523.25, d: 1600 },
  { f: 523.25, d: 200 }, { f: 493.88, d: 400 }, { f: 493.88, d: 200 },
  { f: 392.00, d: 400 }, { f: 392.00, d: 200 },
  { f: 440.00, d: 400 }, { f: 440.00, d: 200 },
  { f: 329.63, d: 600 }, { f: 329.63, d: 1000 },
  { f: 329.63, d: 200 }, { f: 293.66, d: 400 }, { f: 293.66, d: 200 },
  { f: 261.63, d: 1600 },
  { f: 329.63, d: 200 }, { f: 293.66, d: 400 }, { f: 293.66, d: 200 },
  { f: 261.63, d: 1800 }, { f: 0, d: 400 },
  // FRASE 3 (Ponte: mi4, fa#4, si3 con legature esatte)
  { f: 329.63, d: 200 }, { f: 329.63, d: 1600 }, { f: 329.63, d: 200 },
  { f: 369.99, d: 400 }, { f: 369.99, d: 200 },
  { f: 329.63, d: 400 }, { f: 329.63, d: 200 },
  { f: 369.99, d: 400 }, { f: 369.99, d: 200 },
  { f: 329.63, d: 600 }, { f: 329.63, d: 1000 },
  { f: 246.94, d: 200 }, { f: 246.94, d: 400 }, { f: 246.94, d: 200 }, { f: 246.94, d: 1600 },
  { f: 246.94, d: 200 }, { f: 246.94, d: 400 }, { f: 246.94, d: 200 }, { f: 246.94, d: 1800 },
  { f: 0, d: 400 },
  // FRASE 4 (Ponte in Sol: sol4, la4, re4 con legature esatte)
  { f: 392.00, d: 200 }, { f: 392.00, d: 1600 }, { f: 392.00, d: 200 },
  { f: 440.00, d: 400 }, { f: 440.00, d: 200 },
  { f: 392.00, d: 400 }, { f: 392.00, d: 200 },
  { f: 440.00, d: 400 }, { f: 440.00, d: 200 },
  { f: 392.00, d: 600 }, { f: 392.00, d: 1000 },
  { f: 293.66, d: 200 }, { f: 293.66, d: 400 }, { f: 293.66, d: 200 }, { f: 293.66, d: 1600 },
  { f: 293.66, d: 200 }, { f: 293.66, d: 400 }, { f: 293.66, d: 200 }, { f: 293.66, d: 1800 },
  { f: 0, d: 400 },
  // Frase 1: (si4. la4.) x2 | do5(semim) si4(croma) la4(semim) do5(croma) si4(min.punt)
  { f: 493.88, d: 600 }, { f: 440.00, d: 600 },
  { f: 493.88, d: 600 }, { f: 440.00, d: 600 },
  { f: 523.25, d: 400 }, { f: 493.88, d: 200 },
  { f: 440.00, d: 400 }, { f: 523.25, d: 200 },
  { f: 493.88, d: 1150 }, { f: 0, d: 120 },

  // Frase 2 (simmetrica): (si4. la4.) x2 | do5(semim) si4(croma) la4(semim) si4(croma) sol4(min.punt)
  { f: 493.88, d: 600 }, { f: 440.00, d: 600 },
  { f: 493.88, d: 600 }, { f: 440.00, d: 600 },
  { f: 523.25, d: 400 }, { f: 493.88, d: 200 },
  { f: 440.00, d: 400 }, { f: 493.88, d: 200 },
  { f: 392.00, d: 400 },

  // Frase 3: mi4 croma (200ms) + mi4 semiminima (400ms) x7 + mi4 croma + do5 minima puntata (1150ms)
  { f: 329.63, d: 200 }, { f: 329.63, d: 400 },
  { f: 329.63, d: 200 }, { f: 329.63, d: 400 },
  { f: 329.63, d: 200 }, { f: 329.63, d: 400 },
  { f: 329.63, d: 200 }, { f: 329.63, d: 400 },
  { f: 329.63, d: 200 }, { f: 329.63, d: 400 },
  { f: 329.63, d: 200 }, { f: 329.63, d: 400 },
  { f: 329.63, d: 200 }, { f: 329.63, d: 400 },
  { f: 329.63, d: 200 }, { f: 523.25, d: 1150 }, { f: 0, d: 150 },

  // Frase 4: semiminima (400ms) + croma (200ms) da re5 a re4, poi do4 legato (minima + semiminima = 1800ms)
  { f: 587.33, d: 400 }, { f: 523.25, d: 200 },
  { f: 440.00, d: 400 }, { f: 523.25, d: 200 },
  { f: 392.00, d: 400 }, { f: 329.63, d: 200 },
  { f: 329.63, d: 400 }, { f: 349.23, d: 200 },
  { f: 392.00, d: 400 }, { f: 349.23, d: 200 },
  { f: 329.63, d: 400 }, { f: 293.66, d: 200 },
  { f: 261.63, d: 1800 }, { f: 0, d: 400 }
];

let monoRunning = false;

function playSoloNote(freq, durMs) {
  if (!freq || !musicOn) return;
  if (audioCtx.state === "suspended") audioCtx.resume();
  const now = audioCtx.currentTime;
  const sec = durMs / 1000;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.075, now + 0.015);
  gain.gain.setValueAtTime(0.06, now + sec * 0.72);
  gain.gain.exponentialRampToValueAtTime(0.0008, now + sec * 0.96);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start(now);
  osc.stop(now + sec);
}

function stepMonoMelody() {
  if (!monoRunning) return;
  const item = MONO_NOTES[bgmStep % MONO_NOTES.length];
  bgmStep++;
  const fastD = Math.round(item.d * 0.78);
  playSoloNote(item.f, fastD);
  bgmTimer = setTimeout(stepMonoMelody, fastD);
}

function startMusicLoop() {
  if (monoRunning) return;
  monoRunning = true;
  stepMonoMelody();
}

const origStartForMusic = startLevel;
startLevel = function(lvl) {
  origStartForMusic(lvl);
  startMusicLoop();
};

document.addEventListener("pointerdown", () => {
  if (audioCtx.state === "suspended") audioCtx.resume();
  startMusicLoop();
}, { once: true });


// Universal rock-solid controls (Touch + Mouse + Keyboard)
function moveBagToClientX(clientX) {
  const rect = canvas.getBoundingClientRect();
  const x = (clientX - rect.left) * (canvas.width / rect.width);
  const third = canvas.width / 3;
  if (x < third) playerLane = 0;
  else if (x < third * 2) playerLane = 1;
  else playerLane = 2;
}

canvas.addEventListener("touchstart", (e) => {
  if (e.touches && e.touches.length > 0) {
    const t = e.touches.item(0);
    if (state === "ACT1_GATE") {
      e.preventDefault();
      moveBagToClientX(t.clientX);
    } else if (state === "ACT3_BELT") {
      const rect = canvas.getBoundingClientRect();
      const x = (t.clientX - rect.left) * (canvas.width / rect.width);
      const y = (t.clientY - rect.top) * (canvas.height / rect.height);
      checkBeltTap(x, y);
    }
  }
}, { passive: false });

canvas.addEventListener("touchmove", (e) => {
  if (state === "ACT1_GATE" && e.touches && e.touches.length > 0) {
    e.preventDefault();
    moveBagToClientX(e.touches.item(0).clientX);
  }
}, { passive: false });

const origStartFocus = startLevel;
startLevel = function(lvl) {
  window.focus();
  origStartFocus(lvl);
};

function toggleMusic() {
  musicOn = !musicOn;
  document.getElementById("btn-music").textContent = musicOn ? "🎵 Music" : "🎵 Off";
  if (!musicOn && bgmTimer) { clearTimeout(bgmTimer); bgmTimer = null; monoRunning = false; }
  else if (musicOn) { startMusicLoop(); }
}


let prepCountdown = 0;



const origUpdateAct1Countdown = updateAct1;
updateAct1 = function() {
  if (prepCountdown > 0) {
    if (prepCountdown === 180 || prepCountdown === 120 || prepCountdown === 60) {
      playBeep(523.25, "sine", 0.14, 0.14);
    }
    prepCountdown--;
    if (prepCountdown === 0) {
      playBeep(1046.50, "sine", 0.25, 0.16);
    }
    playerX += (LANES[playerLane] - playerX) * 0.25;
    return;
  }
  origUpdateAct1Countdown();
};

const origDrawAct1Countdown = drawAct1;
drawAct1 = function() {
  origDrawAct1Countdown();
  if (prepCountdown > 0) {
    const W = canvas.width, H = canvas.height;
    const sec = Math.ceil(prepCountdown / 60);
    ctx.fillStyle = "rgba(15, 23, 42, 0.72)";
    ctx.beginPath(); ctx.roundRect(W/2 - 135, H/2 - 75, 270, 140, 20); ctx.fill();
    ctx.strokeStyle = "#facc15"; ctx.lineWidth = 4; ctx.stroke();

    ctx.fillStyle = "#38bdf8"; ctx.font = "bold 15px sans-serif"; ctx.textAlign = "center";
    ctx.fillText(lang === "en" ? "MEMORIZE YOUR PACK LIST!" : "GUARDA LA LISTA IN ALTO!", W/2, H/2 - 36);

    ctx.fillStyle = "#facc15"; ctx.font = "900 64px sans-serif";
    ctx.fillText(String(sec), W/2, H/2 + 28);
  }
};

let deferredPrompt = null;
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferredPrompt = e;
  const b = document.getElementById("btn-install");
  if (b) b.style.display = "inline-block";
});
function installPWA() {
  if (deferredPrompt) {
    deferredPrompt.prompt();
    deferredPrompt.userChoice.then(() => { deferredPrompt = null; });
  } else {
    alert(lang === "en"
      ? "To add Flight Rush to your Home Screen:\n1. Tap the 3 dots (⋮) or Share icon\n2. Tap Add to Home Screen / Create Shortcut"
      : "Per aggiungere Flight Rush alla schermata Home:\n1. Tocca i 3 puntini (⋮) o Condividi\n2. Tocca Aggiungi a schermata Home");
  }
}


// Request native fullscreen on mobile when starting a level
const origStartFS = startLevel;
startLevel = function(lvl) {
  const el = document.documentElement;
  if (!document.fullscreenElement && el.requestFullscreen) {
    el.requestFullscreen().catch(() => {});
  }
  origStartFS(lvl);
};
