import { createBall, kineticEnergy, stepPhysics } from "./physics.js";

const $ = (selector) => document.querySelector(selector);
const canvas = $("#simulation-canvas");
const ctx = canvas.getContext("2d");
const wrap = $("#canvas-wrap");
const playButton = $("#play-button");
const playIcon = $("#play-icon");
const playLabel = $("#play-label");
const gravitySlider = $("#gravity-slider");
const massSlider = $("#mass-slider");
const restitutionSlider = $("#restitution-slider");
const colors = ["#8ee5c0", "#ff9a79", "#b5a5ff", "#79c9ed", "#f3cd78", "#eb86b5"];
const fixedStep = 1 / 120;
let width = 1;
let height = 1;
let gravity = 420;
let restitution = 0.85;
let running = true;
let balls = [];
let selected = null;
let dragging = null;
let lastTime = 0;
let accumulator = 0;
let lastCollisions = 0;
let added = 0;

function updateRange(input) {
  const fraction = (Number(input.value) - Number(input.min)) / (Number(input.max) - Number(input.min));
  input.style.setProperty("--fill", `${fraction * 100}%`);
}
function updateMass() {
  $("#mass-output").innerHTML = `${Number(massSlider.value).toFixed(1)} <small>kg</small>`;
  updateRange(massSlider);
}
function updateRestitution(value, mode = "custom") {
  restitution = Math.max(0, Math.min(1, Number(value)));
  restitutionSlider.value = restitution.toFixed(2);
  $("#restitution-output").textContent = restitution.toFixed(2);
  $("#restitution-value").textContent = `e = ${restitution.toFixed(2)}`;
  document.querySelectorAll("[data-mode]").forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.mode === mode));
  });
  updateRange(restitutionSlider);
}
function selectBall(ball) {
  selected = ball;
  if (ball) {
    massSlider.value = String(Math.max(1, Math.min(10, Math.round(ball.mass * 2) / 2)));
    $("#mass-note").textContent = "Mass applies to the selected ball. New balls use this value.";
  } else {
    $("#mass-note").textContent = "Choose a ball to change its mass. This is the default for new balls.";
  }
  updateMass();
}
function updateReadouts(collisions = 0) {
  $("#object-count").textContent = String(balls.length).padStart(2, "0");
  $("#collision-count").textContent = String(collisions).padStart(2, "0");
  $("#energy-value").textContent = kineticEnergy(balls).toFixed(2);
}
function resize() {
  const rect = wrap.getBoundingClientRect();
  const scale = Math.min(window.devicePixelRatio || 1, 2);
  width = Math.max(rect.width, 1);
  height = Math.max(rect.height, 1);
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  for (const ball of balls) {
    ball.x = Math.max(ball.radius, Math.min(width - ball.radius, ball.x));
    ball.y = Math.max(ball.radius, Math.min(height - ball.radius, ball.y));
  }
  draw();
}
function resetScene() {
  const layout = [[.18,.32,1.4,.2,21,"#8ee5c0"],[.41,.22,-.7,.1,26,"#ff9a79"],[.68,.34,-.2,0,17,"#b5a5ff"],[.83,.2,.4,.15,22,"#79c9ed"],[.54,.52,.3,-.1,19,"#f3cd78"]];
  balls = layout.map(([x,y,vx,vy,radius,color]) => createBall({
    x: Math.max(radius, width * x), y: Math.max(radius, height * y),
    vx: vx * 90, vy: vy * 60, radius, mass: Math.max(1, (radius / 20) ** 2 * 2.2), color,
  }));
  selectBall(balls[0]);
  $("#canvas-hint").classList.add("hidden");
  lastCollisions = 0;
  updateReadouts();
  draw();
}
function addBall(x = width * (.35 + Math.random() * .3), y = 45 + Math.random() * Math.max(20, height * .24)) {
  const radius = 15 + Math.random() * 12;
  const ball = createBall({ x: Math.max(radius, Math.min(width - radius, x)), y: Math.max(radius, Math.min(height - radius, y)),
    vx: (Math.random() - .5) * 100, vy: (Math.random() - .5) * 40, radius,
    mass: Number(massSlider.value), color: colors[added++ % colors.length] });
  balls.push(ball);
  selectBall(ball);
  $("#canvas-hint").classList.add("hidden");
  updateReadouts();
  draw();
}
function drawBackground() {
  ctx.clearRect(0, 0, width, height);
  const gradient = ctx.createLinearGradient(0, 0, width, height);
  gradient.addColorStop(0, "#0b1c29"); gradient.addColorStop(1, "#081521");
  ctx.fillStyle = gradient; ctx.fillRect(0, 0, width, height);
  ctx.beginPath(); ctx.strokeStyle = "rgba(143,176,193,.055)"; ctx.lineWidth = 1;
  for (let x = 34; x < width; x += 34) { ctx.moveTo(x, 0); ctx.lineTo(x, height); }
  for (let y = 34; y < height; y += 34) { ctx.moveTo(0, y); ctx.lineTo(width, y); }
  ctx.stroke(); ctx.strokeStyle = "rgba(142,229,192,.13)"; ctx.strokeRect(.5, .5, width - 1, height - 1);
}
function drawBall(ball) {
  ctx.save();
  ctx.shadowColor = `${ball.color}55`; ctx.shadowBlur = selected === ball ? 22 : 14;
  const glow = ctx.createRadialGradient(ball.x - ball.radius * .34, ball.y - ball.radius * .4, ball.radius * .08, ball.x, ball.y, ball.radius * 1.3);
  glow.addColorStop(0, "#ffffff"); glow.addColorStop(.12, ball.color); glow.addColorStop(1, `${ball.color}9c`);
  ctx.beginPath(); ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2); ctx.fillStyle = glow; ctx.fill();
  ctx.shadowBlur = 0; ctx.lineWidth = selected === ball ? 2 : 1;
  ctx.strokeStyle = selected === ball ? "rgba(255,255,255,.9)" : "rgba(255,255,255,.35)"; ctx.stroke();
  if (selected === ball) {
    ctx.beginPath(); ctx.arc(ball.x, ball.y, ball.radius + 5, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(142,229,192,.34)"; ctx.setLineDash([3, 5]); ctx.stroke(); ctx.setLineDash([]);
  }
  ctx.restore();
}
function draw() {
  if (!ctx || width <= 1 || height <= 1) return;
  drawBackground(); balls.forEach(drawBall); updateReadouts(lastCollisions);
}
function animate(timestamp) {
  if (!lastTime) lastTime = timestamp;
  const elapsed = Math.min((timestamp - lastTime) / 1000, .05); lastTime = timestamp;
  if (running && !dragging) {
    accumulator += elapsed; lastCollisions = 0; let steps = 0;
    while (accumulator >= fixedStep && steps < 8) {
      lastCollisions += stepPhysics(balls, { dt: fixedStep, gravity, restitution, width, height });
      accumulator -= fixedStep; steps += 1;
    }
    if (steps === 8) accumulator = 0;
  } else lastCollisions = 0;
  draw(); requestAnimationFrame(animate);
}
function pointFromEvent(event) {
  const rect = canvas.getBoundingClientRect(); return { x: event.clientX - rect.left, y: event.clientY - rect.top };
}
function ballAt(point) {
  for (let i = balls.length - 1; i >= 0; i -= 1) {
    const ball = balls[i]; if (Math.hypot(point.x - ball.x, point.y - ball.y) <= ball.radius + 4) return ball;
  }
  return null;
}
canvas.addEventListener("pointerdown", (event) => {
  const point = pointFromEvent(event); const ball = ballAt(point);
  canvas.setPointerCapture(event.pointerId);
  if (!ball) { dragging = { spawn: point }; return; }
  selectBall(ball); dragging = { ball, previous: point }; canvas.style.cursor = "grabbing";
});
canvas.addEventListener("pointermove", (event) => {
  if (!dragging) { canvas.style.cursor = ballAt(pointFromEvent(event)) ? "grab" : "crosshair"; return; }
  if (dragging.spawn) return;
  const point = pointFromEvent(event); const ball = dragging.ball;
  ball.x = Math.max(ball.radius, Math.min(width - ball.radius, point.x));
  ball.y = Math.max(ball.radius, Math.min(height - ball.radius, point.y));
  ball.vx = Math.max(-900, Math.min(900, (point.x - dragging.previous.x) * 60));
  ball.vy = Math.max(-900, Math.min(900, (point.y - dragging.previous.y) * 60));
  dragging.previous = point; draw();
});
function endDrag(event) {
  if (!dragging) return;
  if (dragging.spawn) { const point = pointFromEvent(event); addBall(point.x, point.y); }
  dragging = null; canvas.style.cursor = "crosshair";
}
canvas.addEventListener("pointerup", endDrag); canvas.addEventListener("pointercancel", endDrag);
playButton.addEventListener("click", () => {
  running = !running; playButton.setAttribute("aria-pressed", String(running));
  playIcon.textContent = running ? "Ⅱ" : "▶"; playLabel.textContent = running ? "Pause" : "Resume";
  $("#run-state").textContent = running ? "SIMULATION RUNNING" : "SIMULATION PAUSED";
  $("#run-state").previousElementSibling.style.background = running ? "var(--mint)" : "var(--coral)";
});
$("#reset-button").addEventListener("click", () => {
  gravity = 420; gravitySlider.value = "420"; $("#gravity-output").innerHTML = "420 <small>px/s²</small>";
  updateRange(gravitySlider); updateRestitution(.85); resetScene(); accumulator = 0;
});
$("#add-button").addEventListener("click", () => addBall());
gravitySlider.addEventListener("input", () => { gravity = Number(gravitySlider.value); $("#gravity-output").innerHTML = `${gravity} <small>px/s²</small>`; updateRange(gravitySlider); });
massSlider.addEventListener("input", () => { if (selected) selected.mass = Number(massSlider.value); updateMass(); draw(); });
restitutionSlider.addEventListener("input", () => updateRestitution(restitutionSlider.value));
document.querySelectorAll("[data-mode]").forEach((button) => button.addEventListener("click", () => {
  updateRestitution(button.dataset.mode === "elastic" ? 1 : .55, button.dataset.mode);
}));
document.addEventListener("keydown", (event) => {
  const target = event.target;
  if (target?.matches("input,button")) return;
  if (event.key.toLowerCase() === "a") addBall();
  if (event.code === "Space") { event.preventDefault(); playButton.click(); }
});
window.addEventListener("resize", resize);
new ResizeObserver(resize).observe(wrap);
resize(); resetScene(); updateRestitution(.85); updateRange(gravitySlider); requestAnimationFrame(animate);
