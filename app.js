/* ═══════════════════════════════════════════════════
   KAROL · FUTURISTIC UI — app.js
   ═══════════════════════════════════════════════════ */

"use strict";

/* ──────────────────────────────────────────
   REFERENCES
   ────────────────────────────────────────── */
const bgCanvas      = document.getElementById('bg-canvas');
const confCanvas    = document.getElementById('confetti-canvas');
const bgCtx         = bgCanvas.getContext('2d');
const confCtx       = confCanvas.getContext('2d');

const screen1       = document.getElementById('screen1');
const screen2       = document.getElementById('screen2');
const screen3       = document.getElementById('screen3');

const nameInput     = document.getElementById('name-input');
const btnContinue   = document.getElementById('btn-continue');
const btnYes        = document.getElementById('btn-yes');
const btnNo         = document.getElementById('btn-no');

const userNameDisplay = document.getElementById('user-name-display');
const celebNameEl     = document.getElementById('celeb-name');

let userName = '';

/* ══════════════════════════════════════════════════
   1.  BACKGROUND — NEURAL NET
   ══════════════════════════════════════════════════ */

let W, H, nodes = [];

function resizeBg() {
  W = bgCanvas.width  = window.innerWidth;
  H = bgCanvas.height = window.innerHeight;
  initNodes();
}

function initNodes() {
  nodes = [];
  const count = Math.max(40, Math.floor((W * H) / 20000));
  for (let i = 0; i < count; i++) {
    nodes.push({
      x: Math.random() * W,
      y: Math.random() * H,
      vx: (Math.random() - .5) * .45,
      vy: (Math.random() - .5) * .45,
      r:  Math.random() * 1.8 + .8,
    });
  }
}

function drawBg() {
  bgCtx.clearRect(0, 0, W, H);

  // Connections
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      const dx   = nodes[i].x - nodes[j].x;
      const dy   = nodes[i].y - nodes[j].y;
      const dist = Math.hypot(dx, dy);
      if (dist < 130) {
        const alpha = (1 - dist / 130) * .22;
        bgCtx.beginPath();
        bgCtx.moveTo(nodes[i].x, nodes[i].y);
        bgCtx.lineTo(nodes[j].x, nodes[j].y);
        bgCtx.strokeStyle = `rgba(0,245,255,${alpha})`;
        bgCtx.lineWidth = .6;
        bgCtx.stroke();
      }
    }
  }

  // Nodes
  nodes.forEach(n => {
    bgCtx.beginPath();
    bgCtx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
    bgCtx.fillStyle = 'rgba(0,245,255,.55)';
    bgCtx.fill();
    n.x += n.vx;
    n.y += n.vy;
    if (n.x < 0 || n.x > W) n.vx *= -1;
    if (n.y < 0 || n.y > H) n.vy *= -1;
  });

  requestAnimationFrame(drawBg);
}

window.addEventListener('resize', () => {
  resizeBg();
  confCanvas.width  = window.innerWidth;
  confCanvas.height = window.innerHeight;
});

resizeBg();
drawBg();

/* ══════════════════════════════════════════════════
   2.  AMBIENT PARTICLES
   ══════════════════════════════════════════════════ */

const AMBIENT_SYMBOLS = ['◈', '✦', '⬡', '◆', '▸', '♡', '★'];

function spawnAmbient() {
  const el       = document.createElement('span');
  el.className   = 'ambient-particle';
  el.textContent = AMBIENT_SYMBOLS[Math.floor(Math.random() * AMBIENT_SYMBOLS.length)];
  const size  = 10 + Math.random() * 14;
  const dur   = 5 + Math.random() * 5;
  const delay = Math.random() * 2;
  el.style.cssText = `
    left: ${Math.random() * 100}vw;
    bottom: -20px;
    font-size: ${size}px;
    color: ${Math.random() > .5 ? 'rgba(0,245,255,.28)' : 'rgba(255,45,120,.28)'};
    animation-duration: ${dur}s;
    animation-delay: ${delay}s;
  `;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), (dur + delay) * 1000 + 500);
}

setInterval(spawnAmbient, 750);

/* ══════════════════════════════════════════════════
   3.  SCREEN TRANSITIONS
   ══════════════════════════════════════════════════ */

function goTo(from, to) {
  from.classList.remove('active');
  // small delay so the fade-out starts before the new screen fades in
  setTimeout(() => to.classList.add('active'), 120);
}

/* ══════════════════════════════════════════════════
   4.  SCREEN 1 — NAME INPUT
   ══════════════════════════════════════════════════ */

