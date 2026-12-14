/* Счётчик «Вместе уже». Дата старта — togetherSince в js/config.js. */
(() => {
  const root = document.getElementById("together");
  const row = root && root.querySelector("[data-together-row]");
  const live = root && root.querySelector("[data-together-live]");
  const cfg = window.ALBUM_CONFIG || {};
  const start = new Date(cfg.togetherSince || "");
  if (!root || Number.isNaN(start.getTime())) return;

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const UNITS = [
    ["days", "день", "дня", "дней"],
    ["hours", "час", "часа", "часов"],
    ["minutes", "минута", "минуты", "минут"],
    ["seconds", "секунда", "секунды", "секунд"]
  ];
  const ARCH = `<svg class="digit__arch" viewBox="0 0 36 48" aria-hidden="true"><path d="M5 46V22C5 10 18 4 18 4s13 6 13 18v24" fill="none" stroke="currentColor" stroke-width="1.15"/><path d="M10 46V25c0-8 8-14 8-14s8 6 8 14v21" fill="none" stroke="currentColor" stroke-width="0.55"/><path d="M18 7.5v7.5M15.2 11.2h5.6" stroke="currentColor" stroke-width="0.7"/></svg>`;

  const groups = {};
  UNITS.forEach(([key]) => {
    const group = document.createElement("div");
    group.className = "together__group";
    group.innerHTML = `<div class="together__digits"></div><span class="together__word"></span>`;
    row.appendChild(group);
    groups[key] = {
      digits: group.querySelector(".together__digits"),
      word: group.querySelector(".together__word")
    };
  });

  root.hidden = false;
  let liveKey = "";
  let celebrated = false;
  let heartTimer = 0;

  function plural(n, one, few, many) {
    const n10 = n % 10;
    const n100 = n % 100;
    if (n10 === 1 && n100 !== 11) return one;
    if (n10 >= 2 && n10 <= 4 && (n100 < 12 || n100 > 14)) return few;
    return many;
  }

  function moscowDate(date) {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/Moscow",
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    }).formatToParts(date);
    const pick = (type) => Number(parts.find((part) => part.type === type).value);
    return { y: pick("year"), m: pick("month"), d: pick("day") };
  }

  function isSpecial(now, days) {
    if (now.getTime() < start.getTime()) return false;
    if (days === 100 || days === 200 || days === 365) return true;
    const today = moscowDate(now);
    const born = moscowDate(start);
    if (today.d === 25) return true;
    return today.m === born.m && today.d === born.d && today.y > born.y;
  }

  function setDigits(box, text) {
    while (box.children.length < text.length) {
      const digit = document.createElement("span");
      digit.className = "digit";
      digit.innerHTML = `${ARCH}<span class="digit__num"></span>`;
      box.appendChild(digit);
    }
    while (box.children.length > text.length) box.lastElementChild.remove();
    [...box.children].forEach((digit, index) => {
      const next = text[index];
      if (digit.dataset.value === next) return;
      const first = digit.dataset.value == null;
      digit.dataset.value = next;
      digit.querySelector(".digit__num").textContent = next;
      if (first || reduce) return;
      digit.classList.remove("is-flip");
      void digit.offsetWidth;
      digit.classList.add("is-flip");
    });
  }

  function spawnHeart() {
    const heart = document.createElement("span");
    heart.className = "together__heart";
    heart.textContent = "♥";
    heart.style.left = `${6 + Math.random() * 88}%`;
    heart.style.fontSize = `${9 + Math.random() * 6}px`;
    heart.style.animationDuration = `${2.2 + Math.random() * 1.5}s`;
    root.appendChild(heart);
    heart.addEventListener("animationend", () => heart.remove());
  }

  function render() {
    const now = new Date();
    let diff = now.getTime() - start.getTime();
    if (diff < 0) diff = 0;
    const total = Math.floor(diff / 1000);
    const values = {
      days: Math.floor(total / 86400),
      hours: Math.floor(total / 3600) % 24,
      minutes: Math.floor(total / 60) % 60,
      seconds: total % 60
    };
    const words = {};
    UNITS.forEach(([key, one, few, many]) => {
      const value = values[key];
      const text = key === "days" ? String(value) : String(value).padStart(2, "0");
      setDigits(groups[key].digits, text);
      words[key] = plural(value, one, few, many);
      groups[key].word.textContent = words[key];
    });

    const phrase = `Вместе уже ${values.days} ${words.days}, ${values.hours} ${words.hours}, ${values.minutes} ${words.minutes}`;
    if (phrase !== liveKey) {
      live.textContent = phrase;
      liveKey = phrase;
    }

    const special = isSpecial(now, values.days);
    root.classList.toggle("is-special", special);
    if (special && !celebrated) {
      celebrated = true;
      window.dispatchEvent(new Event("together:special"));
    }
    if (special && !reduce && root.querySelectorAll(".together__heart").length < 14) {
      spawnHeart();
    }
  }

  function tick() {
    render();
    heartTimer = window.setTimeout(tick, 1000 - (Date.now() % 1000));
  }

  tick();
  window.addEventListener("pagehide", () => window.clearTimeout(heartTimer));
})();
