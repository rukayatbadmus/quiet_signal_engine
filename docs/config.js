// Settings you change. Everything else in tracker.js reads from here.
// NOTE: this file ships with the website, so anyone can read it.
// That is why the webhook here is a dedicated "site events" webhook,
// never your HubSpot token, Telegram token or Gemini key.
window.QSE_CONFIG = {
  webhookUrl: "PASTE_YOUR_MAKE_WEBHOOK_URL_HERE",
  siteKey: "change-me-to-a-random-word",     // Make will ignore events without this word
  whatsappNumber: "PASTE_NUMBER_WITH_COUNTRY_CODE", // e.g. 2348012345678
  bookingUrl: "#"                              // your booking link, when you have one
};
