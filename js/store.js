/* Aero-One data layer: the same API over a browser-only demo store and Firebase (Auth + Firestore). */
(function () {
  "use strict";
  const pad = (n) => String(n).padStart(2, "0");
  const localISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const addDays = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return localISO(d); };
  const newId = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
  const clone = (o) => JSON.parse(JSON.stringify(o));

  /* ---------------- Default website content (used until the admin edits it) ---------------- */
  const DEFAULTS = {
    home: {
      heroBadge: "Boeing 737 MAX Simulator Training",
      heroTitle1: "Learn.",
      heroTitle2: "Simulate.",
      heroTitle3: "Fly.",
      heroText: "Boeing 737 MAX simulator, ground and interview preparation in Dubai, for cadets through to command.",
      heroImage: "assets/hero-cockpit.jpg",
      cardTopTitle: "Boeing 737 MAX",
      cardTopText: "Simulator · Dubai",
      cardBottomTitle: "Next intake",
      cardBottomText: "Dates set by the admin",
      teachTitle: "Training for every stage, from cadet to captain",
      steps: [
        { title: "Learn", text: "Briefings and study material on systems and procedures." },
        { title: "Simulate", text: "Fly the scenarios in the simulator with an instructor." },
        { title: "Fly", text: "Take it to the line, ready for your check." }
      ],
      aboutTitle: "Learn from experienced airline pilots",
      aboutText: "Aero-One Aviation is a Dubai training centre for Boeing 737 MAX pilots and future pilots.\n\nWe prepare cadets for airline assessments, First Officers for command, and every pilot for the simulator scenarios that matter on the line.\n\nEvery programme is planned around your interview or check date.",
      aboutImage: "assets/hero.jpg",
      ctaTitle: "Ready for the left seat?",
      ctaText: "Tell us your check date and we will plan your sessions around it.",
      newsTitle: "From the training centre"
    },
    contact: {
      phone: "+971 00 000 0000",
      whatsapp: "+971000000000",
      email: "name@yourdomain.com",
      address: "Dubai, United Arab Emirates",
      hours: "Sunday – Thursday, 09:00 – 18:00",
      instagram: "https://instagram.com/",
      facebook: "https://facebook.com/",
      youtube: "https://youtube.com/"
    },
    settings: {
      portalUrl: ""
    }
  };

  /* ---------------- Demo data ---------------- */
  function demoSeed() {
    const courses = [
      { title: "Command Interview Preparation", summary: "Technical and HR interview practice for your command assessment.", details: "Mock command interviews with detailed feedback.\n\nWe cover Boeing 737 MAX systems, performance and procedures questions, leadership and CRM scenarios, and the competency (HR) questions airlines ask First Officers applying for command.", duration: "", price: "On request" },
      { title: "Command Sim Preparation", summary: "Boeing 737 MAX simulator sessions to prepare for your command check.", details: "Simulator sessions flown to the standard of a command check: non-normals, decision-making, workload management and leadership from the left seat, with a full debrief after every session.", duration: "", price: "On request" },
      { title: "Simulator Scenario Practice", summary: "Practise the scenarios you choose: non-normals, approaches, recency.", details: "Book Boeing 737 MAX simulator time with an instructor to practise exactly what you need: engine failures, non-normal procedures, RNP and non-precision approaches, recency or check preparation.", duration: "", price: "On request" },
      { title: "Ground Class", summary: "Classroom briefings on 737 MAX systems, performance and procedures.", details: "Instructor-led ground classes on Boeing 737 MAX systems, performance, procedures and operational topics such as PBN/RNP and ETOPS, for individuals or small groups.", duration: "", price: "On request" },
      { title: "Cadet Sim Preparation", summary: "Simulator preparation for airline cadet and pilot assessments.", details: "Simulator preparation for airline cadet and pilot selection: basic instrument flying, scan, raw-data flying and the typical assessment profile, with coaching on how assessors look at your performance.", duration: "", price: "On request" },
      { title: "Cadet Interview Preparation", summary: "Interview and assessment-day practice for airline cadet programmes.", details: "Preparation for cadet selection: competency (HR) interview practice, technical basics, group exercises and what to expect on the assessment day.", duration: "", price: "On request" },
      { title: "Hourly Discussion", summary: "One-to-one time with an instructor, booked by the hour.", details: "Book an instructor by the hour to talk through anything: systems questions, a difficult scenario, an upcoming check or interview, or career advice.", duration: "Per hour", price: "On request" }
    ].map((c, i) => ({ id: newId(), ...c, accent: ["#CF9270", "#2F4A68", "#6E9A7A", "#D3BC94"][i % 4], order: i + 1, visible: true }));
    const news = [
      { tag: "News", title: "Welcome to the new Aero-One website", summary: "Students can now see their sessions, study material and certificates online.", body: "Log in with the details from your instructor to see your roster, open your study material and download certificates.", date: addDays(-3), published: true },
      { tag: "Course", title: "Command preparation dates announced", summary: "New command interview and sim preparation intake starts next month.", body: "Contact us to reserve your place. Sessions are planned around your interview or check date.", date: addDays(-10), published: true },
      { tag: "Update", title: "Cadet preparation now open", summary: "Simulator and interview preparation for airline cadet programmes.", body: "Book a Cadet Sim Preparation or Cadet Interview Preparation session through the website.", date: addDays(-20), published: true }
    ].map((n) => ({ id: newId(), ...n }));
    const users = {
      u_admin: { name: "Rahul Shokeen", email: "admin@aero-one.demo", role: "admin", phone: "", active: true },
      u_inst: { name: "Capt. Sam Carter", email: "instructor@aero-one.demo", role: "instructor", phone: "", active: true },
      u_stu1: { name: "Omar Haddad", email: "student@aero-one.demo", role: "student", phone: "", rank: "First Officer", instructorId: "u_inst", qbUntil: addDays(60), active: true },
      u_stu2: { name: "Priya Nair", email: "priya@aero-one.demo", role: "student", phone: "", rank: "First Officer", instructorId: "u_inst", qbUntil: addDays(-5), active: true }
    };
    const sess = (d, start, end, title, sim, students, status, notes) => ({
      id: newId(), date: addDays(d), start, end, title, simulator: sim, instructorId: "u_inst", instructorName: "Capt. Sam Carter",
      studentIds: students, studentNames: students.map((s) => users[s].name), status, notes: notes || ""
    });
    const sessions = [
      sess(-7, "09:00", "13:00", "Simulator Sessions", "B737 MAX FFS", ["u_stu1"], "completed", "Engine failure after V1, single-engine approach."),
      sess(1, "09:00", "13:00", "Command Upgrade", "B737 MAX FFS", ["u_stu1", "u_stu2"], "scheduled", "Session 2: non-normals and CRM leadership."),
      sess(3, "14:00", "18:00", "PBN & RNP", "B737NG FFS", ["u_stu2"], "scheduled", "RNP AR approaches."),
      sess(8, "09:00", "13:00", "Command Upgrade", "B737 MAX FFS", ["u_stu1"], "scheduled", "Mock check.")
    ];
    const materials = [
      { id: newId(), title: "Command upgrade briefing pack", description: "Read before session 2.", type: "link", url: "https://example.com/briefing.pdf", course: "Command Upgrade", assignedTo: ["u_stu1", "u_stu2"], createdBy: "Capt. Sam Carter", createdAt: addDays(-6) },
      { id: newId(), title: "RNP AR quick reference", description: "Key limits and briefing points.", type: "note", body: "• Check RNP value and RF legs on the chart.\n• Confirm the navigation database is current.\n• Brief the missed approach and any RNP requirement.", course: "PBN & RNP", assignedTo: ["all"], createdBy: "Rahul Shokeen", createdAt: addDays(-4) },
      { id: newId(), title: "ETOPS fuel planning video", description: "20-minute explainer.", type: "video", url: "https://youtube.com/", course: "ETOPS", assignedTo: ["all"], createdBy: "Rahul Shokeen", createdAt: addDays(-2) }
    ];
    const bookings = [
      { id: newId(), name: "Ali Rahman", email: "ali@example.com", phone: "+971 50 000 0000", course: "Simulator Scenario Practice", preferredDate: addDays(12), checkDate: addDays(30), message: "Preparing for my LPC.", status: "new", source: "website", createdAt: addDays(-1) },
      { id: newId(), name: "Omar Haddad", email: "omar@example.com", course: "Command Interview Preparation", preferredDate: addDays(5), message: "Command check in February.", status: "new", source: "contact form", createdAt: addDays(0) }
    ];
    const certificates = [
      { id: newId(), number: "AO-" + new Date().getFullYear() + "-0001", studentId: "u_stu1", studentName: "Omar Haddad", course: "Simulator Sessions", date: addDays(-7), instructorName: "Capt. Sam Carter", remarks: "Completed to a satisfactory standard." }
    ];
    const toMap = (arr) => Object.fromEntries(arr.map(({ id, ...rest }) => [id, rest]));
    return {
      cols: {
        site: { home: clone(DEFAULTS.home), contact: clone(DEFAULTS.contact), settings: clone(DEFAULTS.settings) },
        users, courses: toMap(courses), news: toMap(news), sessions: toMap(sessions), materials: toMap(materials),
        materialFiles: {}, bookings: toMap(bookings), certificates: toMap(certificates)
      },
      auth: {
        "admin@aero-one.demo": { uid: "u_admin", password: "admin123" },
        "instructor@aero-one.demo": { uid: "u_inst", password: "instructor123" },
        "student@aero-one.demo": { uid: "u_stu1", password: "student123" },
        "priya@aero-one.demo": { uid: "u_stu2", password: "student123" }
      },
      session: null
    };
  }

  function matches(doc, where) {
    return (where || []).every(([f, op, v]) => {
      const x = doc[f];
      if (op === "==") return x === v;
      if (op === "!=") return x !== v;
      if (op === "array-contains") return Array.isArray(x) && x.includes(v);
      if (op === "array-contains-any") return Array.isArray(x) && v.some((y) => x.includes(y));
      if (op === "in") return v.includes(x);
      return true;
    });
  }

  function demoBackend() {
    const KEY = "aeroone-demo-v3";
    let state;
    let persistent = true;
    try { state = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { persistent = false; }
    if (!state || !state.cols) state = demoSeed();
    const save = () => { if (!persistent) return; try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { persistent = false; } };
    save();
    const listeners = [];
    const cur = () => (state.session ? { uid: state.session, email: Object.keys(state.auth).find((e) => state.auth[e].uid === state.session) } : null);
    const notify = () => listeners.forEach((cb) => cb(cur()));
    const col = (c) => (state.cols[c] = state.cols[c] || {});
    const delay = (v) => new Promise((r) => setTimeout(() => r(v), 60));
    return {
      mode: "demo",
      persistent: () => persistent,
      reset() { state = demoSeed(); save(); notify(); },
      async get(c, id) { const d = col(c)[id]; return delay(d ? { id, ...clone(d) } : null); },
      async list(c, opts = {}) {
        const out = Object.entries(col(c)).map(([id, d]) => ({ id, ...clone(d) })).filter((d) => matches(d, opts.where));
        return delay(out);
      },
      async add(c, data) { const id = newId(); col(c)[id] = clone(data); save(); return delay(id); },
      async set(c, id, data, merge = true) { col(c)[id] = merge ? { ...(col(c)[id] || {}), ...clone(data) } : clone(data); save(); return delay(id); },
      async update(c, id, patch) { if (!col(c)[id]) throw new Error("Not found"); col(c)[id] = { ...col(c)[id], ...clone(patch) }; save(); return delay(id); },
      async remove(c, id) { delete col(c)[id]; save(); return delay(true); },
      auth: {
        onChange(cb) { listeners.push(cb); setTimeout(() => cb(cur()), 0); },
        current: cur,
        async signIn(email, password) {
          const a = state.auth[(email || "").trim().toLowerCase()];
          if (!a || a.password !== password) throw new Error("Wrong email or password.");
          state.session = a.uid; save(); notify(); return cur();
        },
        async signOut() { state.session = null; save(); notify(); },
        async reset(email) {
          if (!state.auth[(email || "").trim().toLowerCase()]) throw new Error("No account with that email.");
          return "In demo mode no email is sent. Ask the admin to set a new password.";
        },
        async changePassword(pw) { const e = cur().email; state.auth[e].password = pw; save(); },
        async adminSetPassword(email, pw) { const a = state.auth[email.toLowerCase()]; if (!a) throw new Error("No such account"); a.password = pw; save(); },
        async createUser(email, password) {
          email = email.trim().toLowerCase();
          if (state.auth[email]) throw new Error("An account with this email already exists.");
          if (!password || password.length < 6) throw new Error("Password must be at least 6 characters.");
          const uid = "u_" + newId(); state.auth[email] = { uid, password }; save(); return uid;
        }
      }
    };
  }

  /* ---------------- Firebase backend ---------------- */
  async function firebaseBackend(cfg) {
    const V = "10.12.2";
    const B = `https://www.gstatic.com/firebasejs/${V}/`;
    const [A, AU, FS] = await Promise.all([import(B + "firebase-app.js"), import(B + "firebase-auth.js"), import(B + "firebase-firestore.js")]);
    const app = A.initializeApp(cfg);
    const auth = AU.getAuth(app);
    const db = FS.getFirestore(app);
    const strip = (o) => JSON.parse(JSON.stringify(o, (k, v) => (v === undefined ? null : v)));
    const map = (u) => (u ? { uid: u.uid, email: u.email } : null);
    return {
      mode: "firebase",
      persistent: () => true,
      async get(c, id) { const s = await FS.getDoc(FS.doc(db, c, id)); return s.exists() ? { id: s.id, ...s.data() } : null; },
      async list(c, opts = {}) {
        let q = FS.collection(db, c);
        if (opts.where && opts.where.length) q = FS.query(q, ...opts.where.map((w) => FS.where(w[0], w[1], w[2])));
        const s = await FS.getDocs(q);
        return s.docs.map((d) => ({ id: d.id, ...d.data() }));
      },
      async add(c, data) { const r = await FS.addDoc(FS.collection(db, c), strip(data)); return r.id; },
      async set(c, id, data, merge = true) { await FS.setDoc(FS.doc(db, c, id), strip(data), { merge }); return id; },
      async update(c, id, patch) { await FS.updateDoc(FS.doc(db, c, id), strip(patch)); return id; },
      async remove(c, id) { await FS.deleteDoc(FS.doc(db, c, id)); return true; },
      auth: {
        onChange(cb) { AU.onAuthStateChanged(auth, (u) => cb(map(u))); },
        current: () => map(auth.currentUser),
        async signIn(email, password) {
          try { return map((await AU.signInWithEmailAndPassword(auth, email.trim(), password)).user); }
          catch (e) { throw new Error("Wrong email or password."); }
        },
        async signOut() { await AU.signOut(auth); },
        async reset(email) { await AU.sendPasswordResetEmail(auth, email.trim()); return "Password reset email sent. Check your inbox."; },
        async changePassword(pw) { await AU.updatePassword(auth.currentUser, pw); },
        async adminSetPassword(email) { await AU.sendPasswordResetEmail(auth, email); return "reset-email"; },
        async createUser(email, password) {
          // A second Firebase app creates the account so the admin stays signed in.
          const tmp = A.initializeApp(cfg, "creator-" + Date.now());
          const tAuth = AU.getAuth(tmp);
          try {
            const cred = await AU.createUserWithEmailAndPassword(tAuth, email.trim(), password);
            await AU.signOut(tAuth);
            return cred.user.uid;
          } catch (e) {
            if (e.code === "auth/email-already-in-use") throw new Error("An account with this email already exists.");
            if (e.code === "auth/weak-password") throw new Error("Password must be at least 6 characters.");
            throw new Error(e.message);
          } finally { A.deleteApp(tmp); }
        }
      }
    };
  }

  /* ---------------- Public API ---------------- */
  let backend = null;
  const Store = {
    DEFAULTS, localISO, addDays, newId,
    starter() { const c = demoSeed().cols; return { courses: Object.values(c.courses), news: Object.values(c.news) }; },
    async init() {
      if (backend) return backend;
      let cfg = window.AERO_FIREBASE_CONFIG;
      Store.ADMIN_EMAILS = [];
      if (!(cfg && cfg.apiKey) && location.protocol !== "file:") {
        // Same settings file as the Training Portal: firebase-config.js exporting FIREBASE_CONFIG and ADMIN_EMAILS.
        try {
          const c = await import(new URL("firebase-config.js", document.baseURI).href);
          cfg = c.FIREBASE_CONFIG || {};
          Store.ADMIN_EMAILS = (c.ADMIN_EMAILS || []).map((e) => String(e).toLowerCase().trim());
        } catch (e) { cfg = null; }
      }
      backend = cfg && cfg.apiKey ? await firebaseBackend(cfg) : demoBackend();
      Object.assign(Store, backend);
      return backend;
    },
    async siteDoc(name) {
      let d = null;
      try { d = await backend.get("site", name); } catch (e) { d = null; }
      return { ...clone(DEFAULTS[name]), ...(d || {}) };
    }
  };
  window.Store = Store;
})();
