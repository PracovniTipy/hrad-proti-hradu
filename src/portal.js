/* ==========================================================================
   Napojení na portály: CrazyGames SDK, Poki SDK, GameDistribution,
   Google Play Billing (Capacitor). Každé zvlášť zapínatelné přes
   window.CM_CONFIG = { portal: 'crazygames'|'poki'|'gd'|'android'|'web', gdId: '...' }
   ========================================================================== */
'use strict';

const Portal = (() => {
  const cfg = Object.assign({ portal: 'auto', gdId: '' }, window.CM_CONFIG || {});
  const q = new URLSearchParams(location.search);
  let name = cfg.portal;
  if (name === 'auto') {
    const ref = (document.referrer || '') + ' ' + location.hostname;
    if (window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()) name = 'android';
    else if (/crazygames/.test(ref)) name = 'crazygames';
    else if (/poki/.test(ref)) name = 'poki';
    else if (/gamedistribution|gdsdk/.test(ref)) name = 'gd';
    else name = 'web';
  }
  const dev = q.has('dev') || /localhost|127\.0\.0\.1/.test(location.hostname);
  let sdkReady = false, adBusy = false, lastInter = 0;

  function loadScript(src) {
    return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
  }

  async function init() {
    try {
      if (name === 'crazygames') {
        await loadScript('https://sdk.crazygames.com/crazygames-sdk-v3.js');
        await window.CrazyGames.SDK.init(); sdkReady = true;
      } else if (name === 'poki') {
        await loadScript('https://game-cdn.poki.com/scripts/v2/poki-sdk.js');
        await window.PokiSDK.init(); sdkReady = true;
      } else if (name === 'gd' && cfg.gdId) {
        window.GD_OPTIONS = { gameId: cfg.gdId, onEvent: ev => { if (ev.name === 'SDK_READY') sdkReady = true; if (ev.name === 'SDK_GAME_PAUSE') Audio2.duck(true); if (ev.name === 'SDK_GAME_START') Audio2.duck(false); } };
        await loadScript('https://html5.api.gamedistribution.com/main.min.js');
      }
    } catch (e) { sdkReady = false; }
  }

  function loadingStop() {
    try { if (name === 'crazygames' && sdkReady) CrazyGames.SDK.game.loadingStop(); if (name === 'poki' && sdkReady) PokiSDK.gameLoadingFinished(); } catch (e) {}
  }
  function gameplayStart() {
    try { if (name === 'crazygames' && sdkReady) CrazyGames.SDK.game.gameplayStart(); if (name === 'poki' && sdkReady) PokiSDK.gameplayStart(); } catch (e) {}
  }
  function gameplayStop() {
    try { if (name === 'crazygames' && sdkReady) CrazyGames.SDK.game.gameplayStop(); if (name === 'poki' && sdkReady) PokiSDK.gameplayStop(); } catch (e) {}
  }
  function happy() { try { if (name === 'crazygames' && sdkReady) CrazyGames.SDK.game.happytime(); } catch (e) {} }

  /* reklama za odměnu → Promise<boolean> */
  function rewarded() {
    if (adBusy) return Promise.resolve(false);
    adBusy = true; Audio2.duck(true);
    const done = ok => { adBusy = false; Audio2.duck(false); return ok; };
    return new Promise(resolve => {
      try {
        if (name === 'crazygames' && sdkReady) {
          CrazyGames.SDK.ad.requestAd('rewarded', { adFinished: () => resolve(done(true)), adError: () => resolve(done(false)), adStarted: () => {} });
          return;
        }
        if (name === 'poki' && sdkReady) { PokiSDK.rewardedBreak().then(ok => resolve(done(!!ok))); return; }
        if (name === 'gd' && sdkReady && window.gdsdk) {
          gdsdk.showAd('rewarded').then(() => resolve(done(true))).catch(() => resolve(done(false))); return;
        }
      } catch (e) { /* spadne do testovací reklamy */ }
      // bez SDK: testovací reklama (jen vývoj / samostatný web)
      UI.fakeAd(L('Testovací reklama', 'Test ad'), 1500).then(() => resolve(done(true)));
    });
  }

  /* krátká reklama mezi úrovněmi (nikdy uprostřed boje) */
  function interstitial() {
    if (S.noAds) return Promise.resolve();
    if (Date.now() - lastInter < 120000) return Promise.resolve();
    lastInter = Date.now();
    Audio2.duck(true);
    return new Promise(resolve => {
      const end = () => { Audio2.duck(false); resolve(); };
      try {
        if (name === 'crazygames' && sdkReady) { CrazyGames.SDK.ad.requestAd('midgame', { adFinished: end, adError: end, adStarted: () => {} }); return; }
        if (name === 'poki' && sdkReady) { PokiSDK.commercialBreak().then(end); return; }
        if (name === 'gd' && sdkReady && window.gdsdk) { gdsdk.showAd().then(end).catch(end); return; }
      } catch (e) {}
      end();
    });
  }

  /* nákupy: Google Play Billing (Capacitor plugin), jinde vývojový režim */
  function iapAvailable() { return name === 'android' || dev; }
  async function purchase(productId) {
    try {
      if (name === 'android' && window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.NativePurchases) {
        const r = await Capacitor.Plugins.NativePurchases.purchaseProduct({ productIdentifier: productId, productType: productId === 'no_ads' ? 'inapp' : 'inapp' });
        return !!(r && (r.transactionId || r.purchaseToken));
      }
    } catch (e) { return false; }
    if (dev) { await UI.fakeAd(L('Testovací nákup', 'Test purchase'), 900); return true; }
    return false;
  }

  /* cloud: CrazyGames data modul (ukládá k účtu hráče); jinde jen lokálně */
  function cloudSave(s) {
    try { if (name === 'crazygames' && sdkReady && CrazyGames.SDK.data) CrazyGames.SDK.data.setItem('cmds_save_v1', JSON.stringify(s)); } catch (e) {}
  }
  function cloudLoad() {
    try { if (name === 'crazygames' && sdkReady && CrazyGames.SDK.data) { const r = CrazyGames.SDK.data.getItem('cmds_save_v1'); return r ? JSON.parse(r) : null; } } catch (e) {}
    return null;
  }

  return { get name() { return name; }, dev, init, loadingStop, gameplayStart, gameplayStop, happy, rewarded, interstitial, iapAvailable, purchase, cloudSave, cloudLoad };
})();
