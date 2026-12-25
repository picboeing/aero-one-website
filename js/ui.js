/* Shared UI helpers */
(function () {
  "use strict";
  const UI = {};
  UI.$ = (s, r = document) => r.querySelector(s);
  UI.$$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  UI.esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  UI.safeUrl = (u) => {
    const s = String(u || "").trim();
    if (/^(https?:|mailto:|tel:)/i.test(s) || /^data:image\//i.test(s) || /^assets\//.test(s)) return s;
    if (/^[\w.-]+\.[a-z]{2,}(\/|$)/i.test(s)) return "https://" + s;
    return "#";
  };
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  UI.MONTHS_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  UI.fmtDate = (iso) => {
    if (!iso) return "";
    const [y, m, d] = String(iso).slice(0, 10).split("-").map(Number);
    if (!y) return iso;
    return `${d} ${MONTHS[m - 1]} ${y}`;
  };
  UI.today = () => Store.localISO(new Date());

  UI.toast = (msg, err) => {
    const t = document.createElement("div");
    t.className = "toast" + (err ? " err" : "");
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(() => t.remove(), err ? 4500 : 2600);
  };

  /* Modal: returns {el, close}. html is the body; foot is optional footer html. */
  UI.modal = ({ title, body, foot = "", wide = false, onClose }) => {
    const back = document.createElement("div");
    back.className = "modal-back";
    back.innerHTML = `<div class="modal${wide ? " wide" : ""}" role="dialog" aria-modal="true">
      <div class="modal-head"><h3>${UI.esc(title)}</h3><button class="x" aria-label="Close">&times;</button></div>
      <div class="modal-body">${body}</div>${foot ? `<div class="modal-foot">${foot}</div>` : ""}</div>`;
    const close = () => { back.remove(); document.removeEventListener("keydown", onKey); onClose && onClose(); };
    const onKey = (e) => { if (e.key === "Escape") close(); };
    back.addEventListener("mousedown", (e) => { if (e.target === back) close(); });
    back.querySelector(".x").onclick = close;
    document.addEventListener("keydown", onKey);
    document.body.appendChild(back);
    const first = back.querySelector("input,select,textarea");
    if (first) setTimeout(() => first.focus(), 30);
    return { el: back, close };
  };
  UI.confirm = (text, okLabel = "Delete") => new Promise((res) => {
    const m = UI.modal({
      title: "Please confirm", body: `<p>${UI.esc(text)}</p>`,
      foot: `<button class="btn btn-ghost" data-a="no">Cancel</button><button class="btn btn-peach" data-a="yes">${UI.esc(okLabel)}</button>`,
      onClose: () => res(false)
    });
    m.el.querySelector('[data-a="no"]').onclick = () => m.close();
    m.el.querySelector('[data-a="yes"]').onclick = () => { res(true); m.close(); };
  });

  /* Form helpers */
  UI.formData = (form) => {
    const o = {};
    UI.$$("[name]", form).forEach((el) => {
      if (el.type === "checkbox" && el.dataset.group) { (o[el.name] = o[el.name] || []); if (el.checked) o[el.name].push(el.value); }
      else if (el.type === "checkbox") o[el.name] = el.checked;
      else if (el.type === "file") { /* handled separately */ }
      else o[el.name] = el.value.trim();
    });
    return o;
  };
  UI.field = (label, name, value = "", type = "text", extra = "") =>
    `<div class="field"><label for="f_${name}">${UI.esc(label)}</label>${
      type === "textarea"
        ? `<textarea id="f_${name}" name="${name}" ${extra}>${UI.esc(value)}</textarea>`
        : `<input id="f_${name}" name="${name}" type="${type}" value="${UI.esc(value)}" ${extra}>`
    }</div>`;
  UI.select = (label, name, options, value = "", extra = "") =>
    `<div class="field"><label for="f_${name}">${UI.esc(label)}</label><select id="f_${name}" name="${name}" ${extra}>${options
      .map((o) => { const [v, t] = Array.isArray(o) ? o : [o, o]; return `<option value="${UI.esc(v)}"${String(v) === String(value) ? " selected" : ""}>${UI.esc(t)}</option>`; })
      .join("")}</select></div>`;

  /* Image upload: resize + compress in the browser so it fits in the database (no paid file storage needed). */
  UI.compressImage = (file, maxW = 1600, quality = 0.8) => new Promise((res, rej) => {
    if (!file || !/^image\//.test(file.type)) return rej(new Error("Please choose an image file."));
    const r = new FileReader();
    r.onerror = () => rej(new Error("Could not read the file."));
    r.onload = () => {
      const img = new Image();
      img.onerror = () => rej(new Error("Could not open the image."));
      img.onload = () => {
        let w = img.width, h = img.height;
        const s = Math.min(1, maxW / w);
        w = Math.round(w * s); h = Math.round(h * s);
        const c = document.createElement("canvas");
        c.width = w; c.height = h;
        c.getContext("2d").drawImage(img, 0, 0, w, h);
        let q = quality, out = c.toDataURL("image/jpeg", q);
        while (out.length > 700000 && q > 0.4) { q -= 0.1; out = c.toDataURL("image/jpeg", q); }
        res(out);
      };
      img.src = r.result;
    };
    r.readAsDataURL(file);
  });
  UI.readFile = (file, maxBytes = 700 * 1024) => new Promise((res, rej) => {
    if (file.size > maxBytes) return rej(new Error(`File is ${(file.size / 1024 / 1024).toFixed(1)} MB. Files up to 0.7 MB can be uploaded; for bigger files paste a Google Drive, Dropbox or YouTube link instead.`));
    const r = new FileReader();
    r.onload = () => res(r.result);
    r.onerror = () => rej(new Error("Could not read the file."));
    r.readAsDataURL(file);
  });
  UI.downloadDataUrl = (dataUrl, name) => {
    const a = document.createElement("a");
    a.href = dataUrl; a.download = name || "file";
    document.body.appendChild(a); a.click(); a.remove();
  };

  /* Day / Night theme */
  UI.initTheme = () => {
    let t = null;
    try { t = localStorage.getItem("aeroone-theme"); } catch (e) { /* storage unavailable */ }
    if (!t) t = window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    document.documentElement.dataset.theme = t;
    UI.$$(".theme-toggle").forEach((b) => {
      b.setAttribute("aria-label", "Switch day / night");
      b.onclick = () => {
        const n = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
        document.documentElement.dataset.theme = n;
        try { localStorage.setItem("aeroone-theme", n); } catch (e) { /* ignore */ }
      };
    });
  };
  UI.logo = (cls = "") => `<img class="logo-day ${cls}" src="assets/logo-day.svg" alt="Aero-One Aviation"><img class="logo-night ${cls}" src="assets/logo-night.svg" alt="Aero-One Aviation">`;
  UI.mark = (cls = "") => `<img class="mark-day ${cls}" src="assets/mark-day.svg" alt=""><img class="mark-night ${cls}" src="assets/mark-night.svg" alt="">`;
  window.UI = UI;
})();
