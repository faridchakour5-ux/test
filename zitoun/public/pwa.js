// Version web installable (PWA). Fichier séparé (et non script dans la page): la politique de sécurité interdit tout script en ligne.
// Le navigateur propose l'installation une seule fois, parfois avant le chargement de l'application: on garde l'évènement
// pour le bouton « Installer l'application ».
window.addEventListener('beforeinstallprompt', function (e) {
  e.preventDefault();
  window.__zitounInstall = e;
  window.dispatchEvent(new Event('zitoun-install-ready'));
});
window.addEventListener('appinstalled', function () {
  window.__zitounInstall = null;
  window.dispatchEvent(new Event('zitoun-install-ready'));
});
// Mode hors ligne (service worker): seulement en HTTPS ou sur l'ordinateur local.
if ('serviceWorker' in navigator) {
  window.addEventListener('load', function () {
    navigator.serviceWorker.register('sw.js').catch(function () {});
  });
}
