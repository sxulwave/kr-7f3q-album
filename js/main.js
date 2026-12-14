(() => {
  const MONTHS = [
    "Январь", "Февраль", "Март", "Апрель", "Май", "Июнь",
    "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь"
  ];
  const ROMAN = [
    [1000, "M"], [900, "CM"], [500, "D"], [400, "CD"],
    [100, "C"], [90, "XC"], [50, "L"], [40, "XL"],
    [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]
  ];
  const START = new Date(2026, 7, 25);
  const album = window.ALBUM;

  const panels = [...document.querySelectorAll("[data-panel]")];
  const grid = document.querySelector("[data-cal-grid]");
  const monthLabel = document.querySelector("[data-cal-month]");
  const yearLabel = document.querySelector("[data-cal-year]");
  const prevBtn = document.querySelector("[data-cal-prev]");
  const nextBtn = document.querySelector("[data-cal-next]");
  const startBtn = document.querySelector("[data-cal-start]");
  const todayBtn = document.querySelector("[data-cal-today]");
  const calStatus = document.querySelector("[data-cal-status]");
  const cal = document.getElementById("calendar-root");
  const canvas = document.getElementById("pollen");
  const memoryRoot = document.getElementById("memory");
  const memoryDate = memoryRoot.querySelector("[data-memory-date]");
  const memoryTitle = memoryRoot.querySelector("#memory-title");
  const memoryEmpty = memoryRoot.querySelector("[data-memory-empty]");
  const memoryList = memoryRoot.querySelector("[data-memory-list]");
  const memoryStatus = memoryRoot.querySelector("[data-memory-status]");
  const addBtn = memoryRoot.querySelector("[data-memory-add]");
  const form = memoryRoot.querySelector("[data-memory-form]");
  const codeField = memoryRoot.querySelector("[data-code-field]");
  const codeInput = memoryRoot.querySelector("[data-code]");
  const authorInput = memoryRoot.querySelector("[data-author]");
  const commentInput = memoryRoot.querySelector("[data-comment]");
  const fileInput = memoryRoot.querySelector("[data-files]");
  const cameraInput = memoryRoot.querySelector("[data-camera]");
  const preview = memoryRoot.querySelector("[data-preview]");
  const progress = memoryRoot.querySelector("[data-progress]");
  const formError = memoryRoot.querySelector("[data-form-error]");
  const submitBtn = memoryRoot.querySelector("[data-submit]");

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayISO = toISO(today);

  let view = clampView(today.getFullYear(), today.getMonth());
  let counts = new Map();
  let loadToken = 0;
  let currentDay = "";
  let currentRows = [];
  let pending = [];
  let busy = false;
  let lockY = 0;
  let lastFocus = null;
  let closeTimer = 0;
  let swipeX = 0;
  let swipeY = 0;

  function roman(year) {
    let left = year;
    let text = "";
    ROMAN.forEach(([value, glyph]) => {
      while (left >= value) {
        text += glyph;
        left -= value;
      }
    });
    return text;
  }

  function clampView(year, month) {
    if (year < 2026 || (year === 2026 && month < 7)) return { year: 2026, month: 7 };
    return { year, month };
  }

  function toISO(date) {
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${date.getFullYear()}-${month}-${day}`;
  }

  function parseISO(iso) {
    const [year, month, day] = iso.split("-").map(Number);
    return new Date(year, month - 1, day);
  }

  function weekdayMonday(date) {
    return (date.getDay() + 6) % 7;
  }

  function formatLong(iso) {
    return parseISO(iso).toLocaleDateString("ru-RU", {
      day: "numeric",
      month: "long",
      year: "numeric"
    });
  }

  function formatStamp(iso) {
    return new Date(iso).toLocaleString("ru-RU", {
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  }

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, (char) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[char]));
  }

  function sameView(a, b) {
    return a.year === b.year && a.month === b.month;
  }

  function showCalStatus(text) {
    calStatus.hidden = !text;
    calStatus.textContent = text || "";
  }

  function paintCalendar() {
    const { year, month } = view;
    const first = new Date(year, month, 1);
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const offset = weekdayMonday(first);
    const home = clampView(today.getFullYear(), today.getMonth());

    monthLabel.textContent = MONTHS[month];
    yearLabel.textContent = roman(year);
    prevBtn.disabled = year === 2026 && month === 7;
    startBtn.disabled = year === 2026 && month === 7;
    todayBtn.disabled = sameView(view, home);

    const cells = [];
    for (let i = 0; i < offset; i += 1) {
      cells.push('<div class="cal__cell" aria-hidden="true"></div>');
    }

    for (let day = 1; day <= daysInMonth; day += 1) {
      const date = new Date(year, month, day);
      const iso = toISO(date);
      if (date < START) {
        cells.push(`<div class="cal__cell is-muted" aria-hidden="true"><span>${day}</span></div>`);
        continue;
      }
      const count = counts.get(iso) || 0;
      const classes = ["cal__cell", "is-in-range"];
      if (count > 0) classes.push("is-memory");
      if (iso === todayISO) classes.push("is-today");
      if (iso === "2026-08-25") classes.push("is-start");
      const counter = count > 1 ? `<i class="cal__count">${count}</i>` : "";
      const mark = count > 0 ? '<i class="cal__mark" aria-hidden="true"></i>' : "";
      const label = count > 0
        ? `${formatLong(iso)}, фото: ${count}`
        : formatLong(iso);
      cells.push(
        `<button class="${classes.join(" ")}" type="button" role="gridcell" data-date="${iso}" aria-label="${esc(label)}"><span>${day}</span>${counter}${mark}</button>`
      );
    }

    grid.innerHTML = cells.join("");
  }

  async function renderCalendar() {
    const token = loadToken + 1;
    loadToken = token;
    paintCalendar();
    showCalStatus("");
    if (!album || !album.configured()) return;

    const from = toISO(new Date(view.year, view.month, 1));
    const to = toISO(new Date(view.year, view.month + 1, 0));
    try {
      const next = await album.counts(from, to);
      if (token !== loadToken) return;
      counts = next;
      paintCalendar();
    } catch (error) {
      if (token !== loadToken) return;
      showCalStatus(album.explain(error));
    }
  }

  function shiftMonth(delta) {
    const next = new Date(view.year, view.month + delta, 1);
    const clamped = clampView(next.getFullYear(), next.getMonth());
    if (sameView(clamped, view)) return;
    view = clamped;
    renderCalendar();
  }

  prevBtn.addEventListener("click", () => shiftMonth(-1));
  nextBtn.addEventListener("click", () => shiftMonth(1));
  startBtn.addEventListener("click", () => {
    view = { year: 2026, month: 7 };
    renderCalendar();
  });
  todayBtn.addEventListener("click", () => {
    view = clampView(today.getFullYear(), today.getMonth());
    renderCalendar();
  });

  cal.addEventListener("touchstart", (event) => {
    swipeX = event.changedTouches[0].clientX;
    swipeY = event.changedTouches[0].clientY;
  }, { passive: true });

  cal.addEventListener("touchend", (event) => {
    const dx = event.changedTouches[0].clientX - swipeX;
    const dy = event.changedTouches[0].clientY - swipeY;
    if (Math.abs(dx) < 56 || Math.abs(dx) < Math.abs(dy)) return;
    shiftMonth(dx < 0 ? 1 : -1);
  }, { passive: true });

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        entry.target.classList.toggle("is-active", entry.isIntersecting);
      });
    },
    { threshold: 0.28 }
  );

  panels.forEach((panel) => observer.observe(panel));
  document.getElementById("intro").classList.add("is-active");
  renderCalendar();

  function lockPage() {
    lockY = window.scrollY;
    document.documentElement.classList.add("is-locked");
    document.body.classList.add("is-locked");
    document.body.style.top = `-${lockY}px`;
  }

  function unlockPage() {
    document.documentElement.classList.remove("is-locked");
    document.body.classList.remove("is-locked");
    document.body.style.top = "";
    window.scrollTo(0, lockY);
  }

  function setStatus(text) {
    memoryStatus.hidden = !text;
    memoryStatus.textContent = text || "";
  }

  function setFormError(text) {
    formError.hidden = !text;
    formError.textContent = text || "";
  }

  function syncCodeField() {
    const known = album && album.hasCode();
    codeField.hidden = known;
    codeInput.required = !known;
    if (known) codeInput.value = "";
  }

  function clearPending() {
    pending.forEach((item) => URL.revokeObjectURL(item.url));
    pending = [];
    preview.innerHTML = "";
  }

  function renderPreview() {
    preview.innerHTML = pending.map((item) =>
      `<figure class="preview__item"><img src="${item.url}" alt=""><button type="button" data-drop="${item.id}" aria-label="Убрать фото">×</button></figure>`
    ).join("");
  }

  async function absorb(fileList) {
    const files = [...fileList];
    if (!files.length) return;
    setFormError("");
    progress.hidden = false;
    progress.textContent = "Сжимаю фото…";
    for (let i = 0; i < files.length; i += 1) {
      if (pending.length >= album.maxFiles) {
        setFormError("За один раз можно до 20 фото.");
        break;
      }
      try {
        const blob = await album.compress(files[i]);
        pending.push({
          id: crypto.randomUUID(),
          blob,
          url: URL.createObjectURL(blob)
        });
      } catch (error) {
        setFormError(album.explain(error));
      }
    }
    progress.hidden = true;
    renderPreview();
  }

  function renderEntries(rows) {
    currentRows = rows;
    if (!rows.length) {
      memoryList.innerHTML = "";
      memoryEmpty.hidden = false;
      memoryEmpty.textContent = currentDay > todayISO
        ? "Этот день ещё впереди."
        : "В этот день пока пусто.";
      return;
    }
    memoryEmpty.hidden = true;
    memoryList.innerHTML = rows.map((row) => {
      const photos = row.photos.map((photo) =>
        `<img src="${esc(photo.url)}" alt="${esc(row.comment || "Фото из альбома")}" loading="lazy" decoding="async">`
      ).join("");
      const comment = row.comment ? `<p class="entry__comment">${esc(row.comment)}</p>` : "";
      return `<article class="entry" data-id="${esc(row.id)}">
        <div class="entry__photos">${photos}</div>
        ${comment}
        <p class="entry__meta"><span>${esc(row.author)}</span><time datetime="${esc(row.createdAt)}">${esc(formatStamp(row.createdAt))}</time></p>
        <div class="entry__tools">
          <button type="button" data-edit>править</button>
          <button type="button" data-delete>убрать</button>
        </div>
      </article>`;
    }).join("");
    memoryList.querySelectorAll("img").forEach((img) => {
      img.addEventListener("error", () => {
        img.classList.add("is-broken");
        img.alt = "Снимок не открылся";
      });
    });
  }

  async function loadDay() {
    setStatus("");
    memoryList.innerHTML = "";
    memoryEmpty.hidden = true;
    if (!album || !album.configured()) {
      memoryEmpty.hidden = false;
      memoryEmpty.textContent = "Альбом ещё не подключён. Адрес и ключ вписываются в js/config.js.";
      return;
    }
    setStatus("Открываю день…");
    try {
      const rows = await album.list(currentDay);
      setStatus("");
      renderEntries(rows);
    } catch (error) {
      setStatus(album.explain(error));
    }
  }

  function openForm() {
    form.hidden = false;
    addBtn.textContent = "Закрыть форму";
    syncCodeField();
    setFormError("");
    const focus = codeField.hidden ? authorInput : codeInput;
    focus.focus();
  }

  function closeForm() {
    form.hidden = true;
    addBtn.textContent = "Добавить воспоминание";
    setFormError("");
    progress.hidden = true;
    authorInput.value = "";
    commentInput.value = "";
    codeInput.value = "";
    clearPending();
  }

  async function openMemory(iso, trigger) {
    currentDay = iso;
    lastFocus = trigger || null;
    memoryDate.textContent = formatLong(iso);
    memoryTitle.textContent = "Воспоминания";
    closeForm();
    setStatus("");
    window.clearTimeout(closeTimer);
    memoryRoot.hidden = false;
    lockPage();
    requestAnimationFrame(() => memoryRoot.classList.add("is-open"));
    memoryRoot.querySelector(".memory__close").focus();
    await loadDay();
  }

  function closeMemory() {
    if (memoryRoot.hidden) return;
    memoryRoot.classList.remove("is-open");
    const finish = () => {
      if (memoryRoot.classList.contains("is-open")) return;
      memoryRoot.hidden = true;
      closeForm();
      memoryList.innerHTML = "";
      unlockPage();
      if (lastFocus) lastFocus.focus();
    };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      finish();
      return;
    }
    closeTimer = window.setTimeout(finish, 380);
  }

  grid.addEventListener("click", (event) => {
    const cell = event.target.closest("[data-date]");
    if (!cell) return;
    openMemory(cell.dataset.date, cell);
  });

  memoryRoot.addEventListener("click", (event) => {
    if (event.target.closest("[data-memory-close]")) closeMemory();
  });

  addBtn.addEventListener("click", () => {
    if (form.hidden) openForm();
    else closeForm();
  });

  function requiredInRussian(input, message) {
    input.addEventListener("invalid", () => {
      input.setCustomValidity(input.validity.valueMissing ? message : "");
    });
    input.addEventListener("input", () => input.setCustomValidity(""));
  }

  requiredInRussian(codeInput, "Нужно кодовое слово.");
  requiredInRussian(authorInput, "Напиши, кто оставляет фото.");

  fileInput.addEventListener("change", () => {
    absorb(fileInput.files);
    fileInput.value = "";
  });

  cameraInput.addEventListener("change", () => {
    absorb(cameraInput.files);
    cameraInput.value = "";
  });

  preview.addEventListener("click", (event) => {
    const button = event.target.closest("[data-drop]");
    if (!button) return;
    const index = pending.findIndex((item) => item.id === button.dataset.drop);
    if (index < 0) return;
    URL.revokeObjectURL(pending[index].url);
    pending.splice(index, 1);
    renderPreview();
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (busy) return;
    if (!pending.length) {
      setFormError("Добавь хотя бы одно фото.");
      return;
    }
    busy = true;
    submitBtn.disabled = true;
    setFormError("");
    progress.hidden = false;
    progress.textContent = "Сохраняю…";
    try {
      await album.add({
        day: currentDay,
        author: authorInput.value,
        comment: commentInput.value,
        passphrase: codeInput.value,
        files: pending.map((item) => item.blob),
        onStep: (done, total) => {
          progress.textContent = `Фото ${done} из ${total}`;
        }
      });
      window.dispatchEvent(new Event("album:added"));
      closeForm();
      await loadDay();
      await renderCalendar();
    } catch (error) {
      setFormError(album.explain(error));
    } finally {
      busy = false;
      submitBtn.disabled = false;
      progress.hidden = true;
    }
  });

  memoryList.addEventListener("click", (event) => {
    const article = event.target.closest(".entry");
    if (!article) return;
    const row = currentRows.find((item) => item.id === article.dataset.id);
    if (!row) return;

    if (event.target.closest("[data-cancel]")) {
      renderEntries(currentRows);
      return;
    }

    if (event.target.closest("[data-edit]")) {
      const password = album.hasAdmin()
        ? ""
        : `<label class="field"><span>Пароль для правки</span><input type="password" name="admin" autocomplete="off" required></label>`;
      article.querySelector(".entry__tools").innerHTML = `
        <form class="entry__edit">
          <label class="field"><span>Имя</span><input name="author" maxlength="80" required value="${esc(row.author)}"></label>
          <label class="field"><span>Комментарий</span><textarea name="comment" maxlength="2000" rows="3">${esc(row.comment)}</textarea></label>
          ${password}
          <div class="entry__actions">
            <button type="submit">Сохранить</button>
            <button type="button" data-cancel>Отмена</button>
          </div>
          <p class="memory__error" data-row-error hidden></p>
        </form>`;
      return;
    }

    const removeBtn = event.target.closest("[data-delete]");
    if (!removeBtn) return;
    if (!article.dataset.confirm) {
      article.dataset.confirm = "1";
      removeBtn.textContent = "точно убрать?";
      if (!album.hasAdmin() && !article.querySelector("[name=admin]")) {
        removeBtn.insertAdjacentHTML(
          "beforebegin",
          `<label class="field"><span>Пароль для правки</span><input type="password" name="admin" autocomplete="off"></label>`
        );
      }
      return;
    }
    const password = article.querySelector("[name=admin]");
    removeEntry(row.id, password ? password.value : "");
  });

  memoryList.addEventListener("submit", async (event) => {
    const edit = event.target.closest(".entry__edit");
    if (!edit) return;
    event.preventDefault();
    const article = edit.closest(".entry");
    const error = edit.querySelector("[data-row-error]");
    const password = edit.querySelector("[name=admin]");
    error.hidden = true;
    try {
      await album.update(
        article.dataset.id,
        edit.author.value,
        edit.comment.value,
        password ? password.value : ""
      );
      await loadDay();
      await renderCalendar();
    } catch (err) {
      error.hidden = false;
      error.textContent = album.explain(err);
    }
  });

  async function removeEntry(id, password) {
    setStatus("");
    try {
      await album.remove(id, password);
      await loadDay();
      await renderCalendar();
    } catch (error) {
      setStatus(album.explain(error));
    }
  }

  document.addEventListener("keydown", (event) => {
    if (memoryRoot.hidden) return;
    if (event.key === "Escape") closeMemory();
  });

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduceMotion || !canvas) return;

  const ctx = canvas.getContext("2d");
  const particles = [];
  let width = 0;
  let height = 0;

  function resize() {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
  }

  function spawn(count) {
    for (let i = 0; i < count; i += 1) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 1.4 + 0.3,
        s: Math.random() * 0.18 + 0.04,
        drift: Math.random() * 0.25 - 0.12,
        a: Math.random() * 0.35 + 0.08
      });
    }
  }

  function tick() {
    ctx.clearRect(0, 0, width, height);
    particles.forEach((p) => {
      p.y -= p.s;
      p.x += Math.sin(p.y * 0.01) * p.drift;
      if (p.y < -4) {
        p.y = height + 4;
        p.x = Math.random() * width;
      }
      ctx.beginPath();
      ctx.fillStyle = `rgba(206, 212, 220, ${p.a})`;
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    });
    requestAnimationFrame(tick);
  }

  resize();
  spawn(Math.min(90, Math.floor(window.innerWidth / 14)));
  window.addEventListener("resize", resize, { passive: true });
  requestAnimationFrame(tick);
})();
