/*
  Aero-One Aviation website — settings
  ------------------------------------
  TRAINING PORTAL: the address of your existing Aero-One Training Portal (Question Bank app).
  Every "Login" button on the website opens it. The admin can also change it later in
  editor.html → Contact & settings.

  FIREBASE: put the SAME firebase-config.js file that your Training Portal uses next to index.html.
  The website then reads its content from the same Firebase project, and the website editor
  accepts the same admin logins. Without that file the site runs in demo mode.
*/
window.AERO_PORTAL_URL = "";   // e.g. "https://your-username.github.io/your-portal-repo/"
