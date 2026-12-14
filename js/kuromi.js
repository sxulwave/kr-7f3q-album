/* Секрет с Куроми. Чиби не двигаем: только слушаем клики по ней. */
(() => {
  const chibi = document.getElementById("chibi");
  if (!chibi) return;

  const KEY = "rygachki-kuromi";
  const SCENE = 7.2;
  const WINDOW_MS = 2000;
  const reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const POSES = {
    idle: "img/kuromi/idle.png",
    wave: "img/kuromi/wave.png",
    hug: "img/kuromi/hug.png"
  };
  const SKULL = `<svg viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" d="M16 8.2c-4 0-7 2.8-7 6.4 0 2 .9 3.7 2.2 4.8-.2.5-.4 1.2-.4 1.8 0 1 .5 1.7 1.4 1.7h1.2V25h2.1v-2.1h2.2V25h2.1v-2.1H21c.9 0 1.4-.7 1.4-1.7 0-.6-.2-1.3-.4-1.8 1.3-1.1 2.2-2.8 2.2-4.8 0-3.6-3-6.4-7.2-6.4z"/><circle cx="12.7" cy="14" r="1.35" fill="#141018"/><circle cx="19.3" cy="14" r="1.35" fill="#141018"/><path fill="#141018" d="M14.2 17.2h3.6v1.3h-1.1v1.2h-1.4v-1.2H14.2z"/><path fill="#e7a0c4" d="M16 4.4c1.7 1.3 2.4 2.4 2.4 3.2-1.1-.3-2.4-1.3-2.4-1.3s-1.3 1-2.4 1.3c0-.8.7-1.9 2.4-3.2z"/></svg>`;

  const root = document.createElement("div");
  root.className = "kuromi";
  root.hidden = true;
  root.innerHTML = `<div class="kuromi__smoke" aria-hidden="true"></div><img class="kuromi__sprite" alt="" draggable="false"><p class="kuromi__bubble" role="status"></p>`;
  const smoke = root.querySelector(".kuromi__smoke");
  for (let i = 0; i < 6; i += 1) {
    const puff = document.createElement("span");
    puff.className = "kuromi__puff";
    smoke.appendChild(puff);
  }
  const puffs = [...smoke.children];
  const sprite = root.querySelector(".kuromi__sprite");
  const bubble = root.querySelector(".kuromi__bubble");
  const bits = document.createElement("div");
  bits.className = "kuromi-bits";
  const mark = document.createElement("button");
  mark.type = "button";
  mark.className = "kuromi-mark";
  mark.hidden = true;
  mark.setAttribute("aria-label", "Секрет с Куроми");
  mark.innerHTML = SKULL;
  document.body.append(root, bits, mark);

  let stubUrl = "";
  function stub() {
    if (stubUrl) return stubUrl;
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 256;
    const g = canvas.getContext("2d");
    g.fillStyle = "#1a1422";
    g.beginPath();
    g.moveTo(78, 118);
    g.lineTo(46, 28);
    g.lineTo(118, 96);
    g.fill();
    g.beginPath();
    g.moveTo(178, 118);
    g.lineTo(210, 28);
    g.lineTo(138, 96);
    g.fill();
    g.beginPath();
    g.ellipse(128, 148, 62, 70, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#e7a0c4";
    g.beginPath();
    g.ellipse(128, 108, 16, 14, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#fff6fa";
    g.beginPath();
    g.ellipse(128, 156, 36, 32, 0, 0, Math.PI * 2);
    g.fill();
    stubUrl = canvas.toDataURL("image/png");
    return stubUrl;
  }

  sprite.addEventListener("error", () => {
    if (sprite.dataset.fallback === "1") return;
    sprite.dataset.fallback = "1";
    sprite.src = stub();
  });

  function remembered() {
    try { return localStorage.getItem(KEY) === "1"; }
    catch (err) { return false; }
  }

  function remember() {
    try { localStorage.setItem(KEY, "1"); }
    catch (err) { /* приватный режим */ }
  }

  if (remembered()) mark.hidden = false;

  const hits = [];
  let playing = false;
  let raf = 0;
  let t0 = 0;
  let pose = "";
  let discovery = false;
  let nextBit = 0;
  const motes = [];

  function smooth(v) {
    const x = Math.max(0, Math.min(1, v));
    return x * x * (3 - 2 * x);
  }

  function clearMotes() {
    motes.splice(0).forEach((mote) => mote.el.remove());
  }

  function showPose(name) {
    if (pose === name) return;
    pose = name;
    sprite.dataset.fallback = "";
    sprite.src = POSES[name];
  }

  function place(hug, reduce) {
    const rect = chibi.getBoundingClientRect();
    const size = rect.width || 156;
    root.style.width = `${size}px`;
    root.style.height = `${size}px`;
    const overlap = (reduce ? 0.42 : 0.04 + hug * 0.46) * size;
    let x = rect.left - size + overlap;
    let face = -1;
    if (x < 8) {
      x = rect.right - overlap;
      face = 1;
    }
    let y = rect.bottom - size;
    x = Math.max(8, Math.min(window.innerWidth - size - 8, x));
    y = Math.max(8, Math.min(window.innerHeight - size - 8, y));
    root.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    return face;
  }

  function spawn(now) {
    const rect = root.getBoundingClientRect();
    const skull = motes.length % 2 === 1;
    const el = document.createElement("span");
    el.className = skull ? "kuromi-bit kuromi-bit--skull" : "kuromi-bit kuromi-bit--heart";
    el.innerHTML = skull ? SKULL : "♥";
    const mote = {
      el,
      x: rect.left + rect.width * (0.15 + Math.random() * 0.75),
      y: rect.top + rect.height * 0.42,
      vx: (Math.random() - 0.35) * 80,
      vy: -46 - Math.random() * 70,
      life: 0,
      max: 1.15 + Math.random() * 0.55,
      born: now
    };
    el.style.transform = `translate3d(${mote.x}px, ${mote.y}px, 0)`;
    bits.appendChild(el);
    motes.push(mote);
  }

  function stepMotes(dt) {
    for (let i = motes.length - 1; i >= 0; i -= 1) {
      const mote = motes[i];
      mote.life += dt;
      mote.x += mote.vx * dt;
      mote.y += mote.vy * dt;
      mote.vy += 22 * dt;
      const k = mote.life / mote.max;
      if (k >= 1) {
        mote.el.remove();
        motes.splice(i, 1);
        continue;
      }
      mote.el.style.transform = `translate3d(${mote.x}px, ${mote.y}px, 0) scale(${1 - k * 0.25})`;
      mote.el.style.opacity = String(1 - k);
    }
  }

  function step(t) {
    const reduce = reduceQuery.matches;
    const appear = reduce ? 1 : smooth(t / 0.6);
    const leave = reduce ? (t > 6.5 ? 1 : 0) : smooth((t - 5.95) / 1.15);
    const shown = appear * (1 - leave);
    const hug = reduce ? 0.5 : smooth((t - 2.45) / 0.85);
    const face = place(hug, reduce);
    showPose(t < 0.55 ? "idle" : (t < 2.9 ? "wave" : "hug"));

    const wave = reduce || t > 2.9 ? 0 : Math.sin(t * 8.2) * 7;
    const bob = reduce ? 0 : Math.sin(t * 5.5) * 3;
    sprite.style.transform = `translate3d(0, ${bob}px, 0) rotate(${wave}deg) scaleX(${face})`;
    sprite.style.opacity = String(Math.max(0, shown));

    const smokeAmt = reduce ? 0 : Math.max(1 - appear, leave);
    puffs.forEach((puff, index) => {
      const spread = (index - 2.5) * 14 * smokeAmt;
      const scale = 0.4 + smokeAmt * (1.15 + (index % 3) * 0.28);
      puff.style.transform = `translate3d(${spread}px, ${-10 * smokeAmt}px, 0) scale(${scale})`;
      puff.style.opacity = String(Math.min(0.8, smokeAmt));
    });

    if (discovery) {
      const fade = reduce
        ? (t < 5.3 ? 1 : 0)
        : Math.min(1, smooth(t / 0.35) * (1 - smooth((t - 4.9) / 0.75)));
      bubble.style.opacity = String(fade * Math.min(1, shown + 0.35));
    } else {
      bubble.style.opacity = "0";
    }

    if (!reduce && t > 0.75 && t < 6.15 && motes.length < 16 && t >= nextBit) {
      nextBit = t + 0.2;
      spawn(t);
    }
  }

  function frame(now) {
    if (!t0) t0 = now;
    const t = (now - t0) / 1000;
    const prev = frame.last || now;
    frame.last = now;
    const dt = Math.min(0.05, (now - prev) / 1000);
    step(t);
    stepMotes(dt);
    if (t < SCENE) raf = requestAnimationFrame(frame);
    else finish();
  }

  function finish() {
    raf = 0;
    playing = false;
    t0 = 0;
    root.hidden = true;
    sprite.style.opacity = "0";
    clearMotes();
    if (remembered()) mark.hidden = false;
  }

  function play() {
    discovery = !remembered();
    if (discovery) remember();
    bubble.textContent = discovery ? "Ты нашла секрет! 💜" : "";
    playing = true;
    t0 = 0;
    pose = "";
    nextBit = 0;
    frame.last = 0;
    clearMotes();
    root.hidden = false;
    if (!raf) raf = requestAnimationFrame(frame);
  }

  document.addEventListener("pointerdown", (event) => {
    if (event.button > 0 || event.isPrimary === false) return;
    const target = event.target;
    if (target && target.closest && target.closest(".kuromi-mark, button, a, input, textarea, select, label, [data-date]")) {
      hits.length = 0;
      return;
    }
    if (playing) return;
    const rect = chibi.getBoundingClientRect();
    const pad = 12;
    const inside = event.clientX >= rect.left - pad
      && event.clientX <= rect.right + pad
      && event.clientY >= rect.top - pad
      && event.clientY <= rect.bottom + pad;
    if (!inside || rect.width < 8) {
      hits.length = 0;
      return;
    }
    const now = performance.now();
    hits.push(now);
    while (hits.length && now - hits[0] > WINDOW_MS) hits.shift();
    if (hits.length >= 5) {
      hits.length = 0;
      play();
    }
  });

  mark.addEventListener("click", () => play());
  window.addEventListener("pagehide", () => {
    if (raf) cancelAnimationFrame(raf);
  });
})();
