/* Чиби-аватар.
   Скорость бега — RUN_SPEED, пикселей в секунду.
   Размер на экране — переменная --chibi-size у .chibi в css/styles.css. */
(() => {
  const RUN_SPEED = 520;
  const CHASE_DISTANCE = 120;
  const CHASE_STOP = 96;
  const IDLE_WAVE_AFTER = 5;
  const RUN_FRAME_STRIDE = 42;

  const COLS = 6;
  const ROW = { run: 0, jump: 1, idle: 2, act: 3 };
  const JUMP_BAKED = [0, 18, 78, 0];
  const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 20.5s-6.4-4.1-8.9-7.8C1.2 10.2 1.4 7 3.6 5.6c1.8-1.2 4-.9 5.3.6L12 9.2l3.1-3c1.3-1.5 3.5-1.8 5.3-.6 2.2 1.4 2.4 4.6.5 7.1-2.5 3.7-8.9 7.8-8.9 7.8z"/></svg>';
  const BAT = '<svg viewBox="0 0 32 16" aria-hidden="true"><path fill="currentColor" d="M16 7.5C15 4.8 13.2 3 10.6 3 8.8 4.8 8.7 6.6 10.4 7.4 7.6 8.2 4.2 7.4 1.5 4.8 3.2 10 6.8 11.6 10.6 10.6 11.5 12.4 14 13.2 16 11.4 18 13.2 20.5 12.4 21.4 10.6 25.2 11.6 28.8 10 30.5 4.8 27.8 7.4 24.4 8.2 21.6 7.4 23.3 6.6 23.2 4.8 21.4 3 18.8 3 17 4.8 16 7.5z"/></svg>';

  const reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const phoneQuery = window.matchMedia("(hover: none)");
  const root = document.getElementById("chibi");
  const memory = document.getElementById("memory");
  if (!root || !memory) return;

  const liftEl = root.querySelector(".chibi__lift");
  const sprite = root.querySelector(".chibi__sprite");
  const shadow = root.querySelector(".chibi__shadow");
  const bubbleEl = root.querySelector(".chibi__bubble");
  const fx = root.querySelector(".chibi__fx");
  const dialog = memory.querySelector(".memory__dialog");

  let reduce = reduceQuery.matches;
  let phone = phoneQuery.matches;
  let useSheet = true;
  let size = 156;
  let x = 0;
  let y = 0;
  let face = -1;
  let front = true;
  let liftY = 0;
  let sx = 1;
  let sy = 1;
  let wantSX = 1;
  let wantSY = 1;
  let state = "wave";
  let animT = 0;
  let intro = true;
  let introT = 0;
  let greet = true;
  let pageT = 0;
  let bubble = 1;
  let bubbleV = 0;
  let idleFor = 0;
  let waveLeft = 0;
  let breathT = 0;
  let blinkIn = 2.6;
  let blinking = 0;
  let swayIn = 5.2;
  let swaying = 0;
  let runTravel = 0;
  let hovering = false;
  let chasing = false;
  let pointer = null;
  let introOrigin = null;
  let errand = null;
  let gaze = null;
  let jump = null;
  let last = 0;
  let frameKey = "";
  const motes = [];

  function measure() {
    size = root.offsetWidth || size;
    frameKey = "";
  }

  function homePos() {
    const margin = size < 140 ? 8 : 16;
    return {
      x: window.innerWidth - size - margin,
      y: window.innerHeight - size - margin
    };
  }

  function clampGoal(gx, gy) {
    return {
      x: Math.max(4, Math.min(window.innerWidth - size - 4, gx)),
      y: Math.max(4, Math.min(window.innerHeight - size - 4, gy))
    };
  }

  function memoryOpen() {
    return !memory.hidden && memory.classList.contains("is-open");
  }

  function perchPoint() {
    const rect = dialog.getBoundingClientRect();
    const spot = clampGoal(rect.left - size * 0.55, rect.bottom - size * 0.28);
    return spot;
  }

  function showFrame(row, col) {
    const key = (useSheet ? "s" : "p") + row + ":" + col + ":" + size;
    if (key === frameKey) return;
    frameKey = key;
    if (!useSheet) {
      const pose = row === ROW.jump
        ? "img/chibi-jump.png"
        : row === ROW.act
          ? (col >= 3 ? "img/chibi-point.png" : "img/chibi-wave.png")
          : "img/chibi-idle.png";
      sprite.style.backgroundImage = `url("${pose}")`;
      sprite.style.backgroundSize = "contain";
      sprite.style.backgroundPosition = "center bottom";
      return;
    }
    sprite.style.backgroundPosition = `${-col * size}px ${-row * size}px`;
  }

  function beginJump(dest, kind) {
    const spot = clampGoal(dest.x, dest.y);
    jump = {
      fromX: x,
      fromY: y,
      toX: spot.x,
      toY: spot.y,
      t: 0,
      duration: 0.78,
      height: Math.max(70, Math.min(120, size * 0.7)),
      kind,
      burstA: false,
      burstB: false
    };
    if (Math.abs(spot.x - x) > 8) face = spot.x > x ? 1 : -1;
    state = "jump";
    animT = 0;
  }

  function spawnMotes(hearts, bats) {
    if (reduce) return;
    for (let i = 0; i < hearts + bats; i += 1) {
      const kind = i < hearts ? "heart" : "bat";
      const el = document.createElement("span");
      el.className = "chibi__mote"
        + (kind === "bat" ? " chibi__mote--bat" : (i % 2 ? " chibi__mote--rose" : ""));
      el.innerHTML = kind === "bat" ? BAT : HEART;
      fx.appendChild(el);
      const ang = -Math.PI * 0.95 + Math.random() * Math.PI * 0.9;
      const speed = 34 + Math.random() * 70;
      motes.push({
        el,
        x: size * (0.4 + Math.random() * 0.2),
        y: size * 0.36,
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed,
        life: 0.72 + Math.random() * 0.38,
        age: 0
      });
    }
  }

  function moveToward(tx, ty, dt) {
    const goal = clampGoal(tx, ty);
    const dx = goal.x - x;
    const dy = goal.y - y;
    const dist = Math.hypot(dx, dy);
    if (dist < 2.5) {
      x = goal.x;
      y = goal.y;
      return true;
    }
    const step = Math.min(dist, RUN_SPEED * dt);
    x += (dx / dist) * step;
    y += (dy / dist) * step;
    if (Math.abs(dx) > 4) face = dx > 0 ? 1 : -1;
    runTravel += step;
    return false;
  }

  function cancelGreet() {
    intro = false;
    greet = false;
    bubble = 0;
  }

  function noteActivity() {
    idleFor = 0;
  }

  function controlOf(target) {
    if (!target || !target.closest) return null;
    const el = target.closest("button, [data-date]");
    if (!el || el.disabled) return null;
    return el;
  }

  function gazeSpot() {
    const below = gaze.y + (gaze.h || 0) - size * 0.28;
    let gx = gaze.x - size * 0.55;
    if (gx < 6) gx = gaze.x + (gaze.w || 0) - size * 0.2;
    return clampGoal(gx, below);
  }

  function chooseFree(dt) {
    if (gaze) {
      const spot = gazeSpot();
      const dist = Math.hypot(spot.x - x, spot.y - y);
      if (dist > 5) {
        state = "run";
        moveToward(spot.x, spot.y, dt);
        return;
      }
      x = spot.x;
      y = spot.y;
      if (state !== "point") animT = 0;
      state = "point";
      face = (gaze.x + (gaze.w || 0) * 0.5) > x + size * 0.5 ? 1 : -1;
      return;
    }

    if (errand) {
      const goal = errand.phase === "back" ? homePos() : errand;
      state = "run";
      const arrived = moveToward(goal.x, goal.y, dt);
      if (arrived && errand.phase === "to") beginJump({ x, y }, "errand");
      else if (arrived && errand.phase === "back") {
        errand = null;
        state = "idle";
        idleFor = 0;
      }
      return;
    }

    if (hovering) {
      if (state !== "point") animT = 0;
      state = "point";
      idleFor = 0;
      return;
    }

    if (intro) {
      if (state !== "wave") animT = 0;
      state = "wave";
      introT += dt;
      if (introT <= 1.8) return;
      intro = false;
      state = "idle";
      animT = 0;
    }

    if (!phone && pointer) {
      const feetX = x + size * 0.5;
      const feetY = y + size * 0.88;
      const dx = pointer.x - feetX;
      const dy = pointer.y - feetY;
      const dist = Math.hypot(dx, dy);
      const gate = chasing ? CHASE_STOP : CHASE_DISTANCE;
      if (dist > gate) {
        chasing = true;
        state = "run";
        const nx = dx / dist;
        const ny = dy / dist;
        moveToward(
          pointer.x - nx * CHASE_STOP - size * 0.5,
          pointer.y - ny * CHASE_STOP - size * 0.88,
          dt
        );
        return;
      }
      chasing = false;
    }

    idleFor += dt;
    if (state === "wave") {
      waveLeft -= dt;
      if (waveLeft <= 0) {
        state = "idle";
        idleFor = 0;
      }
      return;
    }

    if (idleFor > IDLE_WAVE_AFTER) {
      state = "wave";
      animT = 0;
      waveLeft = 1.7;
      return;
    }

    state = "idle";
  }

  function stepJump(dt) {
    jump.t += dt / jump.duration;
    const p = Math.min(1, jump.t);
    const ease = p < 0.5 ? 2 * p * p : 1 - ((-2 * p + 2) ** 2) / 2;
    x = jump.fromX + (jump.toX - jump.fromX) * ease;
    y = jump.fromY + (jump.toY - jump.fromY) * ease;
    const arc = Math.sin(p * Math.PI) * jump.height;
    const frame = p < 0.16 ? 0 : p < 0.34 ? 1 : p < 0.78 ? 2 : 3;
    liftY = JUMP_BAKED[frame] * (size / 512) - arc;
    if (frame === 0) { wantSX = 1.06; wantSY = 0.92; }
    else if (frame === 1) { wantSX = 0.94; wantSY = 1.08; }
    else if (frame === 3) { wantSX = 1.08; wantSY = 0.9; }
    else { wantSX = 1; wantSY = 0.98; }
    front = false;
    showFrame(ROW.jump, frame);
    if (!jump.burstA && p > 0.22) {
      jump.burstA = true;
      spawnMotes(5, 3);
    }
    if (!jump.burstB && p > 0.8) {
      jump.burstB = true;
      spawnMotes(3, 1);
    }
    if (jump.t <= 1.12) return;
    const kind = jump.kind;
    jump = null;
    liftY = 0;
    wantSX = 1;
    wantSY = 1;
    if ((kind === "perch" || kind === "cheer") && memoryOpen()) state = "perch";
    else if (kind === "errand" && errand) {
      errand.phase = "back";
      state = "run";
    } else {
      state = "idle";
      idleFor = 0;
    }
  }

  function playIdle(dt) {
    breathT += dt;
    if (swaying > 0) {
      const elapsed = 0.9 - swaying;
      swaying -= dt;
      const seq = [0, 3, 1, 3, 0];
      showFrame(ROW.idle, seq[Math.min(seq.length - 1, Math.floor(elapsed / 0.18))]);
      return;
    }
    if (blinking > 0) {
      blinking -= dt;
      showFrame(ROW.idle, 2);
      return;
    }
    blinkIn -= dt;
    swayIn -= dt;
    if (swayIn <= 0) {
      swaying = 0.9;
      swayIn = 5.4;
    } else if (blinkIn <= 0) {
      blinking = 0.14;
      blinkIn = 3.1 + Math.random() * 1.6;
    }
    showFrame(ROW.idle, Math.floor(breathT / 1.45) % 2);
  }

  function stepAnim(dt) {
    if (state !== "jump") {
      wantSX = 1;
      wantSY = 1;
      liftY += (0 - liftY) * Math.min(1, dt * 10);
    }
    sx += (wantSX - sx) * Math.min(1, dt * 14);
    sy += (wantSY - sy) * Math.min(1, dt * 14);

    if (state === "jump") return;
    if (state === "run") {
      front = false;
      showFrame(ROW.run, Math.floor(runTravel / RUN_FRAME_STRIDE) % 6);
      return;
    }
    if (state === "point") {
      front = true;
      animT += dt;
      showFrame(ROW.act, 3 + (Math.floor(animT / 0.34) % 2));
      return;
    }
    if (state === "wave") {
      front = true;
      animT += dt;
      const seq = [0, 1, 2, 1, 2, 1, 2];
      showFrame(ROW.act, seq[Math.floor(animT / 0.2) % seq.length]);
      return;
    }
    front = false;
    if (state === "idle") face = (x + size * 0.5) < window.innerWidth * 0.5 ? 1 : -1;
    if (state === "perch") face = 1;
    playIdle(dt);
  }

  function stepMotes(dt) {
    for (let i = motes.length - 1; i >= 0; i -= 1) {
      const mote = motes[i];
      mote.age += dt;
      mote.x += mote.vx * dt;
      mote.y += mote.vy * dt;
      mote.vy -= 16 * dt;
      const left = 1 - mote.age / mote.life;
      if (left <= 0) {
        mote.el.remove();
        motes.splice(i, 1);
        continue;
      }
      mote.el.style.opacity = String(left);
      mote.el.style.transform = `translate3d(${mote.x}px, ${mote.y}px, 0) scale(${0.65 + left * 0.5})`;
    }
  }

  const greetingText = bubbleEl.textContent;
  let specialQueued = false;
  let specialUntil = 0;
  let showingSpecial = false;

  function stepBubble(dt) {
    pageT += dt;
    if (specialQueued && !(greet && pageT < 3.6)) {
      specialQueued = false;
      bubbleEl.textContent = "Сегодня особенный день 🖤";
      specialUntil = pageT + 4.6;
      if (!reduce && !jump) beginJump({ x, y }, "cheer");
    }
    showingSpecial = specialUntil > pageT;
    const greetOn = greet && pageT < 3.6;
    bubble = greetOn || showingSpecial ? 1 : 0;
    if (!showingSpecial && bubbleEl.textContent !== greetingText) {
      bubbleEl.textContent = greetingText;
    }
    bubbleV += (bubble - bubbleV) * Math.min(1, dt * 9);
    bubbleEl.style.opacity = String(bubbleV);
    bubbleEl.style.transform = `translate3d(0, ${-30 - bubbleV * 14}px, 0) scale(${0.96 + bubbleV * 0.04})`;
  }

  function apply() {
    root.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    liftEl.style.transform = `translate3d(0, ${liftY}px, 0)`;
    const mirror = front ? 1 : face;
    sprite.style.transform = `scale(${mirror * sx}, ${sy})`;
    const air = jump ? Math.sin(Math.min(1, jump.t) * Math.PI) : 0;
    const scale = 1 - air * 0.36;
    shadow.style.opacity = String(0.9 - air * 0.55);
    shadow.style.transform = `translate3d(-50%, 0, 0) scale(${scale}, ${0.82 + scale * 0.18})`;
  }

  function tick(now) {
    if (!last) last = now;
    const dt = Math.min(0.034, (now - last) / 1000);
    last = now;

    const open = memoryOpen();
    root.classList.toggle("is-front", !memory.hidden);

    if (reduce) {
      const spot = open ? perchPoint() : gaze ? gazeSpot() : homePos();
      x = spot.x;
      y = spot.y;
      face = open ? 1 : gaze ? ((gaze.x + (gaze.w || 0) * 0.5) > x + size * 0.5 ? 1 : -1) : -1;
      liftY = 0;
      sx = 1;
      sy = 1;
      stepBubble(dt);
      front = !open && (gaze || ((greet && pageT < 3.6) || showingSpecial));
      showFrame(front ? ROW.act : ROW.idle, front ? (gaze ? 3 : 1) : 0);
      apply();
      requestAnimationFrame(tick);
      return;
    }

    if (open) {
      errand = null;
      chasing = false;
      if (jump && jump.kind === "cheer") {
        /* радостный прыжок после нового фото, не перебивать */
      } else if (state === "perch") {
        const spot = perchPoint();
        x += (spot.x - x) * Math.min(1, dt * 10);
        y += (spot.y - y) * Math.min(1, dt * 10);
        face = 1;
      } else if (!jump || jump.kind !== "perch") {
        beginJump(perchPoint(), "perch");
      } else {
        const spot = perchPoint();
        jump.toX = spot.x;
        jump.toY = spot.y;
      }
    } else if (state === "perch") {
      beginJump(homePos(), "home");
    } else if (jump && jump.kind === "perch") {
      const spot = homePos();
      jump.fromX = x;
      jump.fromY = y;
      jump.toX = spot.x;
      jump.toY = spot.y;
      jump.t = Math.min(jump.t, 0.28);
      jump.kind = "home";
      jump.burstA = false;
      jump.burstB = false;
    } else if (!jump) {
      chooseFree(dt);
    }

    if (jump) stepJump(dt);
    stepAnim(dt);
    stepMotes(dt);
    stepBubble(dt);
    apply();
    requestAnimationFrame(tick);
  }

  document.addEventListener("pointermove", (event) => {
    if (!introOrigin) introOrigin = { x: event.clientX, y: event.clientY };
    const prev = pointer;
    pointer = { x: event.clientX, y: event.clientY };
    if (prev && Math.hypot(event.clientX - prev.x, event.clientY - prev.y) > 2) noteActivity();
    if (intro && Math.hypot(event.clientX - introOrigin.x, event.clientY - introOrigin.y) > 36) {
      cancelGreet();
    }
  }, { passive: true });

  document.addEventListener("pointerdown", (event) => {
    if (event.isPrimary === false || event.button > 0) return;
    noteActivity();
    if (reduce || jump || memoryOpen()) return;
    const target = event.target;
    if (target && target.closest && target.closest("[data-date], .jar, .jar-note")) return;
    if (gaze) return;
    cancelGreet();
    if (phone) {
      const spot = clampGoal(event.clientX - size * 0.5, event.clientY - size * 0.86);
      errand = { phase: "to", x: spot.x, y: spot.y };
      chasing = false;
      return;
    }
    beginJump({ x, y }, "hop");
  });

  document.addEventListener("pointerover", (event) => {
    hovering = !!controlOf(event.target);
  });

  document.addEventListener("pointerout", (event) => {
    if (!controlOf(event.target)) return;
    if (!controlOf(event.relatedTarget)) hovering = false;
  });

  window.addEventListener("scroll", () => noteActivity(), { passive: true });
  document.addEventListener("keydown", () => noteActivity());

  window.addEventListener("resize", () => {
    measure();
    if (reduce || (!jump && !errand && !memoryOpen() && (state === "idle" || state === "wave"))) {
      const spot = homePos();
      x = spot.x;
      y = spot.y;
      apply();
    }
  }, { passive: true });

  window.addEventListener("album:added", () => {
    if (reduce || jump) return;
    beginJump({ x, y }, "cheer");
  });

  window.addEventListener("together:special", () => {
    specialQueued = true;
  });

  window.addEventListener("jar:look", (event) => {
    const detail = event.detail || {};
    if (typeof detail.x !== "number") return;
    cancelGreet();
    chasing = false;
    errand = null;
    gaze = {
      x: detail.x,
      y: detail.y,
      w: detail.w || 0,
      h: detail.h || 0
    };
  });

  window.addEventListener("jar:done", () => {
    if (!gaze) return;
    gaze = null;
    if (!reduce && !memoryOpen()) errand = { phase: "back" };
  });

  reduceQuery.addEventListener("change", () => { reduce = reduceQuery.matches; });
  phoneQuery.addEventListener("change", () => { phone = phoneQuery.matches; });

  const probe = new Image();
  probe.onerror = () => {
    useSheet = false;
    frameKey = "";
  };
  probe.src = "img/chibi/sprites.png";

  measure();
  const spot = homePos();
  x = spot.x;
  y = spot.y;
  showFrame(ROW.act, 0);
  apply();
  root.classList.add("is-ready");
  requestAnimationFrame(tick);
})();
