/* BrosWars: CrazyGames SDK API -> AdMob (Android). Pro hry, které reklamy volají přes CrazyGames.SDK. */
(function () {
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  if (!(window.BWAdMob && window.BWAdMob.available())) return;
  var noop = function () {};
  window.CrazyGames = { SDK: {
    init: function () { return Promise.resolve(); },
    game: { loadingStart: noop, loadingStop: noop, gameplayStart: noop, gameplayStop: noop, happytime: noop },
    ad: { requestAd: function (type, cb) {
      if (type !== 'rewarded') { if (cb.adFinished) cb.adFinished(); return; }   // žádné vynucené reklamy
      if (cb.adStarted) cb.adStarted();
      window.BWAdMob.rewarded().then(function (ok) { ok ? cb.adFinished() : cb.adError(); });
    } },
    data: { getItem: function (k) { return ls(k); }, setItem: function (k, v) { ls(k, v); } }
  } };
})();