function continueToQuestion() {
  const val = nameInput.value.trim();
  if (!val) {
    nameInput.classList.add('error');
    nameInput.addEventListener('animationend', () => nameInput.classList.remove('error'), { once: true });
    return;
  }
  userName = val;
  userNameDisplay.textContent = userName;
  celebNameEl.textContent     = userName + '!';

  goTo(screen1, screen2);

  // Show & position the NO button after transition
  setTimeout(() => {
    btnNo.style.display = 'block';
    placeNoButton();
  }, 300);
}

btnContinue.addEventListener('click', continueToQuestion);
nameInput.addEventListener('keydown', e => { if (e.key === 'Enter') continueToQuestion(); });

/* ══════════════════════════════════════════════════
   5.  BOTÓN "NO" — ESCAPA DEL CURSOR / DEDO
   ══════════════════════════════════════════════════ */

/*
  Estrategia:
  - Guardamos el rect del botón cada vez que se mueve.
  - En mousemove / touchmove calculamos si el cursor está cerca
    (dentro de un radio de FLEE_RADIUS px).
  - Si sí, calculamos el vector de "huida" y reubicamos el botón
    en el lado opuesto de la pantalla respetando márgenes.
  - En dispositivos táctiles usamos touchstart para el mismo efecto.
*/

const FLEE_RADIUS  = 130;   // px — distancia a la que empieza a huir
const BTN_W        = 160;   // ancho aprox del botón (px)
const BTN_H        = 54;    // alto aprox del botón
const MARGIN       = 20;    // margen mínimo del borde de pantalla

let noRect = null;

function placeNoButton(x, y) {
  const vw = window.innerWidth;
  const vh = window.innerHeight;

  let nx, ny;

  if (x !== undefined && y !== undefined) {
    // Huir en dirección opuesta al cursor
    const cx = x;
    const cy = y;
    const btnCx = noRect ? noRect.left + noRect.width  / 2 : vw / 2;
    const btnCy = noRect ? noRect.top  + noRect.height / 2 : vh / 2;

    // Vector de cursor a botón
    let dx = btnCx - cx;
    let dy = btnCy - cy;
    const len = Math.hypot(dx, dy) || 1;
    dx /= len;
    dy /= len;

    // Colocar en el lado opuesto usando la dirección normalizada
    // Proyectamos hacia el borde más lejano
    const distRight  = vw - btnCx;
    const distLeft   = btnCx;
    const distBottom = vh - btnCy;
    const distTop    = btnCy;
    const maxDist    = Math.max(distRight, distLeft, distBottom, distTop) * 0.85;

    nx = btnCx + dx * maxDist;
    ny = btnCy + dy * maxDist;
  } else {
    // Posición aleatoria inicial
    nx = MARGIN + Math.random() * (window.innerWidth  - BTN_W - MARGIN * 2);
    ny = MARGIN + Math.random() * (window.innerHeight - BTN_H - MARGIN * 2);
  }

  // Clamp dentro de la pantalla
  nx = Math.max(MARGIN, Math.min(nx, window.innerWidth  - BTN_W - MARGIN));
  ny = Math.max(MARGIN, Math.min(ny, window.innerHeight - BTN_H - MARGIN));

  btnNo.style.left       = nx + 'px';
  btnNo.style.top        = ny + 'px';
  btnNo.style.right      = 'auto';
  btnNo.style.bottom     = 'auto';
  btnNo.style.transition = 'left .18s ease, top .18s ease';

  // Actualizar rect después del reflow
  requestAnimationFrame(() => { noRect = btnNo.getBoundingClientRect(); });
}

function checkFlee(cx, cy) {
  if (!noRect) { noRect = btnNo.getBoundingClientRect(); }
  const btnCx = noRect.left + noRect.width  / 2;
  const btnCy = noRect.top  + noRect.height / 2;
  const dist  = Math.hypot(cx - btnCx, cy - btnCy);

  if (dist < FLEE_RADIUS) {
    placeNoButton(cx, cy);
    glitchQuestion();
  }
}

// Mouse
document.addEventListener('mousemove', e => {
  if (!screen2.classList.contains('active')) return;
  checkFlee(e.clientX, e.clientY);
});

// Touch — para móvil
document.addEventListener('touchmove', e => {
  if (!screen2.classList.contains('active')) return;
  const t = e.touches[0];
  checkFlee(t.clientX, t.clientY);
}, { passive: true });

