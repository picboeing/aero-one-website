/* Aero-One portal: login + admin / instructor / student dashboards. */
(async function () {
  "use strict";
  const { $, $$, esc, fmtDate } = UI;
  const app = $("#app");
  UI.initTheme();

  try { await Store.init(); }
  catch (e) {
    app.innerHTML = `<div style="padding:60px;max-width:640px;margin:auto"><h2>Could not connect</h2><p>${esc(e.message)}</p><p class="muted">Check the Firebase settings in js/config.js.</p></div>`;
    return;
  }

  /* ---------------- state ---------------- */
  let me = null;                 // signed-in profile (users doc + uid)
  let pendingMsg = "";           // message to show on the login screen
  let settings = Store.DEFAULTS.settings;
  const today = () => UI.today();
  const isStaff = () => me && (me.role === "admin" || me.role === "instructor");
  const isAdmin = () => me && me.role === "admin";
  const byDate = (a, b) => String(a.date + (a.start || "")).localeCompare(String(b.date + (b.start || "")));
  const errMsg = (e) => (e && e.message ? e.message : String(e)).replace(/^Firebase: /, "");
  const fail = (e) => { console.error(e); UI.toast(/permission/i.test(errMsg(e)) ? "You don't have permission for that." : errMsg(e), true); };

  if (Store.mode === "demo") {
    const bar = $("#demoBar");
    bar.classList.remove("hidden");
    bar.innerHTML = `<span>DEMO MODE — sample data, saved only in this browser. Add your firebase-config.js to go live${Store.persistent() ? "" : " (and lost on refresh)"}.</span><button id="resetDemo">Reset demo data</button>`;
    $("#resetDemo").onclick = async () => { if (await UI.confirm("Reset all demo data to the samples?", "Reset")) { Store.reset(); location.hash = ""; location.reload(); } };
  }

  /* ---------------- data access ---------------- */
  const D = {
    courses: async () => (await Store.list("courses")).sort((a, b) => (a.order || 0) - (b.order || 0)),
    bookings: () => Store.list("bookings")
  };
  const portalUrl = () => (settings.portalUrl || window.AERO_PORTAL_URL || "").trim();

  /* ---------------- auth: same accounts and same admin rule as the Training Portal ---------------- */
  Store.auth.onChange(async (user) => {
    if (!user) { me = null; return renderLogin(); }
    let prof = null;
    try { prof = await Store.get("users", user.uid); } catch (e) { prof = null; }
    const email = (user.email || "").toLowerCase();
    const listed = (Store.ADMIN_EMAILS || []).includes(email);
    if (!(prof && prof.role === "admin" && prof.active !== false) && !(listed && prof)) {
      pendingMsg = listed
        ? "Open the Training Portal once with this account first (it sets up your admin profile), then come back here."
        : "The website editor is for the admin only. Students and instructors: please use the Training Portal.";
      return Store.auth.signOut();
    }
    me = { ...prof, uid: user.uid, email };
    settings = await Store.siteDoc("settings");
    renderShell();
    route();
  });
  window.addEventListener("hashchange", () => me && route());

  function renderLogin() {
    const msg = pendingMsg; pendingMsg = "";
    const p = portalUrl();
    app.innerHTML = `<div class="login-page">
      <div class="login-art"><div class="txt"><h2>LEARN. <span>SIMULATE.</span> FLY.</h2><p>Edit the homepage, courses, news and contact details of the Aero-One website.</p></div></div>
      <div class="login-box"><div class="login-card">
        <div class="brand-row"><a href="index.html">${UI.logo()}</a><button class="theme-toggle"></button></div>
        <h1>Website editor</h1>
        <div class="muted">Sign in with your Training Portal admin account.</div>
        <div class="roles"><span>Admin only</span></div>
        ${msg ? `<div class="err-box">${esc(msg)}</div>` : ""}
        <div id="loginErr"></div>
        <form id="loginForm">
          ${UI.field("Email", "email", "", "email", 'required autocomplete="username"')}
          ${UI.field("Password", "password", "", "password", 'required autocomplete="current-password"')}
          <button class="btn btn-peach btn-lg" type="submit">Sign in</button>
        </form>
        <div class="row"><a href="index.html">&larr; Back to website</a>${p ? `<a href="${esc(UI.safeUrl(p))}">Training Portal &rarr;</a>` : `<button id="forgot" type="button">Forgot password?</button>`}</div>
        ${Store.mode === "demo" ? `<div class="demo-logins"><b>Demo mode — try it:</b><div class="btns">
          <button class="btn btn-ghost btn-sm" data-demo="admin@aero-one.demo|admin123">Sign in as admin</button></div></div>` : ""}
      </div></div></div>`;
    UI.initTheme();
    const form = $("#loginForm");
    const showErr = (m) => ($("#loginErr").innerHTML = `<div class="err-box">${esc(m)}</div>`);
    form.onsubmit = async (e) => {
      e.preventDefault();
      const { email, password } = UI.formData(form);
      const b = form.querySelector("button"); b.disabled = true; b.textContent = "Signing in…";
      try { await Store.auth.signIn(email, password); }
      catch (err) { showErr(errMsg(err)); b.disabled = false; b.textContent = "Sign in"; }
    };
    if ($("#forgot")) $("#forgot").onclick = async () => {
      const email = form.email.value.trim();
      if (!email) return showErr("Type your email first, then press “Forgot password?”.");
      try { UI.toast(await Store.auth.reset(email)); } catch (err) { showErr(errMsg(err)); }
    };
    $$("[data-demo]").forEach((b) => (b.onclick = () => {
      const [e, pw] = b.dataset.demo.split("|");
      form.email.value = e; form.password.value = pw; form.requestSubmit();
    }));
  }

  /* ---------------- shell + router ---------------- */
  const NAV = [["Website"], ["overview", "Overview", "◎"], ["bookings", "Booking requests", "✉"], ["site", "Homepage", "⌂"], ["courses", "Courses", "≡"], ["news", "News", "✎"], ["contact", "Contact & settings", "☎"]];
  function renderShell() {
    const p = portalUrl();
    app.innerHTML = `<div class="portal">
      <aside class="side">
        <a href="index.html"><img class="logo" src="assets/logo-night.svg" alt="Aero-One Aviation"></a>
        <div class="who"><b>${esc(me.name || me.email)}</b><span>Website admin</span></div>
        <nav id="sideNav">${NAV.map((n) => (n.length === 1 ? `<div class="grp">${n[0]}</div>` : `<a href="#${n[0]}" data-v="${n[0]}"><span class="ico">${n[2]}</span>${n[1]}</a>`)).join("")}</nav>
        <div class="bottom"><button class="theme-toggle" style="padding:0"></button><a href="index.html" target="_blank">View website ↗</a>${p ? `<a href="${esc(UI.safeUrl(p))}" target="_blank">Training Portal ↗</a>` : ""}<button id="signOut">Sign out</button></div>
      </aside>
      <main class="main" id="view"></main></div>`;
    UI.initTheme();
    $("#signOut").onclick = () => Store.auth.signOut();
  }
  const VIEWS = {};
  async function route() {
    const allowed = NAV.filter((n) => n.length > 1).map((n) => n[0]);
    let v = location.hash.slice(1);
    if (!allowed.includes(v)) v = "overview";
    $$("#sideNav a").forEach((a) => a.classList.toggle("on", a.dataset.v === v));
    const view = $("#view");
    view.innerHTML = `<div class="muted" style="padding:40px 0">Loading…</div>`;
    try { await VIEWS[v](view); }
    catch (e) { console.error(e); view.innerHTML = `<div class="panel"><h2>Something went wrong</h2><p class="muted">${esc(errMsg(e))}</p>${/permission/i.test(errMsg(e)) ? `<p class="muted">Add the website rules from README.md to your Firestore rules.</p>` : ""}</div>`; }
    window.scrollTo(0, 0);
  }
  const refresh = () => route();
  const head = (title, sub = "", acts = "") => `<div class="topline"><div><h1>${esc(title)}</h1>${sub ? `<div class="sub">${sub}</div>` : ""}</div><div class="acts">${acts}</div></div>`;
  const badge = (s) => `<span class="badge ${esc(s)}">${esc(s)}</span>`;

  /* ================= OVERVIEW ================= */
  VIEWS.overview = async (el) => {
    const [bookings, courses, news] = await Promise.all([D.bookings(), D.courses(), Store.list("news")]);
    const nb = bookings.filter((b) => b.status === "new").sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    const p = portalUrl();
    el.innerHTML = head(`Welcome, ${(me.name || "").split(" ")[0] || "admin"}`, `Website editor · ${fmtDate(today())}`, `<a class="btn btn-ghost btn-sm" href="index.html" target="_blank">View website ↗</a>`) +
      `<div class="stats">
        <div class="stat peach" data-go="bookings"><div class="k">New requests</div><div class="v">${nb.length}</div></div>
        <div class="stat" data-go="courses"><div class="k">Courses on website</div><div class="v">${courses.filter((c) => c.visible !== false).length}</div></div>
        <div class="stat" data-go="news"><div class="k">News posts</div><div class="v">${news.filter((n) => n.published !== false).length}</div></div></div>
      <div class="two-col"><div class="panel"><div class="panel-head"><h2>New booking requests</h2><a class="link-arrow" href="#bookings">All &gt;</a></div>
        ${nb.slice(0, 6).map((b) => `<div class="list-item"><div class="grow"><b>${esc(b.name)}</b><span>${esc(b.course)} · ${b.preferredDate ? "prefers " + esc(fmtDate(b.preferredDate)) : "no date yet"} · via ${esc(b.source || "website")}</span></div></div>`).join("") || `<div class="empty">No new requests.</div>`}</div>
      <div class="panel"><h2>Training Portal</h2>
        <p class="muted">Logins, roster, study material, Question Bank access and student progress are managed in your Training Portal. Every “Login” button on the website opens it.</p>
        ${p ? `<a class="btn btn-peach btn-sm" href="${esc(UI.safeUrl(p))}" target="_blank">Open Training Portal ↗</a>` : `<div class="err-box">The portal address is not set yet.</div><a class="btn btn-peach btn-sm" href="#contact">Set it now</a>`}</div></div>`;
    $$("[data-go]", el).forEach((s) => (s.onclick = () => (location.hash = s.dataset.go)));
  };

  /* ================= BOOKINGS ================= */
  const bk = { tab: "new" };
  VIEWS.bookings = async (el) => {
    const all = (await D.bookings()).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    const list = bk.tab === "all" ? all : all.filter((b) => b.status === bk.tab);
    const count = (s) => all.filter((b) => b.status === s).length;
    el.innerHTML = head("Booking requests", "Requests from the website booking form and contact form. Add the confirmed session in the Training Portal roster.") +
      `<div class="panel"><div class="panel-head"><div class="tabs">${[["new", `New (${count("new")})`], ["confirmed", `Confirmed (${count("confirmed")})`], ["declined", `Declined (${count("declined")})`], ["all", `All (${all.length})`]]
        .map(([k, t]) => `<button data-tab="${k}" class="${bk.tab === k ? "on" : ""}">${t}</button>`).join("")}</div></div>
      <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Received</th><th>From</th><th>Course</th><th>Preferred</th><th>Message</th><th>Status</th><th></th></tr></thead><tbody>
      ${list.map((b) => `<tr><td>${esc(fmtDate(b.createdAt))}<div class="sub">via ${esc(b.source || "website")}</div></td>
        <td><b>${esc(b.name)}</b><div class="sub">${esc(b.email || "")}${b.phone ? "<br>" + esc(b.phone) : ""}</div></td>
        <td>${esc(b.course || "")}</td>
        <td>${b.preferredDate ? esc(fmtDate(b.preferredDate)) : "—"}${b.preferredTime ? `<div class="sub">${esc(b.preferredTime)}</div>` : ""}${b.checkDate ? `<div class="sub">Check: ${esc(fmtDate(b.checkDate))}</div>` : ""}</td>
        <td style="max-width:260px">${esc(b.message || "")}${b.reply ? `<div class="sub">Reply: ${esc(b.reply)}</div>` : ""}</td>
        <td>${badge(b.status)}</td>
        <td class="acts">${b.status === "new" ? `<button class="btn btn-peach btn-sm" data-ok="${b.id}">Confirm</button><button class="btn btn-ghost btn-sm" data-no="${b.id}">Decline</button>` : ""}
          ${b.email ? `<a class="btn btn-ghost btn-sm" href="mailto:${esc(b.email)}?subject=${encodeURIComponent("Aero-One Aviation — " + (b.course || "your request"))}">Email</a>` : ""}
          <button class="btn btn-danger btn-sm" data-del="${b.id}">Delete</button></td></tr>`).join("") || `<tr><td colspan="7" class="empty">Nothing here.</td></tr>`}
      </tbody></table></div></div>`;
    $$("[data-tab]", el).forEach((b) => (b.onclick = () => { bk.tab = b.dataset.tab; refresh(); }));
    $$("[data-del]", el).forEach((b) => (b.onclick = async () => { if (await UI.confirm("Delete this request?")) { try { await Store.remove("bookings", b.dataset.del); refresh(); } catch (e) { fail(e); } } }));
    $$("[data-no]", el).forEach((b) => (b.onclick = () => replyForm(all.find((x) => x.id === b.dataset.no), "declined")));
    $$("[data-ok]", el).forEach((b) => (b.onclick = () => confirmBooking(all.find((x) => x.id === b.dataset.ok))));
  };
  function replyForm(b, status) {
    const m = UI.modal({
      title: status === "declined" ? "Decline request" : "Confirm request",
      body: `<p>${esc(b.name)} — ${esc(b.course)}</p>${UI.field("Note (optional, for your records)", "reply", "", "textarea")}`,
      foot: `<button class="btn btn-ghost" data-x>Back</button><button class="btn btn-peach" data-s>${status === "declined" ? "Decline" : "Confirm"}</button>`
    });
    m.el.querySelector("[data-x]").onclick = m.close;
    m.el.querySelector("[data-s]").onclick = async () => {
      try { await Store.update("bookings", b.id, { status, reply: m.el.querySelector("[name=reply]").value.trim(), handledBy: me.name }); m.close(); UI.toast("Request updated"); refresh(); }
      catch (e) { fail(e); }
    };
  }
  function confirmBooking(b) { replyForm(b, "confirmed"); }

  /* ================= WEBSITE: HOMEPAGE (admin) ================= */
  VIEWS.site = async (el) => {
    const h = await Store.siteDoc("home");
    const steps = h.steps || Store.DEFAULTS.home.steps;
    const imgPick = (key, label) => `<div class="field"><label>${label}</label><div class="img-pick"><img id="prev_${key}" src="${esc(UI.safeUrl(h[key]))}" alt="">
      <div><input type="file" accept="image/*" data-img="${key}"><div><button type="button" class="link-arrow" data-reset="${key}" style="margin-top:8px">Use original photo</button></div></div></div><small>Photos are resized automatically.</small></div>`;
    el.innerHTML = head("Website: homepage", "Edit the words and photos on the public homepage. Changes go live as soon as you save.", `<a class="btn btn-ghost btn-sm" href="index.html" target="_blank">View website ↗</a>`) +
      `<form id="hForm" class="panel">
        <div class="editor-section"><h3>Top section (hero)</h3>
          ${UI.field("Small label above the headline", "heroBadge", h.heroBadge)}
          <div class="grid-3">${UI.field("Headline line 1 (navy)", "heroTitle1", h.heroTitle1)}${UI.field("Headline line 2 (peach)", "heroTitle2", h.heroTitle2)}${UI.field("Headline line 3 (navy, optional)", "heroTitle3", h.heroTitle3 || "")}</div>
          ${UI.field("Text under the headline", "heroText", h.heroText, "textarea")}
          ${imgPick("heroImage", "Main photo (shown when the slideshow below is empty)")}</div>
        <div class="editor-section"><h3>Main photo slideshow</h3>
          <p class="muted" style="margin-top:-6px">Add several photos and the homepage changes between them automatically. Change the order with the arrows. With no photos here, the main photo above is shown.</p>
          <div id="slideList" class="slide-list"><div class="muted">Loading…</div></div>
          <div class="grid-2" style="margin-top:14px">
            <div class="field"><label for="slideAdd">Add photos</label><input type="file" accept="image/*" multiple id="slideAdd"><small>You can choose many photos at once. They are resized automatically. About 10 photos keeps the page fast.</small></div>
            ${UI.field("Seconds per photo", "slideSeconds", h.slideSeconds || 5, "number", 'min="2" max="30"')}
          </div></div>
        <div class="editor-section"><h3>Cards on the photo</h3>
          <div class="grid-2">${UI.field("Top card — title", "cardTopTitle", h.cardTopTitle)}${UI.field("Top card — text", "cardTopText", h.cardTopText)}</div>
          <div class="grid-2">${UI.field("Bottom card — title", "cardBottomTitle", h.cardBottomTitle)}${UI.field("Bottom card — text (e.g. next intake date)", "cardBottomText", h.cardBottomText)}</div></div>
        <div class="editor-section"><h3>Courses section</h3>${UI.field("Heading", "teachTitle", h.teachTitle)}<small class="muted">The course cards themselves are edited under Website → Courses.</small></div>
        <div class="editor-section"><h3>How it works</h3>
          ${steps.map((s, i) => `<div class="grid-2">${UI.field(`Step ${i + 1} title`, `step${i}t`, s.title)}${UI.field(`Step ${i + 1} text`, `step${i}x`, s.text)}</div>`).join("")}</div>
        <div class="editor-section"><h3>About us</h3>${UI.field("Heading", "aboutTitle", h.aboutTitle)}${UI.field("Text", "aboutText", h.aboutText, "textarea", 'style="min-height:160px"')}${imgPick("aboutImage", "About photo")}</div>
        <div class="editor-section"><h3>Booking band & news</h3>
          <div class="grid-2">${UI.field("Booking band heading", "ctaTitle", h.ctaTitle)}${UI.field("Booking band text", "ctaText", h.ctaText)}</div>
          ${UI.field("News section heading", "newsTitle", h.newsTitle)}</div>
        <div class="save-bar"><button class="btn btn-peach">Save homepage</button></div>
      </form>`;
    const imgs = { heroImage: h.heroImage, aboutImage: h.aboutImage };
    /* ---- slideshow photos: one document each in the "site" collection (keeps every photo under the size limit) ---- */
    const loadSlides = async () => (await Store.list("site")).filter((d) => d.type === "slide" && d.image).sort((a, b) => (a.order || 0) - (b.order || 0));
    const drawSlides = async () => {
      const box = $("#slideList", el);
      let sl = [];
      try { sl = await loadSlides(); } catch (err) { box.innerHTML = `<div class="err-box">${esc(errMsg(err))}</div>`; return; }
      box.innerHTML = sl.length ? sl.map((s, i) => `<div class="slide-thumb"><img src="${esc(UI.safeUrl(s.image))}" alt="Photo ${i + 1}"><span class="num">${i + 1}</span>
          <div class="slide-acts"><button type="button" data-sl="${i}" data-d="-1" ${i === 0 ? "disabled" : ""} aria-label="Move earlier">←</button><button type="button" data-sl="${i}" data-d="1" ${i === sl.length - 1 ? "disabled" : ""} aria-label="Move later">→</button><button type="button" class="del" data-sdel="${esc(s.id)}" aria-label="Remove photo">✕</button></div></div>`).join("")
        : `<div class="empty">No slideshow photos yet — the main photo above is shown.</div>`;
      $$("[data-sl]", box).forEach((b) => (b.onclick = async () => {
        const i = +b.dataset.sl, j = i + +b.dataset.d;
        try { await Promise.all([Store.update("site", sl[i].id, { order: j }), Store.update("site", sl[j].id, { order: i })]); drawSlides(); } catch (err) { fail(err); }
      }));
      $$("[data-sdel]", box).forEach((b) => (b.onclick = async () => {
        if (!(await UI.confirm("Remove this photo from the slideshow?", "Remove"))) return;
        try { await Store.remove("site", b.dataset.sdel); UI.toast("Photo removed — live now"); drawSlides(); } catch (err) { fail(err); }
      }));
    };
    drawSlides();
    $("#slideAdd", el).onchange = async (ev) => {
      const files = Array.from(ev.target.files || []);
      if (!files.length) return;
      let start = 0;
      try { const cur = await loadSlides(); start = cur.length ? Math.max(...cur.map((s) => s.order || 0)) + 1 : 0; } catch (err) { /* empty */ }
      let done = 0;
      for (const [k, f] of files.entries()) {
        UI.toast(`Uploading photo ${k + 1} of ${files.length}…`);
        try {
          const image = await UI.compressImage(f, 1600, 0.78);
          await Store.set("site", "slide_" + Date.now().toString(36) + k, { type: "slide", image, order: start + k }, false);
          done++;
        } catch (err) { fail(err); }
      }
      ev.target.value = "";
      if (done) UI.toast(done === 1 ? "Photo added — live now" : `${done} photos added — live now`);
      drawSlides();
    };
    $$("[data-img]", el).forEach((inp) => (inp.onchange = async () => {
      try { const url = await UI.compressImage(inp.files[0]); imgs[inp.dataset.img] = url; $("#prev_" + inp.dataset.img).src = url; }
      catch (e) { UI.toast(e.message, true); }
    }));
    $$("[data-reset]", el).forEach((b) => (b.onclick = () => { const k = b.dataset.reset, src = Store.DEFAULTS.home[k] || "assets/hero.jpg"; imgs[k] = src; $("#prev_" + k).src = src; }));
    $("#hForm").onsubmit = async (e) => {
      e.preventDefault();
      const d = UI.formData(e.target);
      const out = { ...d, ...imgs, steps: steps.map((_, i) => ({ title: d[`step${i}t`], text: d[`step${i}x`] })) };
      steps.forEach((_, i) => { delete out[`step${i}t`]; delete out[`step${i}x`]; });
      try { await Store.set("site", "home", out); UI.toast("Homepage saved — it is live now"); } catch (err) { fail(err); }
    };
  };

  /* ================= WEBSITE: COURSES (admin) ================= */
  const ACCENTS = [["#CF9270", "Peach"], ["#2F4A68", "Navy"], ["#6E9A7A", "Sage"], ["#D3BC94", "Sand"]];
  VIEWS.courses = async (el) => {
    const cs = await D.courses();
    el.innerHTML = head("Website: courses", "These appear as cards on the homepage and in booking forms. Use the arrows to change the order.", `<button class="btn btn-peach btn-sm" id="addC">+ Add course</button>`) +
      `<div class="panel"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Order</th><th>Course</th><th>Duration</th><th>Price</th><th>On website</th><th></th></tr></thead><tbody>
      ${cs.map((c, i) => `<tr><td><span class="order-btns"><button data-up="${i}" ${i === 0 ? "disabled" : ""}>↑</button><button data-down="${i}" ${i === cs.length - 1 ? "disabled" : ""}>↓</button></span></td>
        <td><span class="swatch" style="background:${esc(c.accent || "#CF9270")}"></span><b>${esc(c.title)}</b><div class="sub">${esc(c.summary)}</div></td>
        <td>${esc(c.duration || "")}</td><td>${esc(c.price || "")}</td>
        <td><label class="check"><input type="checkbox" data-vis="${c.id}" ${c.visible !== false ? "checked" : ""}> Shown</label></td>
        <td class="acts"><button class="btn btn-ghost btn-sm" data-edit="${c.id}">Edit</button><button class="btn btn-danger btn-sm" data-del="${c.id}">Delete</button></td></tr>`).join("") || `<tr><td colspan="6" class="empty">No courses yet.</td></tr>`}
      </tbody></table></div></div>`;
    const swap = async (i, j) => {
      try { await Promise.all([Store.update("courses", cs[i].id, { order: j + 1 }), Store.update("courses", cs[j].id, { order: i + 1 })]); refresh(); } catch (e) { fail(e); }
    };
    $$("[data-up]", el).forEach((b) => (b.onclick = () => swap(+b.dataset.up, +b.dataset.up - 1)));
    $$("[data-down]", el).forEach((b) => (b.onclick = () => swap(+b.dataset.down, +b.dataset.down + 1)));
    $$("[data-vis]", el).forEach((b) => (b.onchange = async () => { try { await Store.update("courses", b.dataset.vis, { visible: b.checked }); UI.toast(b.checked ? "Shown on website" : "Hidden from website"); } catch (e) { fail(e); } }));
    $$("[data-del]", el).forEach((b) => (b.onclick = async () => { if (await UI.confirm("Delete this course from the website?")) { try { await Store.remove("courses", b.dataset.del); refresh(); } catch (e) { fail(e); } } }));
    $("#addC").onclick = () => courseForm({ order: cs.length + 1 });
    if (!cs.length) {
      el.insertAdjacentHTML("beforeend", `<div class="panel"><h2>Start quickly</h2><p class="muted">Add the four starter courses (Command Upgrade, Simulator Sessions, PBN & RNP, ETOPS) and three sample news posts, then edit them.</p><button class="btn btn-peach btn-sm" id="starter">Add starter content</button></div>`);
      $("#starter").onclick = async () => {
        const st = Store.starter();
        try { for (const c of st.courses) await Store.add("courses", c); for (const n of st.news) await Store.add("news", n); UI.toast("Starter content added"); refresh(); } catch (e) { fail(e); }
      };
    }
    $$("[data-edit]", el).forEach((b) => (b.onclick = () => courseForm(cs.find((c) => c.id === b.dataset.edit))));
  };
  function courseForm(c) {
    const m = UI.modal({
      title: c.id ? "Edit course" : "Add course", wide: true,
      body: `<form id="cfForm">${UI.field("Course name", "title", c.title || "", "text", "required")}
        ${UI.field("Short summary (on the card)", "summary", c.summary || "", "text", 'required maxlength="90"')}
        ${UI.field("Full description (shown when someone clicks the card)", "details", c.details || "", "textarea", 'style="min-height:150px"')}
        <div class="grid-3">${UI.field("Duration", "duration", c.duration || "", "text", 'placeholder="e.g. 6 sessions"')}${UI.field("Price", "price", c.price || "", "text", 'placeholder="e.g. AED 2,500 or On request"')}${UI.select("Card colour", "accent", ACCENTS, c.accent || "#CF9270")}</div>
        <label class="check"><input type="checkbox" name="visible" ${c.visible !== false ? "checked" : ""}> Show on the website</label></form>`,
      foot: `<button class="btn btn-ghost" data-x>Cancel</button><button class="btn btn-peach" data-save>Save course</button>`
    });
    m.el.querySelector("[data-x]").onclick = m.close;
    m.el.querySelector("[data-save]").onclick = async () => {
      const f = m.el.querySelector("#cfForm");
      if (!f.reportValidity()) return;
      const d = UI.formData(f);
      try { if (c.id) await Store.update("courses", c.id, d); else await Store.add("courses", { ...d, order: c.order }); m.close(); UI.toast("Course saved"); refresh(); } catch (e) { fail(e); }
    };
  }

  /* ================= WEBSITE: NEWS (admin) ================= */
  VIEWS.news = async (el) => {
    const ns = (await Store.list("news")).sort((a, b) => String(b.date).localeCompare(String(a.date)));
    el.innerHTML = head("Website: news", "The three latest published posts show on the homepage; all of them under “View all”.", `<button class="btn btn-peach btn-sm" id="addN">+ New post</button>`) +
      `<div class="panel"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Date</th><th>Post</th><th>Tag</th><th>Status</th><th></th></tr></thead><tbody>
      ${ns.map((n) => `<tr><td>${esc(fmtDate(n.date))}</td><td><b>${esc(n.title)}</b><div class="sub">${esc(n.summary)}</div></td><td>${esc(n.tag || "")}</td>
        <td>${badge(n.published !== false ? "active" : "inactive")}</td>
        <td class="acts"><button class="btn btn-ghost btn-sm" data-edit="${n.id}">Edit</button><button class="btn btn-danger btn-sm" data-del="${n.id}">Delete</button></td></tr>`).join("") || `<tr><td colspan="5" class="empty">No posts yet.</td></tr>`}
      </tbody></table></div><p class="muted" style="font-size:12px;margin:12px 0 0">Active = published on the website. Inactive = draft.</p></div>`;
    $("#addN").onclick = () => newsForm({});
    $$("[data-edit]", el).forEach((b) => (b.onclick = () => newsForm(ns.find((n) => n.id === b.dataset.edit))));
    $$("[data-del]", el).forEach((b) => (b.onclick = async () => { if (await UI.confirm("Delete this post?")) { try { await Store.remove("news", b.dataset.del); refresh(); } catch (e) { fail(e); } } }));
  };
  function newsForm(n) {
    let image = n.image || "";
    const m = UI.modal({
      title: n.id ? "Edit post" : "New post", wide: true,
      body: `<form id="nForm"><div class="grid-3">${UI.select("Tag", "tag", ["News", "Course", "Update", "Event", "Offer"], n.tag || "News")}${UI.field("Date", "date", n.date || today(), "date", "required")}
          <div class="field"><label>&nbsp;</label><label class="check"><input type="checkbox" name="published" ${n.published !== false ? "checked" : ""}> Published</label></div></div>
        ${UI.field("Headline", "title", n.title || "", "text", "required")}
        ${UI.field("Summary (on the card)", "summary", n.summary || "", "text", 'required maxlength="140"')}
        ${UI.field("Full text", "body", n.body || "", "textarea", 'style="min-height:150px"')}
        <div class="field"><label>Photo (optional)</label><div class="img-pick"><img id="nPrev" src="${esc(image || "assets/favicon.svg")}" alt=""><div><input type="file" accept="image/*" id="nImg">
          <div><button type="button" class="link-arrow" id="nNoImg" style="margin-top:8px">Remove photo</button></div></div></div></div></form>`,
      foot: `<button class="btn btn-ghost" data-x>Cancel</button><button class="btn btn-peach" data-save>Save post</button>`
    });
    $("#nImg", m.el).onchange = async (e) => { try { image = await UI.compressImage(e.target.files[0], 1200); $("#nPrev", m.el).src = image; } catch (err) { UI.toast(err.message, true); } };
    $("#nNoImg", m.el).onclick = () => { image = ""; $("#nPrev", m.el).src = "assets/favicon.svg"; };
    m.el.querySelector("[data-x]").onclick = m.close;
    m.el.querySelector("[data-save]").onclick = async () => {
      const f = m.el.querySelector("#nForm");
      if (!f.reportValidity()) return;
      const d = { ...UI.formData(f), image };
      try { if (n.id) await Store.update("news", n.id, d); else await Store.add("news", d); m.close(); UI.toast("Post saved"); refresh(); } catch (e) { fail(e); }
    };
  }

  /* ================= WEBSITE: CONTACT & SETTINGS (admin) ================= */
  VIEWS.contact = async (el) => {
    const [c, s] = await Promise.all([Store.siteDoc("contact"), Store.siteDoc("settings")]);
    el.innerHTML = head("Website: contact & settings", "Contact details appear on the homepage and in the footer.", `<a class="btn btn-ghost btn-sm" href="index.html#contact" target="_blank">View website ↗</a>`) +
      `<form id="ctForm" class="panel">
        <div class="editor-section"><h3>Contact details</h3>
          <div class="grid-2">${UI.field("Phone", "phone", c.phone)}${UI.field("WhatsApp number (with country code)", "whatsapp", c.whatsapp, "text", 'placeholder="+971501234567"')}</div>
          <div class="grid-2">${UI.field("Email", "email", c.email, "email")}${UI.field("Address", "address", c.address)}</div>
          ${UI.field("Opening hours", "hours", c.hours)}</div>
        <div class="editor-section"><h3>Social media links</h3>
          <div class="grid-3">${UI.field("Instagram", "instagram", c.instagram, "url")}${UI.field("Facebook", "facebook", c.facebook, "url")}${UI.field("YouTube", "youtube", c.youtube, "url")}</div>
          <small class="muted">Leave a box empty to hide that link.</small></div>
        <div class="editor-section"><h3>Training Portal</h3>
          ${UI.field("Training Portal address (every Login button opens it)", "portalUrl", s.portalUrl || window.AERO_PORTAL_URL || "", "url", 'placeholder="https://your-username.github.io/your-portal/"')}</div>
        <div class="save-bar"><button class="btn btn-peach">Save</button></div></form>`;
    $("#ctForm").onsubmit = async (e) => {
      e.preventDefault();
      const d = UI.formData(e.target);
      const { portalUrl, ...contact } = d;
      try {
        await Promise.all([Store.set("site", "contact", contact), Store.set("site", "settings", { portalUrl })]);
        settings = await Store.siteDoc("settings");
        UI.toast("Saved — live on the website");
      } catch (err) { fail(err); }
    };
  };

})();
