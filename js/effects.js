/* Готический фон, свечи, полароиды и ночные режимы.
   Альбом, календарь, счётчик, банка, чиби и Куроми здесь не управляются. */
(() => {
  const FX = {
    counts: { desktop: 48, phone: 20 },
    phoneWidth: 640,
    fog: {
      layers: 3,
      speeds: [4, 8, 12],
      alpha: [0.035, 0.05, 0.065],
      band: 0.34,
      color: "rgba(150, 150, 150, 1)"
    },
    petal: {
      desktop: 5,
      phone: 2,
      fall: [12, 26],
      sway: 16,
      spin: 0.4,
      size: [6.5, 11]
    },
    ash: {
      desktop: 14,
      phone: 5,
      fall: [7, 15],
      sway: 8,
      spin: 0.25,
      size: [1.2, 2.3]
    },
    spark: {
      life: 0.5,
      radius: [0.7, 1.8],
      gap: 12
    },
    colors: {
      petal: "#14080c",
      petalEdge: "#5c2430",
      ash: "rgba(198, 192, 188, 0.8)",
      spark: "rgba(236, 226, 220, 0.95)"
    },
    candle: { desktop: 4, phone: 2 },
    polaroid: { tilt: 4, lift: 7, ms: 280 },
    shift: { ms: 700, dim: 0.58 },
    night: {
      key: "rygachki-night",
      flashlight: 150,
      candleLight: 68,
      modes: ["day", "night", "midnight"]
    }
  };

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const root = document.documentElement;
  root.style.setProperty("--fx-shift", FX.shift.ms + "ms");
  root.style.setProperty("--fx-lift", FX.polaroid.ms + "ms");
  root.style.setProperty("--fx-up", FX.polaroid.lift + "px");
  root.style.setProperty("--fx-light", FX.night.flashlight + "px");

  const phoneQuery = window.matchMedia("(max-width: " + FX.phoneWidth + "px)");
  let phone = phoneQuery.matches;
  let width = 0;
  let height = 0;
  let pageH = window.innerHeight || 1;
  let raf = 0;
  let last = 0;
  let fogTime = 0;
  let mode = "day";
  const petals = [];
  const ash = [];
  const sparks = [];
  const pointer = {
    x: window.innerWidth * 0.5,
    y: window.innerHeight * 0.42
  };
  let lastSparkX = -999;
  let lastSparkY = -999;
  const candleLights = [];

  const canvas = document.createElement("canvas");
  canvas.className = "fx-canvas";
  canvas.setAttribute("aria-hidden", "true");
  const ctx = canvas.getContext("2d");
  document.body.append(canvas);

  const veil = document.createElement("div");
  veil.className = "fx-veil";
  veil.setAttribute("aria-hidden", "true");
  document.body.append(veil);

  const wash = document.createElement("div");
  wash.className = "fx-wash";
  wash.setAttribute("aria-hidden", "true");
  document.body.append(wash);

  const SVG = "http://www.w3.org/2000/svg";
  const shade = document.createElementNS(SVG, "svg");
  shade.setAttribute("class", "fx-shade");
  shade.setAttribute("aria-hidden", "true");
  const defs = document.createElementNS(SVG, "defs");
  const grad = document.createElementNS(SVG, "radialGradient");
  grad.setAttribute("id", "fx-hole");
  grad.setAttribute("cx", "50%");
  grad.setAttribute("cy", "50%");
  grad.setAttribute("r", "50%");
  [["0%", "#000"], ["40%", "#000"], ["100%", "#fff"]].forEach(([offset, color]) => {
    const stop = document.createElementNS(SVG, "stop");
    stop.setAttribute("offset", offset);
    stop.setAttribute("stop-color", color);
    grad.append(stop);
  });
  const mask = document.createElementNS(SVG, "mask");
  mask.setAttribute("id", "fx-shade-mask");
  mask.setAttribute("maskUnits", "userSpaceOnUse");
  const maskRect = document.createElementNS(SVG, "rect");
  maskRect.setAttribute("fill", "#fff");
  mask.append(maskRect);
  defs.append(grad, mask);
  const ink = document.createElementNS(SVG, "rect");
  ink.setAttribute("fill", "#000");
  ink.setAttribute("opacity", "0.95");
  ink.setAttribute("mask", "url(#fx-shade-mask)");
  shade.append(defs, ink);
  document.body.append(shade);

  const cursorHole = makeHole(FX.night.flashlight);
  const candleHoles = [];
  for (let i = 0; i < FX.candle.desktop; i += 1) {
    candleHoles.push(makeHole(0));
  }

  function makeHole(radius) {
    const circle = document.createElementNS(SVG, "circle");
    circle.setAttribute("fill", "url(#fx-hole)");
    circle.setAttribute("cx", "0");
    circle.setAttribute("cy", "0");
    circle.setAttribute("r", String(radius));
    mask.append(circle);
    return circle;
  }

  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

  function budget() {
    return phone ? FX.counts.phone : FX.counts.desktop;
  }

  function makeMote(kind) {
    const spec = kind === "petal" ? FX.petal : FX.ash;
    return {
      x: Math.random() * Math.max(width, 1),
      y: Math.random() * Math.max(height, 1),
      vy: rand(spec.fall[0], spec.fall[1]),
      sway: spec.sway * rand(0.45, 1),
      phase: Math.random() * Math.PI * 2,
      freq: rand(0.6, 1.3),
      rot: Math.random() * Math.PI * 2,
      spin: spec.spin * rand(-1, 1),
      size: rand(spec.size[0], spec.size[1])
    };
  }

  function refill() {
    const petalCount = phone ? FX.petal.phone : FX.petal.desktop;
    const ashCount = phone ? FX.ash.phone : FX.ash.desktop;
    while (petals.length < petalCount) petals.push(makeMote("petal"));
    while (ash.length < ashCount) ash.push(makeMote("ash"));
    petals.length = petalCount;
    ash.length = ashCount;
    const room = Math.max(0, budget() - petals.length - ash.length);
    if (sparks.length > room) sparks.length = room;
  }

  function resize() {
    phone = phoneQuery.matches;
    width = window.innerWidth;
    height = window.innerHeight;
    const panel = document.querySelector("[data-panel]");
    pageH = panel && panel.offsetHeight ? panel.offsetHeight : height || 1;
    const dpr = Math.min(window.devicePixelRatio || 1, phone ? 1.25 : 1.5);
    canvas.width = Math.max(1, Math.round(width * dpr));
    canvas.height = Math.max(1, Math.round(height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    shade.setAttribute("viewBox", "0 0 " + width + " " + height);
    maskRect.setAttribute("width", width);
    maskRect.setAttribute("height", height);
    ink.setAttribute("width", width);
    ink.setAttribute("height", height);
    refill();
    cacheCandles();
    if (reduce) drawFrame(0);
  }

  function stepMote(mote, dt) {
    mote.phase += dt * mote.freq;
    mote.x += Math.sin(mote.phase) * mote.sway * dt;
    mote.y += mote.vy * dt;
    mote.rot += mote.spin * dt;
    if (mote.y > height + 24) {
      mote.y = -24;
      mote.x = Math.random() * width;
    }
    if (mote.x < -30) mote.x = width + 20;
    if (mote.x > width + 30) mote.x = -20;
  }

  function drawFog() {
    const base = height * (1 - FX.fog.band);
    for (let i = 0; i < FX.fog.layers; i += 1) {
      const shift = fogTime * FX.fog.speeds[i];
      const y = base + i * (height * 0.035);
      const amp = 14 + i * 9;
      const wave = (x) => y + Math.sin((x + shift) * 0.007 + i * 1.4) * amp;
      ctx.beginPath();
      ctx.moveTo(-40, height + 40);
      ctx.lineTo(-40, wave(-40));
      for (let x = -40; x < width + 40; x += 12) {
        ctx.lineTo(x, wave(x));
      }
      ctx.lineTo(width + 40, wave(width + 40));
      ctx.lineTo(width + 40, height + 40);
      ctx.closePath();
      ctx.globalAlpha = FX.fog.alpha[i];
      ctx.fillStyle = FX.fog.color;
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawPetal(mote) {
    ctx.save();
    ctx.translate(mote.x, mote.y);
    ctx.rotate(mote.rot);
    ctx.scale(mote.size, mote.size * 1.35);
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = FX.colors.petal;
    ctx.strokeStyle = FX.colors.petalEdge;
    ctx.lineWidth = 0.12;
    ctx.beginPath();
    ctx.moveTo(0, -1);
    ctx.bezierCurveTo(0.9, -0.45, 0.72, 0.62, 0, 1);
    ctx.bezierCurveTo(-0.72, 0.62, -0.9, -0.45, 0, -1);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawAsh(mote) {
    ctx.save();
    ctx.translate(mote.x, mote.y);
    ctx.rotate(mote.rot);
    ctx.globalAlpha = 0.75;
    ctx.fillStyle = FX.colors.ash;
    ctx.fillRect(-mote.size, -mote.size * 0.35, mote.size * 2, mote.size * 0.7);
    ctx.restore();
  }

  function drawSparks() {
    sparks.forEach((spark) => {
      const alpha = Math.max(0, spark.life / spark.max);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = FX.colors.spark;
      ctx.beginPath();
      ctx.arc(spark.x, spark.y, spark.r, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
  }

  function drawFrame(dt) {
    if (!ctx) return;
    ctx.clearRect(0, 0, width, height);
    if (!reduce) {
      fogTime += dt;
      petals.forEach((mote) => stepMote(mote, dt));
      ash.forEach((mote) => stepMote(mote, dt));
      for (let i = sparks.length - 1; i >= 0; i -= 1) {
        sparks[i].life -= dt;
        sparks[i].x += sparks[i].vx * dt;
        sparks[i].y += sparks[i].vy * dt;
        if (sparks[i].life <= 0) sparks.splice(i, 1);
      }
    }
    drawFog();
    ash.forEach(drawAsh);
    petals.forEach(drawPetal);
    drawSparks();
    if (mode === "midnight") placeHoles();
  }

  function frame(now) {
    if (document.hidden) {
      raf = 0;
      return;
    }
    const dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    drawFrame(dt);
    raf = requestAnimationFrame(frame);
  }

  function ensureLoop() {
    if (reduce) {
      drawFrame(0);
      return;
    }
    if (document.hidden) return;
    if (!raf) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  }

  function spawnSpark(x, y) {
    const room = budget() - petals.length - ash.length;
    if (room <= 0) return;
    if (sparks.length >= room) sparks.shift();
    sparks.push({
      x: x,
      y: y,
      vx: rand(-18, 18),
      vy: rand(-22, 8),
      r: rand(FX.spark.radius[0], FX.spark.radius[1]),
      life: FX.spark.life,
      max: FX.spark.life
    });
  }

  function onPointer(event) {
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    if (reduce) {
      if (mode === "midnight") placeHoles();
      return;
    }
    const dx = event.clientX - lastSparkX;
    const dy = event.clientY - lastSparkY;
    const moved = dx * dx + dy * dy > FX.spark.gap * FX.spark.gap;
    if (event.type === "pointerdown" || moved) {
      lastSparkX = event.clientX;
      lastSparkY = event.clientY;
      spawnSpark(event.clientX, event.clientY);
    }
  }

  const panels = [...document.querySelectorAll("[data-panel]")];
  let shiftQueued = false;

  function syncShift() {
    shiftQueued = false;
    if (root.classList.contains("is-locked")) {
      veil.style.opacity = "0";
      panels.forEach((panel) => panel.style.setProperty("--fx-dim", "1"));
      return;
    }
    const page = window.scrollY / (pageH || 1);
    const index = Math.floor(page);
    const frac = page - index;
    const mist = Math.sin(Math.min(1, Math.max(0, frac)) * Math.PI);
    veil.style.opacity = reduce ? "0" : mist.toFixed(3);
    const dim = reduce ? 0.28 : FX.shift.dim;
    panels.forEach((panel, i) => {
      const near = i === index || i === index + 1;
      const fade = near ? 1 - mist * dim : 1;
      panel.style.setProperty("--fx-dim", fade.toFixed(3));
    });
  }

  function queueShift() {
    if (shiftQueued) return;
    shiftQueued = true;
    requestAnimationFrame(syncShift);
  }

  function cacheCandles() {
    candleLights.length = 0;
    document.querySelectorAll(".fx-candle").forEach((candle) => {
      if (candle.classList.contains("is-out") || candle.offsetParent === null) {
        candleLights.push(null);
        return;
      }
      const rect = candle.getBoundingClientRect();
      candleLights.push({
        x: rect.left + rect.width * 0.5,
        y: rect.top + rect.height * 0.16
      });
    });
  }

  function placeHoles() {
    cursorHole.setAttribute("cx", pointer.x);
    cursorHole.setAttribute("cy", pointer.y);
    cursorHole.setAttribute("r", FX.night.flashlight);
    candleHoles.forEach((hole, i) => {
      const light = candleLights[i];
      if (!light) {
        hole.setAttribute("r", "0");
        return;
      }
      hole.setAttribute("cx", light.x);
      hole.setAttribute("cy", light.y);
      hole.setAttribute("r", FX.night.candleLight);
    });
  }

  function buildCandle(slot) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "fx-candle";
    button.dataset.slot = String(slot);
    button.setAttribute("aria-pressed", "true");
    button.setAttribute("aria-label", "Погасить свечу");
    button.innerHTML =
      '<span class="fx-candle__glow" aria-hidden="true"></span>' +
      '<span class="fx-candle__flame" aria-hidden="true"></span>' +
      '<span class="fx-candle__smoke" aria-hidden="true"></span>' +
      '<svg class="fx-candle__body" viewBox="0 0 46 74" aria-hidden="true">' +
      '<path d="M15 16h16v46c0 4-3.2 8-8 8s-8-4-8-8V16z" fill="#f3eee6"/>' +
      '<path d="M15 16c2.4 4 13.6 4 16 0" fill="#e4d3c2"/>' +
      '<path d="M17 20h3.2v40h-3.2z" fill="rgba(110,36,48,0.18)"/>' +
      '<rect x="22" y="8" width="2" height="10" fill="#2a221f"/>' +
      "</svg>";
    button.addEventListener("click", () => toggleCandle(button));
    return button;
  }

  function toggleCandle(candle) {
    const out = candle.classList.toggle("is-out");
    candle.setAttribute("aria-pressed", out ? "false" : "true");
    candle.setAttribute("aria-label", out ? "Зажечь свечу" : "Погасить свечу");
    if (out) {
      candle.classList.remove("is-flash");
      candle.classList.remove("is-smoking");
      void candle.offsetWidth;
      candle.classList.add("is-smoking");
    } else {
      candle.classList.remove("is-smoking");
      candle.classList.add("is-flash");
      window.setTimeout(() => candle.classList.remove("is-flash"), 280);
    }
    cacheCandles();
    if (mode === "midnight") placeHoles();
  }

  for (let slot = 1; slot <= FX.candle.desktop; slot += 1) {
    document.body.append(buildCandle(slot));
  }

  const moon = document.createElement("button");
  moon.type = "button";
  moon.className = "fx-moon";
  moon.innerHTML =
    '<svg viewBox="0 0 32 32" aria-hidden="true">' +
    '<path class="fx-moon__day" fill="currentColor" d="M20.2 7.2a7.6 7.6 0 1 0 5.2 12.4 6.3 6.3 0 1 1-5.2-12.4z"/>' +
    '<path class="fx-moon__night" fill="currentColor" d="M16 6.5a9.5 9.5 0 1 0 .1 19 7.2 7.2 0 1 1-.1-19z"/>' +
    '<circle class="fx-moon__midnight" cx="16" cy="16" r="7.2" fill="currentColor"/>' +
    "</svg>";

  function moonLabel(next) {
    if (next === "night") return "Включить ночь";
    if (next === "midnight") return "Включить полночь";
    return "Вернуть обычный свет";
  }

  function applyMode(next) {
    mode = FX.night.modes.indexOf(next) >= 0 ? next : "day";
    root.dataset.night = mode;
    try { localStorage.setItem(FX.night.key, mode); } catch (error) { /* хранилище может быть закрыто */ }
    const current = FX.night.modes.indexOf(mode);
    const following = FX.night.modes[(current + 1) % FX.night.modes.length];
    moon.setAttribute("aria-label", moonLabel(following));
    if (mode === "midnight") {
      cacheCandles();
      placeHoles();
    }
  }

  let saved = "day";
  try { saved = localStorage.getItem(FX.night.key) || "day"; } catch (error) { saved = "day"; }
  applyMode(saved);
  moon.addEventListener("click", () => {
    const current = FX.night.modes.indexOf(mode);
    applyMode(FX.night.modes[(current + 1) % FX.night.modes.length]);
  });
  document.body.append(moon);

  function tiltFromId(id) {
    let hash = 2166136261;
    const text = String(id || "");
    for (let i = 0; i < text.length; i += 1) {
      hash ^= text.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    const unit = (hash >>> 0) / 4294967295;
    return unit * FX.polaroid.tilt * 2 - FX.polaroid.tilt;
  }

  function dress(img) {
    if (!img || img.closest(".polaroid")) return;
    if (!img.closest(".entry__photos")) return;
    const entry = img.closest(".entry");
    const comment = entry ? entry.querySelector(".entry__comment") : null;
    const figure = document.createElement("figure");
    figure.className = "polaroid";
    const id = img.currentSrc || img.getAttribute("src") || img.alt || "";
    figure.style.setProperty("--tilt", tiltFromId(id).toFixed(2) + "deg");
    const caption = document.createElement("figcaption");
    caption.textContent = comment ? comment.textContent.trim() : "";
    img.parentNode.insertBefore(figure, img);
    figure.append(img, caption);
    if (entry) entry.classList.add("is-polaroid");
  }

  function dressAll(rootNode) {
    rootNode.querySelectorAll(".entry__photos img").forEach(dress);
  }

  const memoryList = document.querySelector("[data-memory-list]");
  if (memoryList) {
    dressAll(memoryList);
    const observer = new MutationObserver(() => dressAll(memoryList));
    observer.observe(memoryList, { childList: true, subtree: true });
  }

  document.addEventListener("pointerdown", (event) => {
    const card = event.target.closest && event.target.closest(".polaroid");
    if (card) card.classList.add("is-held");
  }, { passive: true });

  document.addEventListener("pointerup", () => {
    document.querySelectorAll(".polaroid.is-held").forEach((card) => card.classList.remove("is-held"));
  }, { passive: true });

  document.addEventListener("pointercancel", () => {
    document.querySelectorAll(".polaroid.is-held").forEach((card) => card.classList.remove("is-held"));
  }, { passive: true });

  window.addEventListener("pointermove", onPointer, { passive: true });
  window.addEventListener("pointerdown", onPointer, { passive: true });
  window.addEventListener("resize", resize, { passive: true });
  window.addEventListener("scroll", queueShift, { passive: true });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      return;
    }
    ensureLoop();
  });
  new MutationObserver(queueShift).observe(root, { attributes: true, attributeFilter: ["class"] });

  resize();
  cacheCandles();
  syncShift();
  ensureLoop();
})();
