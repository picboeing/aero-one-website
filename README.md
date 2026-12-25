# Aero-One Aviation website

The public website (`index.html`) for Aero-One Aviation. It works together with your existing **Aero-One Training Portal**
(the Question Bank app on GitHub + Firebase):

- Every **Login** button on the website opens the Training Portal. Logins, roster, study material, Question Bank access
  and student progress all stay in the portal, exactly as they are now.
- The website's own content (homepage text and photos, courses, news, contact details) is kept in the **same Firebase
  project** as the portal and is edited in `editor.html`, which accepts the **same admin accounts** as the portal.
- "Book a session" and contact-form messages land in `editor.html → Booking requests`.

Nothing in the portal's existing data is touched: the website only uses four new collections — `site`, `courses`,
`news` and `bookings`.

## Files

| File | What it does |
|---|---|
| `index.html` | Public homepage (Option B), day/night switch, booking + contact forms |
| `editor.html` | Website editor — admin only, same login as the Training Portal |
| `js/config.js` | Training Portal address (can also be set inside the editor) |
| `firebase-config.js` | **Copy this from your Training Portal repo** (not included) |
| `firestore.rules` | Lines to add to your portal project's Firestore rules |

## Try it now

Without `firebase-config.js` the site runs in demo mode (sample content, saved only in your browser).
Open `editor.html` → **Sign in as admin**.

## Go live (about 10 minutes)

1. **Firestore rules** — Firebase console → your Training Portal project → Firestore Database → Rules.
   Paste the lines from `firestore.rules` *inside* `match /databases/{database}/documents { … }`, next to the
   portal's own rules (do not delete those). Publish.
2. **Settings file** — copy `firebase-config.js` from your Training Portal's GitHub repo into this folder, next to
   `index.html`. Same file, no changes: it gives the website the same Firebase project and the same `ADMIN_EMAILS`.
3. **Portal address** — in `js/config.js` set `window.AERO_PORTAL_URL` to your Training Portal's web address
   (or set it later in `editor.html → Contact & settings`).
4. **GitHub Pages** — create a new repository (e.g. `aero-one-website`), upload everything in this folder plus
   `firebase-config.js`, then Settings → Pages → Deploy from branch `main` / `(root)`.
   If the website is on the same `username.github.io` as the portal, Firebase sign-in already works. On a different
   domain, add it in Firebase → Authentication → Settings → Authorized domains.
5. Open `…/editor.html`, sign in with your portal admin account, then **Courses → Add starter content** and fill in
   **Homepage** and **Contact & settings** with your real details.

## Who can do what

| | Admin (portal admin account) | Instructors & students |
|---|---|---|
| Use the Training Portal (roster, materials, Question Bank…) | ✓ | ✓ — via the website's Login button |
| Edit homepage, courses, news, contact details | ✓ in `editor.html` | |
| See website booking requests | ✓ in `editor.html` | |

## Good to know
- Photos uploaded in the editor are resized in the browser and stored in Firestore (no paid storage needed).
- Website booking requests are not added to the portal roster automatically — confirm them in the editor, then add the session in the portal.
