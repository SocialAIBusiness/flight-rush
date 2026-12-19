html = open("index.html").read()
html = html.replace('<div class="badge" id="ov-badge">', '<div class="overlay-box"><div class="badge" id="ov-badge">')
html = html.replace('</div>\n      </div>\n    </div>', '</div></div>\n      </div>\n    </div>')
open("index.html", "w").write(html)

js = open("arcade.js").read()
resize_code = """
function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  const cx = canvas.width / 2;
  LANES[0] = cx - 125;
  LANES[1] = cx;
  LANES[2] = cx + 125;
  if (state === "MENU") playerX = cx;
}
window.addEventListener("resize", resizeCanvas);
resizeCanvas();
"""
js = js.replace("const LANES = new Array(88, 210, 332);", "const LANES = new Array(88, 210, 332);\n" + resize_code)

old_scene = """function drawAirportScene() {"""
new_scene = """function drawAirportScene() {
  menuTick++;
  const W = canvas.width, H = canvas.height, cx = W / 2;
  const horizon = Math.round(H * 0.44);

  // Panoramic Sky & Clouds
  const skyGrad = ctx.createLinearGradient(0, 0, 0, horizon);
  skyGrad.addColorStop(0, "#0284c7"); skyGrad.addColorStop(1, "#7dd3fc");
  ctx.fillStyle = skyGrad; ctx.fillRect(0, 0, W, horizon);

  ctx.fillStyle = "rgba(255,255,255,0.8)";
  for (let c = 0; c < 4; c++) {
    const cloudX = ((c * (W / 3) + menuTick * 0.5) % (W + 160)) - 80;
    const cloudY = 65 + (c % 2) * 38;
    ctx.beginPath(); ctx.arc(cloudX, cloudY, 28, 0, Math.PI*2); ctx.arc(cloudX+26, cloudY, 22, 0, Math.PI*2); ctx.fill();
  }

  // Animated Plane flying outside panoramic windows
  const px = (menuTick * 2.2) % (W + 140) - 70;
  const py = horizon * 0.48 - Math.sin((px / W) * Math.PI) * 45;
  ctx.font = "44px sans-serif"; ctx.textAlign = "center";
  ctx.fillText("✈️", px, py);

  // Terminal Window Mullions
  ctx.strokeStyle = "#1e293b"; ctx.lineWidth = 6;
  ctx.strokeRect(0, 0, W, horizon);
  for (let x = 140; x < W; x += 140) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, horizon); ctx.stroke();
  }

  // Departures LED Board
  const bw = Math.min(340, W - 40);
  ctx.fillStyle = "#0f172a"; ctx.fillRect(cx - bw/2, 56, bw, 46);
  ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 2; ctx.strokeRect(cx - bw/2, 56, bw, 46);
  ctx.fillStyle = "#facc15"; ctx.font = "bold 12px monospace"; ctx.textAlign = "center";
  ctx.fillText("DEPARTURES • GATE B12 • BOARDING NOW", cx, 75);
  ctx.fillStyle = "#38bdf8"; ctx.font = "11px monospace";
  ctx.fillText("EDI ✈ FCO   |   STN ✈ PMO   |   LGW ✈ MXP", cx, 93);

  // Bright Terminal Floor
  ctx.fillStyle = "#e2e8f0"; ctx.fillRect(0, horizon, W, H - horizon);
  ctx.fillStyle = "#cbd5e1"; ctx.fillRect(0, horizon, W, 26);

  // Gate B12 Desk & Hostess centered
  const deskX = cx + 65;
  ctx.fillStyle = "#0284c7"; ctx.fillRect(deskX, horizon - 22, 125, 82);
  ctx.fillStyle = "#f97316"; ctx.fillRect(deskX, horizon - 22, 125, 16);
  ctx.fillStyle = "#fff"; ctx.font = "bold 12px sans-serif";
  ctx.fillText("GATE B12", deskX + 62, horizon + 12);
  ctx.font = "48px sans-serif"; ctx.fillText("👩‍✈️", deskX + 62, horizon - 38);

  // Passengers Queue advancing to the Hostess
  queueOffset += 0.5;
  if (queueOffset >= 56) {
    queueOffset = 0; stampAnim = 24;
    if (state === "MENU" && menuTick % 140 === 0) playStamp();
  }
  const paxIcons = ["🧍‍♀️", "🧍‍♂️", "🧳", "👩‍💼", "🧔", "👵"];
  for (let i = 0; i < 6; i++) {
    const xPos = deskX - 28 - i * 56 + queueOffset;
    if (xPos > 20 && xPos < deskX - 10) {
      const bob = Math.sin((menuTick + i * 10) * 0.15) * 3;
      ctx.font = "40px sans-serif";
      ctx.fillText(paxIcons[i], xPos, horizon + 34 + bob);
    }
  }

  if (stampAnim > 0) {
    stampAnim--;
    ctx.fillStyle = "#10b981"; ctx.font = "bold 14px sans-serif";
    ctx.fillText("PASSPORT STAMPED! ✅", deskX + 55, horizon - 76 - (24 - stampAnim) * 0.5);
  }
}
def_skip = """
"""
js = js.replace(old_scene, new_scene)
# Center gameplay coordinates dynamically on full-screen canvas
js = js.replace("ctx.fillRect(0, 0, 420, 680);", "ctx.fillRect(0, 0, canvas.width, canvas.height);")
js = js.replace("[44, 166, 288].forEach((x, idx) => {", "[LANES[0]-44, LANES[1]-44, LANES[2]-44].forEach((x, idx) => {")
js = js.replace("ctx.fillRect(10, 10, 400, 56);", "ctx.fillRect(canvas.width/2 - 200, 54, 400, 56);")
js = js.replace("ctx.fillText(`LVL ${currentLevel}/5 • ITEMS: ${itemsCollected}/${targetItems}`, 22, 32);", "ctx.fillText(`LVL ${currentLevel}/5 • ITEMS: ${itemsCollected}/${targetItems}`, canvas.width/2 - 186, 76);")
js = js.replace("ctx.fillText(`BAG: ${bagWeight.toFixed(1)} / 10.0 kg`, 22, 53);", "ctx.fillText(`BAG: ${bagWeight.toFixed(1)} / 10.0 kg`, canvas.width/2 - 186, 97);")
js = js.replace("ctx.fillText(`${totalScore} PT`, 396, 43);", "ctx.fillText(`${totalScore} PT`, canvas.width/2 + 186, 87);")
js = js.replace("ctx.fillRect(0, 310, 420, 120);", "ctx.fillRect(0, 310, canvas.width, 120);")
js = js.replace("ctx.fillRect(45, 85, 330, 135);", "ctx.fillRect(canvas.width/2 - 165, 115, 330, 135);")
js = js.replace("ctx.strokeRect(45, 85, 330, 135);", "ctx.strokeRect(canvas.width/2 - 165, 115, 330, 135);")
js = js.replace("ctx.fillText(lang === \"en\" ? \"TAP YOUR SUITCASE ON THE BELT!\" : \"TOCCA LA TUA VALIGIA SUL NASTRO!\", 210, 115);", "ctx.fillText(lang === \"en\" ? \"TAP YOUR SUITCASE ON THE BELT!\" : \"TOCCA LA TUA VALIGIA SUL NASTRO!\", canvas.width/2, 145);")
js = js.replace("ctx.fillRect(185, 132, 50, 60);", "ctx.fillRect(canvas.width/2 - 25, 162, 50, 60);")
js = js.replace("ctx.strokeRect(185, 132, 50, 60);", "ctx.strokeRect(canvas.width/2 - 25, 162, 50, 60);")
js = js.replace("ctx.fillText(myBagTag, 210, 165);", "ctx.fillText(myBagTag, canvas.width/2, 195);")
js = js.replace("if (b.x > 470) beltBags.splice(i, 1);", "if (b.x > canvas.width + 60) beltBags.splice(i, 1);")
js = js.replace("ctx.fillText(lang === \"en\" ? `LEVEL ${currentLevel} FLIGHT...` : `VOLO LIVELLO ${currentLevel}...`, 210, 120);", "ctx.fillText(lang === \"en\" ? `LEVEL ${currentLevel} FLIGHT...` : `VOLO LIVELLO ${currentLevel}...`, canvas.width/2, 140);")
js = js.replace("ctx.fillText(lang === \"en\" ? \"Get ready for Baggage Claim!\" : \"Preparati al nastro bagagli!\", 210, 152);", "ctx.fillText(lang === \"en\" ? \"Get ready for Baggage Claim!\" : \"Preparati al nastro bagagli!\", canvas.width/2, 172);")
js = js.replace("const planeX = 40 + progress * 340;", "const planeX = 40 + progress * (canvas.width - 80);")
js = js.replace("ctx.fillRect(10, 10, 400, 50);", "ctx.fillRect(canvas.width/2 - 200, 54, 400, 50);")
js = js.replace("ctx.fillText(`LVL ${currentLevel}/5 • TIME: ${Math.ceil(actTimer / 60)}s`, 22, 40);", "ctx.fillText(`LVL ${currentLevel}/5 • TIME: ${Math.ceil(actTimer / 60)}s`, canvas.width/2 - 186, 84);")
js = js.replace("ctx.fillText(`BAG: ${bagsFound}/1 • ${totalScore} PT`, 396, 40);", "ctx.fillText(`BAG: ${bagsFound}/1 • ${totalScore} PT`, canvas.width/2 + 186, 84);")

open("arcade.js", "w").write(js)
print("Full-screen airport scene applied!")
