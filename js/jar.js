/* Банка комплиментов. Тексты — в js/compliments.js. */
(() => {
  const list = Array.isArray(window.COMPLIMENTS)
    ? window.COMPLIMENTS.map((line) => String(line).trim()).filter(Boolean)
    : [];
  if (!list.length) return;

  const KEY = "rygachki-jar";
  const reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

  const jar = document.createElement("button");
  jar.type = "button";
  jar.className = "jar";
  jar.setAttribute("aria-label", "Банка комплиментов");
  jar.setAttribute("aria-expanded", "false");
  jar.innerHTML = `<span class="jar__sway"><span class="jar__lift"><svg class="jar__glass" viewBox="0 0 110 150" aria-hidden="true">
    <defs>
      <linearGradient id="jarWood" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#4a3428"/>
        <stop offset="0.45" stop-color="#2a1c16"/>
        <stop offset="1" stop-color="#140e0c"/>
      </linearGradient>
      <linearGradient id="jarGlass" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#8e86a4" stop-opacity="0.72"/>
        <stop offset="0.14" stop-color="#5e5870" stop-opacity="0.34"/>
        <stop offset="0.5" stop-color="#d8d4e0" stop-opacity="0.1"/>
        <stop offset="0.86" stop-color="#5e5870" stop-opacity="0.36"/>
        <stop offset="1" stop-color="#8e86a4" stop-opacity="0.7"/>
      </linearGradient>
      <radialGradient id="jarGlow" cx="0.5" cy="0.82" r="0.45">
        <stop offset="0" stop-color="#f4f6f8" stop-opacity="0.28"/>
        <stop offset="1" stop-color="#f4f6f8" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="jarSheen" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#fff" stop-opacity="0"/>
        <stop offset="0.5" stop-color="#fff" stop-opacity="0.55"/>
        <stop offset="1" stop-color="#fff" stop-opacity="0"/>
      </linearGradient>
      <radialGradient id="jarRim" cx="0.5" cy="0.58" r="0.52">
        <stop offset="0.5" stop-color="#c4bdd0" stop-opacity="0"/>
        <stop offset="1" stop-color="#7e7694" stop-opacity="0.62"/>
      </radialGradient>
      <linearGradient id="jarNeck" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#b7b0c4" stop-opacity="0.62"/>
        <stop offset="0.28" stop-color="#6e687c" stop-opacity="0.28"/>
        <stop offset="0.72" stop-color="#6e687c" stop-opacity="0.28"/>
        <stop offset="1" stop-color="#b7b0c4" stop-opacity="0.62"/>
      </linearGradient>
      <clipPath id="jarInside">
        <path d="M45 46L30 60C21 70 18 86 19 104L20 118C20 124 28 128 36 129L74 129C82 128 90 124 90 118L91 104C92 86 89 70 80 60L65 46Z"/>
      </clipPath>
    </defs>
    <ellipse cx="55" cy="142" rx="28" ry="3.2" fill="#000" opacity="0.28"/>
    <ellipse cx="55" cy="141.2" rx="16" ry="1.7" fill="#000" opacity="0.2"/>
    <ellipse cx="55" cy="136.5" rx="14" ry="1.5" fill="#e6e8ec" opacity="0.1"/>
    <path d="M42 40L24 56C16 66 13 82 14 102L15 120C15 128 24 132 34 133L76 133C86 132 95 128 95 120L96 102C97 82 94 66 86 56L68 40Z" fill="url(#jarGlass)"/>
    <path d="M42 40L24 56C16 66 13 82 14 102L15 120C15 128 24 132 34 133L76 133C86 132 95 128 95 120L96 102C97 82 94 66 86 56L68 40Z" fill="url(#jarRim)"/>
    <path d="M47 14h16q3 0 3 3.2V42H44V17.2Q44 14 47 14z" fill="url(#jarNeck)"/>
    <g clip-path="url(#jarInside)">
      <g class="jar__notes" transform="translate(0 12)">
        <g class="jar__note" transform="translate(34,112) rotate(-18)">
          <ellipse cx="0" cy="3" rx="3" ry="3.4" fill="#e7dcc8"/>
          <rect width="15" height="6" fill="#f4efe4"/>
          <ellipse cx="15" cy="3" rx="3" ry="3.4" fill="#f7f3ea"/>
          <path d="M6 0v6" stroke="#c4a8ae" stroke-width="0.45"/>
        </g>
        <g class="jar__note" transform="translate(52,118) rotate(11)">
          <ellipse cx="0" cy="3" rx="3" ry="3.3" fill="#efe4d2"/>
          <rect width="14" height="6" fill="#f7f1e6"/>
          <ellipse cx="14" cy="3" rx="3" ry="3.3" fill="#e6d9c4"/>
          <path d="M5.5 0v6" stroke="#b7a090" stroke-width="0.4"/>
        </g>
        <g class="jar__note" transform="translate(46,116) rotate(-6)">
          <path d="M4 1.2C4-0.4 1.4-1.2 0.4 0.6  -0.6-1.2-3.2-0.4-3.2 1.2 -3.2 3.4 0.4 6.2 0.4 6.2 0.4 6.2 4 3.4 4 1.2z" fill="#f3ecdf"/>
          <path d="M0.4 0.8v4.6" stroke="#e0d4c4" stroke-width="0.35"/>
        </g>
        <g class="jar__note" transform="translate(40,104) rotate(20)">
          <ellipse cx="0" cy="2.8" rx="2.8" ry="3.2" fill="#e8dcc8"/>
          <rect width="13" height="5.6" fill="#f6f0e4"/>
          <ellipse cx="13" cy="2.8" rx="2.8" ry="3.2" fill="#f3eadc"/>
          <path d="M5 0v5.6" stroke="#c4a8ae" stroke-width="0.4"/>
        </g>
        <g class="jar__note" transform="translate(60,108) rotate(-14)">
          <ellipse cx="0" cy="2.8" rx="2.8" ry="3.2" fill="#f4efe4"/>
          <rect width="12" height="5.6" fill="#efe6d6"/>
          <ellipse cx="12" cy="2.8" rx="2.8" ry="3.2" fill="#e7dcc8"/>
          <path d="M5 0v5.6" stroke="#b7a090" stroke-width="0.4"/>
        </g>
        <g class="jar__note" transform="translate(66,100) rotate(8)">
          <path d="M3.4 1C3.4-0.2 1.2-1 0.3 0.5 -0.6-1-2.8-0.2-2.8 1 -2.8 2.8 0.3 5.2 0.3 5.2 0.3 5.2 3.4 2.8 3.4 1z" fill="#f7f3ea"/>
          <path d="M0.3 0.7v3.8" stroke="#e0d4c4" stroke-width="0.35"/>
        </g>
        <g class="jar__note" transform="translate(48,98) rotate(24)">
          <ellipse cx="0" cy="2.6" rx="2.6" ry="3" fill="#e7dcc8"/>
          <rect width="12" height="5.2" fill="#f4efe4"/>
          <ellipse cx="12" cy="2.6" rx="2.6" ry="3" fill="#f7f1e6"/>
          <path d="M5 0v5.2" stroke="#c4a8ae" stroke-width="0.4"/>
        </g>
        <g class="jar__note" transform="translate(36,96) rotate(-10)">
          <ellipse cx="0" cy="2.6" rx="2.6" ry="3" fill="#efe4d2"/>
          <rect width="11" height="5.2" fill="#f7f3ea"/>
          <ellipse cx="11" cy="2.6" rx="2.6" ry="3" fill="#e8dcc8"/>
          <path d="M4.5 0v5.2" stroke="#b7a090" stroke-width="0.4"/>
        </g>
      </g>
      <g class="jar__sparks">
        <circle class="jar__spark" cx="34" cy="108" r="0.7"/>
        <circle class="jar__spark" cx="48" cy="102" r="0.55"/>
        <circle class="jar__spark" cx="70" cy="106" r="0.75"/>
        <circle class="jar__spark" cx="40" cy="120" r="0.5"/>
        <circle class="jar__spark" cx="64" cy="118" r="0.65"/>
        <circle class="jar__spark" cx="76" cy="114" r="0.55"/>
        <circle class="jar__spark" cx="54" cy="126" r="0.6"/>
      </g>
    </g>
    <ellipse cx="55" cy="122" rx="24" ry="10" fill="url(#jarGlow)"/>
    <path d="M24 74c0.6 16 0.6 30 0 42" stroke="#f7f8fa" stroke-width="1.8" stroke-linecap="round" opacity="0.8"/>
    <path d="M86 82c0.3 6 0.3 12 0 18" stroke="#f7f8fa" stroke-width="1.2" stroke-linecap="round" opacity="0.5"/>
    <path d="M42 40L24 56C16 66 13 82 14 102L15 120C15 128 24 132 34 133L76 133C86 132 95 128 95 120L96 102C97 82 94 66 86 56L68 40Z" fill="none" stroke="#e8eaee" stroke-width="0.95"/>
    <path d="M47 14h16q3 0 3 3.2V42H44V17.2Q44 14 47 14z" fill="none" stroke="#e8eaee" stroke-width="1.05"/>
    <g clip-path="url(#jarInside)">
      <rect class="jar__sheen" x="-8" y="48" width="14" height="78" fill="url(#jarSheen)"/>
    </g>
    <g class="jar__label">
      <ellipse cx="55" cy="76" rx="26" ry="15" fill="none" stroke="#d5dae2" stroke-width="0.7" stroke-dasharray="0.7 1.5"/>
      <ellipse cx="55" cy="76" rx="22" ry="12" fill="#f4efe6" stroke="#cfc4b8" stroke-width="0.45"/>
      <text x="55" y="74" text-anchor="middle" font-family="Marck Script, cursive" font-size="7.5" fill="#2a221c">Почему я</text>
      <text x="55" y="83" text-anchor="middle" font-family="Marck Script, cursive" font-size="7.5" fill="#2a221c">тебя люблю</text>
    </g>
    <g transform="translate(48,116)">
      <g class="jar__fly">
        <ellipse cx="0" cy="2.6" rx="2.6" ry="3" fill="#e7dcc8"/>
        <rect width="12" height="5.2" fill="#f7f3ea"/>
        <ellipse cx="12" cy="2.6" rx="2.6" ry="3" fill="#f4efe4"/>
        <path d="M5 0v5.2" stroke="#c4a8ae" stroke-width="0.4"/>
      </g>
    </g>
    <g class="jar__cork">
      <path d="M43 6h24c1.6 0 2.6 1.2 2.6 2.8V20H40.4V8.8C40.4 7.2 41.4 6 43 6z" fill="url(#jarWood)"/>
      <path d="M42 10h26M42 13.2h26M42 16.4h26" stroke="#6a4a38" stroke-width="0.45" opacity="0.55"/>
      <path d="M42 11.6h26M42 14.8h26M42 18h26" stroke="#1a100c" stroke-width="0.35" opacity="0.45"/>
      <path d="M42 11c2.4-5 4.8-5 7.2 0 2.4-5 4.8-5 7.2 0 2.4-5 4.8-5 7.2 0 2.2-5 4.6-5 7 0" fill="none" stroke="#120e12" stroke-width="1.6" stroke-linecap="round"/>
      <g class="jar__ribbon">
        <path d="M40 32h30" stroke="#a07c84" stroke-width="2.2" stroke-linecap="round"/>
        <path d="M55 30c-6-6-12-4-10 1 4 1 7 0 10-2z" fill="#c4a0a6"/>
        <path d="M55 30c6-6 12-4 10 1-4 1-7 0-10-2z" fill="#b08990"/>
        <circle cx="55" cy="30.5" r="1.3" fill="#8d6a72"/>
        <path d="M51 32c-4 8-8 14-5 22" fill="none" stroke="#b08990" stroke-width="1.15" stroke-linecap="round"/>
        <path d="M59 32c5 9 9 14 5 23" fill="none" stroke="#a07c84" stroke-width="1.15" stroke-linecap="round"/>
        <path d="M55 34v16M51.6 38.5h6.8" stroke="#e8eaee" stroke-width="1.15" stroke-linecap="round"/>
        <path d="M55 33c1.4-2 2.8-1.8 3 0.2-1.6.2-3-.8-3-.8s-.9 1-2.6.6c.2-2 1.4-2 2.6 0z" fill="#c4a0a6"/>
      </g>
    </g>
  </svg></span></span>`;

  const overlay = document.createElement("div");
  overlay.className = "jar-note";
  overlay.hidden = true;
  overlay.innerHTML = `<button type="button" class="jar-note__backdrop" aria-label="Закрыть записку"></button>
    <article class="jar-note__sheet" role="dialog" aria-modal="true" aria-labelledby="jar-note-text">
      <button type="button" class="jar-note__close" aria-label="Закрыть">×</button>
      <p class="jar-note__index" data-jar-index></p>
      <p class="jar-note__text" id="jar-note-text"></p>
    </article>`;
  const sheet = overlay.querySelector(".jar-note__sheet");
  const indexEl = overlay.querySelector("[data-jar-index]");
  const textEl = overlay.querySelector("#jar-note-text");
  document.body.append(jar, overlay);

  let open = false;
  let closing = false;
  let closeTimer = 0;

  function shuffle(indices, avoidFirst) {
    const copy = indices.slice();
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const swap = copy[i];
      copy[i] = copy[j];
      copy[j] = swap;
    }
    if (copy.length > 1 && copy[0] === avoidFirst) {
      const swap = copy[1];
      copy[1] = copy[0];
      copy[0] = swap;
    }
    return copy;
  }

  function readDeck() {
    const sign = list.join("\u0001");
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(KEY) || "null"); }
    catch (err) { saved = null; }
    const same = saved
      && saved.sign === sign
      && Array.isArray(saved.order)
      && saved.order.length === list.length
      && saved.order.every((n) => Number.isInteger(n) && n >= 0 && n < list.length);
    if (!same) {
      saved = { sign, order: shuffle(list.map((_, i) => i)), cursor: 0 };
    }
    return saved;
  }

  function syncFill() {
    const saved = readDeck();
    const read = Math.max(0, Math.min(list.length, saved.cursor || 0));
    const left = list.length - read;
    const shown = Math.max(3, Math.min(8, Math.round(3 + (left / list.length) * 5)));
    jar.dataset.notes = String(shown);
  }

  function nextNote() {
    const saved = readDeck();
    if (saved.cursor >= saved.order.length) {
      const last = saved.order[saved.order.length - 1];
      saved.order = shuffle(saved.order, last);
      saved.cursor = 0;
    }
    const index = saved.order[saved.cursor];
    saved.cursor += 1;
    try { localStorage.setItem(KEY, JSON.stringify(saved)); }
    catch (err) { /* приватный режим */ }
    return index;
  }

  function look() {
    const width = sheet.offsetWidth || Math.min(440, window.innerWidth - 36);
    const height = sheet.offsetHeight || 220;
    window.dispatchEvent(new CustomEvent("jar:look", {
      detail: {
        x: sheet.offsetLeft,
        y: sheet.offsetTop,
        w: width,
        h: height
      }
    }));
  }

  function finish() {
    window.clearTimeout(closeTimer);
    closing = false;
    open = false;
    overlay.classList.remove("is-open");
    overlay.hidden = true;
    document.body.classList.remove("is-jar");
    jar.setAttribute("aria-expanded", "false");
    window.dispatchEvent(new Event("jar:done"));
    jar.focus();
  }

  function close() {
    if (!open || closing) return;
    closing = true;
    overlay.classList.remove("is-open");
    if (reduceQuery.matches) {
      finish();
      return;
    }
    closeTimer = window.setTimeout(finish, 760);
  }

  function openNote() {
    if (open) return;
    const index = nextNote();
    syncFill();
    indexEl.textContent = `№ ${index + 1} из ${list.length}`;
    textEl.textContent = list[index];
    const jarRect = jar.getBoundingClientRect();
    const dx = jarRect.left + jarRect.width / 2 - window.innerWidth / 2;
    const dy = jarRect.top + jarRect.height / 2 - window.innerHeight / 2;
    sheet.style.setProperty("--from-x", `${Math.round(dx)}px`);
    sheet.style.setProperty("--from-y", `${Math.round(dy)}px`);
    overlay.hidden = false;
    document.body.classList.add("is-jar");
    jar.classList.remove("is-wobble");
    void jar.offsetWidth;
    jar.classList.add("is-wobble");
    window.setTimeout(() => jar.classList.remove("is-wobble"), 760);
    jar.setAttribute("aria-expanded", "true");
    open = true;
    closing = false;
    if (reduceQuery.matches) overlay.classList.add("is-open");
    else requestAnimationFrame(() => overlay.classList.add("is-open"));
    overlay.querySelector(".jar-note__close").focus();
    requestAnimationFrame(look);
  }

  syncFill();
  jar.addEventListener("click", openNote);
  overlay.querySelector(".jar-note__backdrop").addEventListener("click", close);
  overlay.querySelector(".jar-note__close").addEventListener("click", close);
  sheet.addEventListener("transitionend", (event) => {
    if (event.target !== sheet || event.propertyName !== "transform") return;
    if (!overlay.classList.contains("is-open")) finish();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && open) close();
  });
  window.addEventListener("resize", () => {
    if (open) look();
  });
})();
