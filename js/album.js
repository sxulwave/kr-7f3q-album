/* Загрузка и чтение альбома. Кодовое слово сюда не записывается:
   его проверяет база, когда человек отправляет форму. */
(() => {
  const cfg = window.ALBUM_CONFIG || {};
  const MAX_BYTES = 10 * 1024 * 1024;
  const MAX_EDGE = 1600;
  const MAX_FILES = 20;

  let client = null;
  let code = "";
  let admin = "";

  function configured() {
    return Boolean(
      cfg.url && /^https:\/\//.test(cfg.url) &&
      cfg.anonKey && cfg.anonKey.length > 20 &&
      window.supabase
    );
  }

  function db() {
    if (!configured()) return null;
    if (!client) client = window.supabase.createClient(cfg.url, cfg.anonKey);
    return client;
  }

  function photoUrl(path) {
    const root = String(cfg.url || "").replace(/\/$/, "");
    return `${root}/storage/v1/object/public/memories/${path}`;
  }

  function mapRow(row) {
    const photos = Array.isArray(row.photos) ? row.photos : [];
    return {
      id: row.id,
      day: row.day,
      author: row.author,
      comment: row.comment || "",
      createdAt: row.created_at,
      photos: photos.map((path) => ({ path, url: photoUrl(path) }))
    };
  }

  function explain(error) {
    const raw = (error && (error.message || error.details)) || String(error || "");
    const msg = raw.replace(/^.*?ERROR:\s*/i, "").replace(/^P0001:\s*/, "");
    if (/кодовое слово/i.test(msg)) return "Неверное кодовое слово.";
    if (/парол/i.test(msg)) return "Неверный пароль для правки.";
    if (/время загрузки/i.test(msg)) return "Время загрузки вышло. Отправь ещё раз.";
    if (/не найдено в хранилище|row-level security|bucket/i.test(msg)) {
      return "Хранилище не приняло фото. Проверь, что SQL из supabase/schema.sql уже выполнен.";
    }
    if (/JWT|Invalid API key|API key/i.test(msg)) {
      return "Ключ в js/config.js не подошёл. Нужен anon public key, не service_role.";
    }
    if (/Failed to fetch|NetworkError|Load failed/i.test(msg)) {
      return "Нет связи с альбомом. Проверь интернет и адрес в js/config.js.";
    }
    if (/function|schema cache|relation/i.test(msg)) {
      return "База ещё не готова. Выполни SQL из supabase/schema.sql в Supabase.";
    }
    if (/Альбом ещё не подключён|Можно только|больше 10|Не удалось сжать|хотя бы одно|20 фото|Имя/.test(msg)) {
      return msg;
    }
    return "Не получилось сохранить. Попробуй ещё раз.";
  }

  async function counts(from, to) {
    const supabase = db();
    if (!supabase) return new Map();
    const { data, error } = await supabase.rpc("days_in_month", { p_from: from, p_to: to });
    if (error) throw error;
    const map = new Map();
    (data || []).forEach((row) => map.set(row.day, row.photo_count));
    return map;
  }

  async function list(day) {
    const supabase = db();
    if (!supabase) return [];
    const { data, error } = await supabase
      .from("memories")
      .select("id, day, author, comment, photos, created_at")
      .eq("day", day)
      .order("created_at", { ascending: true });
    if (error) throw error;
    return (data || []).map(mapRow);
  }

  function blobOf(canvas, type, quality) {
    return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
  }

  async function compress(file) {
    if (!file || !file.type || !file.type.startsWith("image/")) {
      throw new Error("Можно только изображения.");
    }
    if (file.type === "image/svg+xml") {
      throw new Error("Можно только изображения.");
    }
    if (file.size > MAX_BYTES) {
      throw new Error("Файл больше 10 МБ — выбери снимок поменьше.");
    }
    let bitmap;
    try {
      bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    } catch (error) {
      throw new Error("Не удалось прочитать фото. Подойдут JPEG, PNG или WebP.");
    }
    const edge = Math.max(bitmap.width, bitmap.height) || 1;
    const scale = Math.min(1, MAX_EDGE / edge);
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    if (bitmap.close) bitmap.close();

    let blob = await blobOf(canvas, "image/webp", 0.82);
    if (!blob) blob = await blobOf(canvas, "image/jpeg", 0.82);
    if (!blob) throw new Error("Не удалось сжать фото.");
    return blob;
  }

  async function add({ day, author, comment, passphrase, files, onStep }) {
    const supabase = db();
    if (!supabase) {
      throw new Error("Альбом ещё не подключён. Впиши адрес и anon-ключ в js/config.js.");
    }
    const word = passphrase || code;
    if (!word) throw new Error("Нужно кодовое слово.");
    if (!files || !files.length) throw new Error("Добавь хотя бы одно фото.");
    if (files.length > MAX_FILES) throw new Error("За один раз можно до 20 фото.");

    const ticket = await supabase.rpc("create_upload_ticket", { p_code: word });
    if (ticket.error) throw ticket.error;
    const token = ticket.data;

    const paths = [];
    for (let i = 0; i < files.length; i += 1) {
      const blob = files[i];
      const ext = blob.type === "image/jpeg" ? "jpg" : "webp";
      const path = `${token}/${crypto.randomUUID()}.${ext}`;
      const uploaded = await supabase.storage.from("memories").upload(path, blob, {
        contentType: blob.type || "image/webp",
        cacheControl: "31536000",
        upsert: false
      });
      if (uploaded.error) throw uploaded.error;
      paths.push(path);
      if (onStep) onStep(i + 1, files.length);
    }

    const saved = await supabase.rpc("add_memory", {
      p_code: word,
      p_day: day,
      p_author: author,
      p_comment: comment || "",
      p_token: token,
      p_photos: paths
    });
    if (saved.error) throw saved.error;
    code = word;
    return mapRow(saved.data);
  }

  async function update(id, author, comment, password) {
    const supabase = db();
    if (!supabase) throw new Error("Альбом ещё не подключён. Впиши адрес и anon-ключ в js/config.js.");
    const pass = password || admin;
    if (!pass) throw new Error("Нужен пароль для правки.");
    const saved = await supabase.rpc("update_memory", {
      p_admin: pass,
      p_id: id,
      p_author: author,
      p_comment: comment || ""
    });
    if (saved.error) throw saved.error;
    admin = pass;
    return mapRow(saved.data);
  }

  async function remove(id, password) {
    const supabase = db();
    if (!supabase) throw new Error("Альбом ещё не подключён. Впиши адрес и anon-ключ в js/config.js.");
    const pass = password || admin;
    if (!pass) throw new Error("Нужен пароль для правки.");
    const removed = await supabase.rpc("delete_memory", { p_admin: pass, p_id: id });
    if (removed.error) throw removed.error;
    admin = pass;
  }

  window.ALBUM = {
    configured,
    hasCode: () => Boolean(code),
    hasAdmin: () => Boolean(admin),
    counts,
    list,
    add,
    update,
    remove,
    compress,
    explain,
    maxFiles: MAX_FILES
  };
})();
