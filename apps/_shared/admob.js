/* BrosWars: reklamy za odměnu přes Google AdMob v Android aplikacích (Capacitor).
   ID se načtou z admob.json (zapisuje ho GitHub Actions podle app.json).
   window.BWAdMob.rewarded() → Promise<boolean> (true = hráč reklamu dokoukal). */
(function () {
  var cfg = null, init = null, loaded = false, loading = null;
  function A() { try { var C = window.Capacitor; if (!(C && C.isNativePlatform && C.isNativePlatform())) return null; return (C.Plugins && C.Plugins.AdMob) || null; } catch (e) { return null; } }
  function getCfg() { if (cfg) return Promise.resolve(cfg); return fetch('admob.json').then(function (r) { return r.json(); }).then(function (c) { cfg = c; return c; }); }
  function doInit() {
    if (init) return init;
    init = getCfg().then(function () {
      var a = A(); if (!a) throw new Error('noadmob');
      return a.initialize({ initializeForTesting: false, maxAdContentRating: 'General' }).then(function () {
        return a.requestConsentInfo().then(function (i) {
          if (i && i.status === 'REQUIRED' && i.isConsentFormAvailable) return a.showConsentForm();
          return i;
        }).catch(function () { return null; });
      });
    });
    init.catch(function () { init = null; });
    return init;
  }
  function load() {
    if (loaded) return Promise.resolve();
    if (loading) return loading;
    loading = A().prepareRewardVideoAd({ adId: cfg.rewarded, immersiveMode: true }).then(function () { loaded = true; }).finally(function () { loading = null; });
    return loading;
  }
  function timeout(p, ms) { return Promise.race([p, new Promise(function (_, j) { setTimeout(function () { j(new Error('timeout')); }, ms); })]); }
  function rewarded(o) {
    o = o || {};
    if (!A()) return Promise.resolve(false);
    return timeout(doInit(), o.wait ? Math.max(o.wait, 20000) : 30000).then(function () { return timeout(load(), o.wait || 15000); }).then(function () {
      var a = A();
      return new Promise(function (resolve) {
        var got = false, over = false, hs = [];
        function fin() { if (over) return; over = true; clearTimeout(wd); hs.forEach(function (h) { try { h && h.remove && h.remove(); } catch (e) {} }); resolve(got); }
        function on(ev, fn) { try { var h = a.addListener(ev, fn); if (h && h.then) h.then(function (x) { if (over) { try { x.remove(); } catch (e) {} } else hs.push(x); }); else hs.push(h); } catch (e) {} }
        function shown() { if (!o.onShow) return; var f = o.onShow; o.onShow = null; try { f(); } catch (e) {} }
        on('onRewardedVideoAdShowed', shown);
        // reklama se do 8 s vůbec neukázala → hra pokračuje
        if (o.onShow) setTimeout(function () { if (o.onShow && !over && !document.hidden) fin(); }, 8000);
        on('onRewardedVideoAdReward', function () { got = true; shown(); });
        on('onRewardedVideoAdDismissed', function () { setTimeout(fin, 700); });
        on('onRewardedVideoAdFailedToShow', function () { fin(); });
        var wd = setTimeout(fin, 180000);
        loaded = false;
        Promise.resolve(a.showRewardVideoAd()).then(function (r) { if (r) got = true; }).catch(function () { setTimeout(fin, 700); });
      }).then(function (ok) { setTimeout(function () { load().catch(function () {}); }, 1500); return ok; });
    }).catch(function () { return false; });
  }
  window.BWAdMob = { available: function () { return !!A(); }, rewarded: rewarded, init: function () { return doInit().catch(function () {}); } };
  if (A()) setTimeout(function () { doInit().then(load).catch(function () {}); }, 3000);
})();