document.addEventListener('touchstart', e => {
  if (!screen2.classList.contains('active')) return;
  const t = e.touches[0];
  checkFlee(t.clientX, t.clientY);
}, { passive: true });

// Si logran hacer click igual, huir
btnNo.addEventListener('click', () => placeNoButton());
btnNo.addEventListener('touchend', e => { e.preventDefault(); placeNoButton(); });

/* ── Glitch en el texto cuando el NO escapa ── */
const questionTitle = document.querySelector('.question-title');

function glitchQuestion() {
  questionTitle.style.transform = `translate(${(Math.random()-.5)*8}px, ${(Math.random()-.5)*5}px)`;
  questionTitle.style.filter    = `hue-rotate(${Math.random()*60}deg)`;
  setTimeout(() => {
    questionTitle.style.transform = '';
    questionTitle.style.filter    = '';
  }, 120);
}

/* ══════════════════════════════════════════════════
   6.  BOTÓN "SÍ" — CELEBRACIÓN
   ══════════════════════════════════════════════════ */

btnYes.addEventListener('click', celebrate);

function celebrate() {
  btnNo.style.display = 'none';
  goTo(screen2, screen3);
  confCanvas.width  = window.innerWidth;
  confCanvas.height = window.innerHeight;
  launchConfetti();
  burstEmojis();
}

/* ══════════════════════════════════════════════════
   7.  CONFETTI
   ══════════════════════════════════════════════════ */

const CONF_COLORS  = ['#00f5ff','#ff2d78','#8000ff','#ffffff','#ff75a6','#00ffbb','#ffe600'];
const CONF_SHAPES  = ['rect', 'circle', 'tri'];
let   confPieces   = [];
let   confRunning  = false;

function launchConfetti() {
  confPieces  = [];
  confRunning = true;

  for (let i = 0; i < 220; i++) {
    confPieces.push({
      x:     Math.random() * confCanvas.width,
      y:    -30 - Math.random() * 500,
      vx:    (Math.random() - .5) * 5.5,
      vy:    2.5 + Math.random() * 5,
      rot:   Math.random() * 360,
      rotV:  (Math.random() - .5) * 9,
      size:  6 + Math.random() * 12,
      color: CONF_COLORS[Math.floor(Math.random() * CONF_COLORS.length)],
      shape: CONF_SHAPES[Math.floor(Math.random() * CONF_SHAPES.length)],
    });
  }

  animateConfetti();
}

function animateConfetti() {
  if (!confRunning) return;
  confCtx.clearRect(0, 0, confCanvas.width, confCanvas.height);

  confPieces.forEach(p => {
    p.x   += p.vx;
    p.y   += p.vy;
    p.rot += p.rotV;
    p.vy  += .09;          // gravity
    if (p.y > confCanvas.height) p.y = -20;

    confCtx.save();
    confCtx.translate(p.x, p.y);
    confCtx.rotate(p.rot * Math.PI / 180);
    confCtx.fillStyle   = p.color;
    confCtx.shadowColor = p.color;
    confCtx.shadowBlur  = 7;
    confCtx.globalAlpha = .9;

    if (p.shape === 'rect') {
      confCtx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
    } else if (p.shape === 'circle') {
      confCtx.beginPath();
      confCtx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
      confCtx.fill();
    } else {
      confCtx.beginPath();
      confCtx.moveTo(0, -p.size / 2);
      confCtx.lineTo(p.size / 2, p.size / 2);
      confCtx.lineTo(-p.size / 2, p.size / 2);
      confCtx.closePath();
      confCtx.fill();
    }
    confCtx.restore();
  });

  requestAnimationFrame(animateConfetti);
}

/* ── Big emoji burst ── */
const BURST_EMOJIS = ['💖','💗','💝','💓','✨','🌟','💫','🎉','🎊','🌙','⭐','🦋'];

function burstEmojis() {
  for (let i = 0; i < 30; i++) {
    setTimeout(() => {
      const el     = document.createElement('span');
      el.className = 'ambient-particle';
      const size   = 26 + Math.random() * 34;
      const dur    = 3 + Math.random() * 3.5;
      el.textContent = BURST_EMOJIS[Math.floor(Math.random() * BURST_EMOJIS.length)];
      el.style.cssText = `
        left: ${Math.random() * 100}vw;
        bottom: -30px;
        font-size: ${size}px;
        animation-duration: ${dur}s;
        z-index: 95;
      `;
      document.body.appendChild(el);
      setTimeout(() => el.remove(), dur * 1000 + 500);
    }, i * 130);
  }
}