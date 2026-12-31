/* Public homepage: everything below is loaded from the database, so the admin can change it from the portal. */
(async function () {
  "use strict";
  const { $, $$, esc, fmtDate, safeUrl } = UI;
  UI.initTheme();
  $("#year").textContent = new Date().getFullYear();
  $("#menuBtn").onclick = () => $("#nav").classList.toggle("open");
  $$("#nav a").forEach((a) => (a.onclick = () => $("#nav").classList.remove("open")));

  let home = Store.DEFAULTS.home, contact = Store.DEFAULTS.contact, settings = Store.DEFAULTS.settings, courses = [], news = [];
  try {
    await Store.init();
    [home, contact, settings] = await Promise.all([Store.siteDoc("home"), Store.siteDoc("contact"), Store.siteDoc("settings")]);
    courses = (await Store.list("courses")).filter((c) => c.visible !== false).sort((a, b) => (a.order || 0) - (b.order || 0));
    news = (await Store.list("news")).filter((n) => n.published !== false).sort((a, b) => String(b.date).localeCompare(String(a.date)));
  } catch (e) {
    console.error(e);
  }

  /* Login → the existing Aero-One Training Portal */
  const portal = (settings.portalUrl || window.AERO_PORTAL_URL || "").trim();
  $$("[data-portal]").forEach((a) => {
    if (portal && UI.safeUrl(portal) !== "#") a.href = UI.safeUrl(portal);
    else a.onclick = (e) => { e.preventDefault(); UI.toast("The Training Portal address has not been set yet (Website editor → Contact & settings)."); };
  });

  /* text blocks */
  $$("[data-t]").forEach((el) => { const v = home[el.dataset.t]; if (v != null) el.textContent = v; });
  if (home.heroImage) $("#heroImg").src = safeUrl(home.heroImage);

  /* Main photo slideshow (photos added in the editor → Homepage → Main photo slideshow) */
  (async () => {
    let slides = [];
    try { slides = (await Store.list("site")).filter((d) => d.type === "slide" && d.image).sort((a, b) => (a.order || 0) - (b.order || 0)); }
    catch (e) { return; }
    if (!slides.length) return;
    const frame = $(".hero-media .frame");
    frame.innerHTML = slides.map((sl, i) => `<img class="slide${i === 0 ? " on" : ""}" src="${esc(safeUrl(sl.image))}" alt="Aero-One Aviation training photo ${i + 1}">`).join("") +
      (slides.length > 1 ? `<div class="slide-dots">${slides.map((_, i) => `<button class="${i === 0 ? "on" : ""}" data-i="${i}" aria-label="Show photo ${i + 1}"></button>`).join("")}</div>` : "");
    if (slides.length < 2) return;
    const pics = $$(".slide", frame), dots = $$(".slide-dots button", frame);
    const secs = Math.min(30, Math.max(2, +home.slideSeconds || 5));
    let cur = 0, timer;
    const show = (n) => {
      pics[cur].classList.remove("on"); dots[cur].classList.remove("on");
      cur = (n + pics.length) % pics.length;
      pics[cur].classList.add("on"); dots[cur].classList.add("on");
    };
    const run = () => { clearInterval(timer); timer = setInterval(() => { if (!document.hidden) show(cur + 1); }, secs * 1000); };
    dots.forEach((d) => (d.onclick = () => { show(+d.dataset.i); run(); }));
    run();
  })();
  if (home.aboutImage) $("#aboutImg").src = safeUrl(home.aboutImage);

  /* how it works */
  $("#steps").innerHTML = (home.steps || []).map((s, i) =>
    `<div class="step"><div class="n">0${i + 1}</div><h3>${esc(String(s.title).toUpperCase())}</h3><p>${esc(s.text)}</p></div>`).join("");

  /* courses */
  const accents = ["#CF9270", "#2F4A68", "#6E9A7A", "#D3BC94"];
  $("#courseGrid").innerHTML = courses.length ? courses.map((c, i) => `
    <article class="course-card" style="--accent:${esc(c.accent || accents[i % 4])}" data-course="${esc(c.id)}" tabindex="0">
      ${UI.mark("mark")}
      <h3>${esc(c.title)}</h3>
      ${c.duration ? `<div class="course-meta">${esc(c.duration)}</div>` : ""}
      <p>${esc(c.summary)}</p>
      <span class="link-arrow">Learn more &nbsp;&gt;</span>
    </article>`).join("") : `<p class="muted">Courses will be listed here soon.</p>`;
  $$("[data-course]").forEach((el) => {
    const open = () => openCourse(courses.find((c) => c.id === el.dataset.course));
    el.onclick = open;
    el.onkeydown = (e) => { if (e.key === "Enter") open(); };
  });

  function openCourse(c) {
    const m = UI.modal({
      title: c.title,
      body: `${c.duration || c.price ? `<p class="muted"><b>${esc([c.duration, c.price && "Price: " + c.price].filter(Boolean).join("  ·  "))}</b></p>` : ""}
             <p class="rich">${esc(c.details || c.summary)}</p>`,
      foot: `<button class="btn btn-peach" data-go>Book this course</button>`
    });
    m.el.querySelector("[data-go]").onclick = () => { m.close(); openBooking(c.title); };
  }

  /* news */
  const newsCard = (n) => `<article class="news-card" data-news="${esc(n.id)}" tabindex="0">
      ${n.image ? `<img src="${esc(safeUrl(n.image))}" alt="">` : ""}
      <div class="news-top"><span class="tag">${esc(n.tag || "News")}</span><span>${esc(fmtDate(n.date))}</span></div>
      <h3>${esc(n.title)}</h3><p>${esc(n.summary)}</p></article>`;
  const bindNews = (root) => $$("[data-news]", root).forEach((el) => {
    const open = () => openNews(news.find((n) => n.id === el.dataset.news));
    el.onclick = open;
    el.onkeydown = (e) => { if (e.key === "Enter") open(); };
  });
  $("#newsGrid").innerHTML = news.length ? news.slice(0, 3).map(newsCard).join("") : `<p class="muted">No news yet.</p>`;
  bindNews($("#newsGrid"));
  $("#allNews").onclick = () => {
    const m = UI.modal({ title: "All news", wide: true, body: `<div class="news-grid">${news.map(newsCard).join("") || "<p>No news yet.</p>"}</div>` });
    bindNews(m.el);
  };
  function openNews(n) {
    $$(".modal-back").forEach((b) => b.remove());
    UI.modal({
      title: n.title, wide: !!n.image,
      body: `${n.image ? `<img src="${esc(safeUrl(n.image))}" alt="" style="border-radius:14px;margin-bottom:18px">` : ""}
             <div class="news-top" style="margin-bottom:14px"><span class="tag">${esc(n.tag || "News")}</span><span>${esc(fmtDate(n.date))}</span></div>
             <p><b>${esc(n.summary)}</b></p><p class="rich">${esc(n.body || "")}</p>`
    });
  }

  /* contact */
  const wa = String(contact.whatsapp || "").replace(/[^\d]/g, "");
  $("#contactList").innerHTML = [
    contact.phone && `<a href="tel:${esc(contact.phone.replace(/\s/g, ""))}"><span class="ic">TEL</span>${esc(contact.phone)}</a>`,
    wa && `<a href="https://wa.me/${wa}" target="_blank" rel="noopener"><span class="ic">WA</span>WhatsApp us</a>`,
    contact.email && `<a href="mailto:${esc(contact.email)}"><span class="ic">@</span>${esc(contact.email)}</a>`,
    contact.address && `<div><span class="ic">LOC</span>${esc(contact.address)}</div>`,
    contact.hours && `<div><span class="ic">HRS</span>${esc(contact.hours)}</div>`
  ].filter(Boolean).join("");
  $("#footContact").innerHTML = [contact.phone, contact.email, contact.address].filter(Boolean).map((x) => `<div class="line">${esc(x)}</div>`).join("");
  $("#footSocial").innerHTML = [["Instagram", contact.instagram], ["Facebook", contact.facebook], ["YouTube", contact.youtube], ["WhatsApp", wa && "https://wa.me/" + wa]]
    .filter((x) => x[1]).map(([t, u]) => `<a href="${esc(safeUrl(u))}" target="_blank" rel="noopener">${t}</a>`).join("");

  /* booking + contact forms (saved as requests the admin and instructors see in the portal) */
  $$("[data-book]").forEach((b) => (b.onclick = () => openBooking()));
  function openBooking(course) {
    const opts = courses.map((c) => c.title).concat(["Not sure yet"]);
    const m = UI.modal({
      title: "Book a session",
      body: `<form id="bookForm">
        <div class="grid-2">${UI.field("Full name", "name", "", "text", "required")}${UI.field("Email", "email", "", "email", "required")}</div>
        <div class="grid-2">${UI.field("Phone / WhatsApp", "phone")}${UI.select("Course", "course", opts, course || opts[0])}</div>
        <div class="grid-2">${UI.field("Preferred date", "preferredDate", "", "date", `min="${UI.today()}"`)}${UI.field("Check date (if any)", "checkDate", "", "date")}</div>
        ${UI.field("Message", "message", "", "textarea", 'placeholder="Aircraft type, experience, what you want to practise…"')}
      </form>`,
      foot: `<button class="btn btn-ghost" data-x>Cancel</button><button class="btn btn-peach" data-send>Send request</button>`
    });
    m.el.querySelector("[data-x]").onclick = m.close;
    m.el.querySelector("[data-send]").onclick = async (ev) => {
      const f = m.el.querySelector("#bookForm");
      if (!f.reportValidity()) return;
      ev.target.disabled = true;
      try {
        await Store.add("bookings", { ...UI.formData(f), status: "new", source: "website", createdAt: UI.today() });
        m.close();
        UI.toast("Thank you — we will contact you to confirm your session.");
      } catch (e) { ev.target.disabled = false; UI.toast("Could not send. Please try WhatsApp or email.", true); }
    };
  }
  $("#contactForm").onsubmit = async (e) => {
    e.preventDefault();
    const f = e.target;
    try {
      await Store.add("bookings", { ...UI.formData(f), course: "General enquiry", status: "new", source: "contact form", createdAt: UI.today() });
      f.reset();
      UI.toast("Message sent. We will reply soon.");
    } catch (err) { UI.toast("Could not send. Please try WhatsApp or email.", true); }
  };
})();
