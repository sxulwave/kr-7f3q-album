/* Секрет с Куроми. Тексты и условие открытия не меняются.
   Тайминги объятия — в HUG, их можно подкрутить. */
(() => {
  const chibi = document.getElementById("chibi");
  if (!chibi) return;

  /* Доли клетки 1024: правый край Куроми (смотрит вправо) и левый край чиби
     (смотрит влево). По ним считается стык силуэтов, не по рамке кадра. */
  const HUG = {
    fps: 11,
    spawn: 150,
    run: 1.05,
    hug: 2.6,
    warmFrame: 3,
    sway: 6,
    faceGap: 2,
    tuck: 14,
    kuromiReach: 0.715,
    chibiReach: 0.199,
    kuromiFace: 0.688,
    chibiFace: 0.258,
    smoke: 22,
    vanishSmoke: 28,
    hearts: 6,
    skulls: 2
  };

  const KEY = "rygachki-kuromi";
  const WINDOW_MS = 2000;
  const reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const SKULL = `<svg viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" d="M16 8.2c-4 0-7 2.8-7 6.4 0 2 .9 3.7 2.2 4.8-.2.5-.4 1.2-.4 1.8 0 1 .5 1.7 1.4 1.7h1.2V25h2.1v-2.1h2.2V25h2.1v-2.1H21c.9 0 1.4-.7 1.4-1.7 0-.6-.2-1.3-.4-1.8 1.3-1.1 2.2-2.8 2.2-4.8 0-3.6-3-6.4-7.2-6.4z"/><circle cx="12.7" cy="14" r="1.35" fill="#141018"/><circle cx="19.3" cy="14" r="1.35" fill="#141018"/><path fill="#141018" d="M14.2 17.2h3.6v1.3h-1.1v1.2h-1.4v-1.2H14.2z"/><path fill="#e7a0c4" d="M16 4.4c1.7 1.3 2.4 2.4 2.4 3.2-1.1-.3-2.4-1.3-2.4-1.3s-1.3 1-2.4 1.3c0-.8.7-1.9 2.4-3.2z"/></svg>`;

  const APPEAR_T = 6 / HUG.fps;
  const HUG_T = HUG.hug;
  const GONE_T = 5 / HUG.fps;
  const marks = {
    run: APPEAR_T,
    hug: APPEAR_T + HUG.run,
    gone: APPEAR_T + HUG.run + HUG_T
  };
  const SCENE = marks.gone + GONE_T;

  const root = document.createElement("div");
  root.className = "kuromi";
  root.hidden = true;
  root.innerHTML = `<p class="kuromi__bubble" role="status"></p>`;
  const bubble = root.querySelector(".kuromi__bubble");
  const front = document.createElement("div");
  front.className = "kuromi__sprite";
  front.style.willChange = "transform";
  root.append(front);
  document.body.append(bubble);
  root.style.willChange = "transform";

  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:46;";
  const ctx = canvas.getContext("2d");
  const bits = document.createElement("div");
  bits.className = "kuromi-bits";
  const mark = document.createElement("button");
  mark.type = "button";
  mark.className = "kuromi-mark";
  mark.hidden = true;
  mark.setAttribute("aria-label", "Секрет с Куроми");
  mark.innerHTML = SKULL;
  document.body.append(canvas, root, bits, mark);

  const COLS = 8;
  const ROWS = 4;
  const ROW = { appear: 0, act: 1, hug: 2, gone: 3 };
  let sheetUrl = "";
  let shownRow = -1;
  let shownCol = -1;

  function sheetForScreen() {
    return (window.devicePixelRatio || 1) >= 1.5
      ? "img/kuromi/sprites@2x.webp"
      : "img/kuromi/sprites@1x.webp";
  }

  function preload(url) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(url);
      img.onerror = () => reject(new Error(url));
      img.src = url;
    });
  }

  const sheetReady = preload(sheetForScreen())
    .catch(() => preload("img/kuromi/sprites-hd.png"))
    .then((url) => { sheetUrl = url; });

  function paint(el, row, col, size) {
    if (!sheetUrl) return;
    if (shownRow === row && shownCol === col && el.dataset.size === String(size)) return;
    el.dataset.size = String(size);
    el.style.backgroundImage = `url("${sheetUrl}")`;
    el.style.backgroundRepeat = "no-repeat";
    el.style.backgroundSize = `${COLS * size}px ${ROWS * size}px`;
    el.style.backgroundPosition = `${-col * size}px ${-row * size}px`;
    shownRow = row;
    shownCol = col;
  }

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
  let discovery = false;
  let burstHug = false;
  let appeared = false;
  let side = "left";
  let plan = null;
  let kx = 0;
  let ky = 0;
  let kvx = 0;
  let kvy = 0;
  const smokes = [];
  const motes = [];

  function cue(detail) {
    window.dispatchEvent(new CustomEvent("kuromi:hug", { detail }));
  }

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(window.innerWidth * dpr);
    canvas.height = Math.round(window.innerHeight * dpr);
    canvas.style.width = `${window.innerWidth}px`;
    canvas.style.height = `${window.innerHeight}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function puffSmoke(x, y, big) {
    const base = big ? HUG.vanishSmoke : HUG.smoke;
    const n = Math.max(15, Math.min(32, base + Math.floor(Math.random() * 5)));
    for (let i = 0; i < n; i += 1) {
      const ang = Math.random() * Math.PI * 2;
      const speed = (big ? 36 : 18) + Math.random() * (big ? 120 : 86);
      smokes.push({
        x,
        y,
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed - (big ? 20 : 12),
        r: (big ? 28 : 12) + Math.random() * (big ? 54 : 26),
        life: (big ? 1.05 : 0.65) + Math.random() * (big ? 0.55 : 0.5),
        strong: big ? 0.82 : 0.55,
        age: 0
      });
    }
  }

  function drawSmoke(dt) {
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    for (let i = smokes.length - 1; i >= 0; i -= 1) {
      const puff = smokes[i];
      puff.age += dt;
      const k = puff.age / puff.life;
      if (k >= 1) {
        smokes.splice(i, 1);
        continue;
      }
      puff.x += puff.vx * dt;
      puff.y += puff.vy * dt;
      puff.vy -= 8 * dt;
      const alpha = (1 - k) * (puff.strong || 0.55);
      const rad = puff.r * (1 + k * 1.4);
      const g = ctx.createRadialGradient(puff.x, puff.y, 0, puff.x, puff.y, rad);
      g.addColorStop(0, `rgba(214, 176, 236, ${alpha})`);
      g.addColorStop(0.55, `rgba(128, 64, 176, ${alpha * 0.45})`);
      g.addColorStop(1, "rgba(96, 40, 150, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(puff.x, puff.y, rad, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function clearMotes() {
    motes.splice(0).forEach((mote) => mote.el.remove());
  }

  function spawnLove(x, y) {
    const total = HUG.hearts + HUG.skulls;
    for (let i = 0; i < total; i += 1) {
      const skull = i >= HUG.hearts;
      const el = document.createElement("span");
      el.className = skull ? "kuromi-bit kuromi-bit--skull" : "kuromi-bit kuromi-bit--heart";
      el.innerHTML = skull ? SKULL : "♥";
      el.style.fontSize = `${Math.max(12, Math.round((chibiBox().size || 156) * 0.12))}px`;
      const ang = -Math.PI * 0.85 + (i / total) * Math.PI * 0.7;
      const speed = 50 + Math.random() * 60;
      const mote = {
        el,
        x: x + (Math.random() - 0.5) * 16,
        y,
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed,
        life: 0,
        max: 1.2 + Math.random() * 0.4
      };
      el.style.transform = `translate3d(${mote.x}px, ${mote.y}px, 0)`;
      bits.appendChild(el);
      motes.push(mote);
    }
  }

  function stepMotes(dt) {
    for (let i = motes.length - 1; i >= 0; i -= 1) {
      const mote = motes[i];
      mote.life += dt;
      mote.x += mote.vx * dt;
      mote.y += mote.vy * dt;
      mote.vy += 28 * dt;
      const k = mote.life / mote.max;
      if (k >= 1) {
        mote.el.remove();
        motes.splice(i, 1);
        continue;
      }
      mote.el.style.transform = `translate3d(${mote.x}px, ${mote.y}px, 0) scale(${1 - k * 0.2})`;
      mote.el.style.opacity = String(1 - k);
    }
  }

  function chibiBox() {
    const rect = chibi.getBoundingClientRect();
    return {
      x: rect.left,
      y: rect.top,
      size: rect.width || 156
    };
  }

  function springTo(tx, ty, dt, lock) {
    if (lock) {
      kx += (tx - kx) * Math.min(1, dt * 16);
      ky += (ty - ky) * Math.min(1, dt * 16);
      kvx = 0;
      kvy = 0;
      return;
    }
    kvx += ((tx - kx) * 26 - kvx * 9) * dt;
    kvy += ((ty - ky) * 26 - kvy * 9) * dt;
    const speed = Math.hypot(kvx, kvy);
    if (speed > 520) {
      kvx = (kvx / speed) * 520;
      kvy = (kvy / speed) * 520;
    }
    kx += kvx * dt;
    ky += kvy * dt;
  }

  function frameAt(t, start, count, loop) {
    const i = Math.floor((t - start) * HUG.fps);
    if (i <= 0) return 0;
    if (loop) return i % count;
    return Math.min(count - 1, i);
  }

  function placeBubble(anchorX, anchorY) {
    if (!discovery || !bubble.textContent) {
      bubble.hidden = true;
      return;
    }
    bubble.hidden = false;
    const width = bubble.offsetWidth || 150;
    const height = bubble.offsetHeight || 36;
    let left = anchorX - width / 2;
    let top = anchorY - height - 12;
    const title = document.querySelector("h1");
    if (title) {
      const tr = title.getBoundingClientRect();
      const hit = left < tr.right && left + width > tr.left && top < tr.bottom && top + height > tr.top;
      if (hit) {
        const under = tr.bottom + 10;
        if (under + height < anchorY - 8) top = under;
        else left = anchorX < tr.left + tr.width / 2 ? tr.left - width - 12 : tr.right + 12;
      }
    }
    left = Math.max(8, Math.min(window.innerWidth - width - 8, left));
    top = Math.max(8, top);
    bubble.style.left = `${left}px`;
    bubble.style.top = `${top}px`;
  }

  function meetSpan(size) {
    const body = (HUG.kuromiReach - HUG.chibiReach) * size - HUG.tuck;
    const face = (HUG.kuromiFace - HUG.chibiFace) * size + HUG.faceGap;
    return Math.max(body, face);
  }

  function layoutMeet(origin) {
    const size = origin.size;
    const span = meetSpan(size);
    const spaceL = origin.x;
    const spaceR = window.innerWidth - (origin.x + size);
    side = spaceL >= spaceR ? "left" : "right";
    const minX = 4;
    const maxX = Math.max(minX, window.innerWidth - size - 4);
    let cx = origin.x;
    let kxMeet = side === "left" ? cx - span : cx + span;
    if (kxMeet < minX) {
      cx += minX - kxMeet;
    } else if (kxMeet > maxX) {
      cx -= kxMeet - maxX;
    }
    cx = Math.max(minX, Math.min(maxX, cx));
    kxMeet = side === "left" ? cx - span : cx + span;
    kxMeet = Math.max(minX, Math.min(maxX, kxMeet));
    const spawn = HUG.spawn * (size / 156);
    let spawnX = side === "left" ? kxMeet - spawn : kxMeet + spawn;
    spawnX = Math.max(minX, Math.min(maxX, spawnX));
    plan = { kx: kxMeet, cx, y: origin.y, spawnX, size, span };
  }

  function step(t, dt, reduce) {
    if (!plan) return;
    const size = plan.size;
    root.style.width = `${size}px`;
    root.style.height = `${size}px`;
    const mirror = side === "left" ? 1 : -1;
    const chibiFace = side === "left" ? -1 : 1;
    const chibiMirror = side === "left" ? 1 : -1;
    let row = ROW.appear;
    let col = 0;
    let targetX = plan.spawnX;
    let targetY = plan.y;
    let lock = false;
    let sway = 0;

    if (reduce) {
      row = ROW.hug;
      col = HUG.warmFrame;
      targetX = plan.kx;
      lock = true;
      kx = plan.kx;
      ky = plan.y;
      cue({
        x: plan.cx,
        y: plan.y,
        anim: "hug",
        frame: HUG.warmFrame,
        lock: true,
        mirror: chibiMirror
      });
    } else if (t < marks.run) {
      row = ROW.appear;
      col = frameAt(t, 0, 6, false);
      targetX = plan.spawnX;
      if (!appeared) {
        appeared = true;
        puffSmoke(plan.spawnX + size * 0.5, plan.y + size * 0.78, false);
      }
      cue({ x: plan.cx, y: plan.y, anim: "idle", lock: true });
    } else if (t < marks.hug) {
      row = ROW.act;
      col = 4 + frameAt(t, marks.run, 4, true);
      targetX = plan.kx;
      cue({ x: plan.cx, y: plan.y, anim: "idle", face: chibiFace, lock: true });
    } else if (t < marks.gone) {
      row = ROW.hug;
      const played = Math.floor((t - marks.hug) * HUG.fps);
      col = played <= HUG.warmFrame ? Math.max(0, played) : HUG.warmFrame;
      if (played > HUG.warmFrame) {
        sway = Math.sin((t - marks.hug) * 2.4) * HUG.sway * (size / 156);
      }
      lock = true;
      targetX = plan.kx;
      targetY = plan.y + sway;
      cue({
        x: plan.cx,
        y: plan.y + sway,
        anim: "hug",
        frame: col,
        lock: true,
        mirror: chibiMirror
      });
      if (!burstHug && played >= HUG.warmFrame) {
        burstHug = true;
        const meetX = side === "left"
          ? plan.kx + HUG.kuromiReach * size
          : plan.cx + (1 - HUG.chibiReach) * size;
        spawnLove(meetX, plan.y + size * 0.34);
      }
    } else {
      row = ROW.gone;
      col = frameAt(t, marks.gone, 5, false);
      lock = true;
      targetX = plan.kx;
      targetY = plan.y;
      if (!vanishBurst) {
        vanishBurst = true;
        puffSmoke(plan.kx + size * 0.5, plan.y + size * 0.62, true);
        puffSmoke(plan.kx + size * 0.5, plan.y + size * 0.38, true);
      }
      cue({
        x: plan.cx,
        y: plan.y,
        anim: "hug",
        frame: HUG.warmFrame,
        lock: true,
        mirror: chibiMirror
      });
    }

    springTo(targetX, targetY, dt, lock || reduce);
    root.style.transform = `translate3d(${kx}px, ${ky}px, 0)`;
    paint(front, row, col, size);
    front.style.transform = `scale(${mirror}, 1)`;
    front.style.transformOrigin = "50% 100%";
    if (!reduce && t >= marks.gone) bubble.hidden = true;
    else placeBubble((plan.kx + plan.cx + size) / 2, Math.min(ky, plan.y));
  }

  let vanishBurst = false;

  function frame(now) {
    if (!t0) t0 = now;
    const t = (now - t0) / 1000;
    const prev = frame.last || now;
    frame.last = now;
    const dt = Math.min(0.034, (now - prev) / 1000);
    const reduce = reduceQuery.matches;
    step(t, dt, reduce);
    if (!reduce) drawSmoke(dt);
    else ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    stepMotes(dt);
    if (t < (reduce ? 1.8 : SCENE)) raf = requestAnimationFrame(frame);
    else finish();
  }

  function finish() {
    raf = 0;
    playing = false;
    t0 = 0;
    root.hidden = true;
    bubble.hidden = true;
    cue(null);
    clearMotes();
    smokes.length = 0;
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    if (remembered()) mark.hidden = false;
  }

  function whenReady() {
    if (chibi.classList.contains("is-ready")) return Promise.resolve();
    return new Promise((resolve) => {
      const timer = window.setInterval(() => {
        if (chibi.classList.contains("is-ready")) {
          window.clearInterval(timer);
          resolve();
        }
      }, 40);
    });
  }

  function play() {
    Promise.all([sheetReady, whenReady()]).then(() => {
      discovery = !remembered();
      if (discovery) remember();
      bubble.textContent = discovery ? "Ты нашла секрет! 💜" : "";
      bubble.hidden = !discovery;
      playing = true;
      t0 = 0;
      frame.last = 0;
      burstHug = false;
      appeared = false;
      vanishBurst = false;
      shownRow = -1;
      shownCol = -1;
      clearMotes();
      smokes.length = 0;
      resizeCanvas();
      const box = chibiBox();
      layoutMeet(box);
      kx = plan.spawnX;
      ky = plan.y;
      kvx = 0;
      kvy = 0;
      root.hidden = false;
      if (!raf) raf = requestAnimationFrame(frame);
    });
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
  window.addEventListener("resize", resizeCanvas);
  window.addEventListener("pagehide", () => {
    if (raf) cancelAnimationFrame(raf);
  });
  resizeCanvas();
})();
