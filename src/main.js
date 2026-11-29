/* ==========================================================================
   Start hry
   ========================================================================== */
'use strict';

(function boot() {
  load();
  // cloud (CrazyGames účet) – použije se jen když má víc postupu; lokální postup se nikdy nemaže
  document.documentElement.lang = lang();

  // den hraní
  const d = dayNum();
  if (S.lastDay !== d) { S.lastDay = d; S.stats.loginDays = (S.stats.loginDays || 0) + 1; }
  BP.check(); Quests.refresh();
  save(true);

  Game.init();
  const unlock = () => Audio2.unlock();
  window.addEventListener('pointerdown', unlock, { once: false, passive: true });
  window.addEventListener('keydown', unlock, { once: true });

  // klávesy na PC
  window.addEventListener('keydown', e => {
    if (!Game.B || Game.B.over) return;
    if (e.code === 'Space' || e.code === 'KeyE') { e.preventDefault(); Game.buy('ranged'); }
    if (e.code === 'KeyQ') Game.buy('melee');
    const n = +e.key; if (n >= 1 && n <= 4) Game.useAbility(n - 1);
    if (e.code === 'Escape' || e.code === 'KeyP') document.getElementById('bpause') && document.getElementById('bpause').click();
  });

  // pauza při skrytí okna
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { Offline.touch(); save(true); if (Game.B && !Game.B.over && !Game.B.paused) document.getElementById('bpause').click(); }
  });
  window.addEventListener('pagehide', () => { Offline.touch(); save(true); });

  Portal.init().then(() => {
    try {
      const c = Portal.cloudLoad();
      if (c && c.stats && (c.stats.levelsWon || 0) > (S.stats.levelsWon || 0)) { S = deepFill(c, defaultSave()); save(true); }
    } catch (e) {}
    Portal.loadingStop();
  });

  document.getElementById('loading').remove();

  // první spuštění → rovnou do bitvy (žádný úvod)
  if (S.stats.levelsWon === 0 && S.unlocked === 1) {
    UI.startBattle({ level: 1 });
  } else {
    UI.show('home');
    UI.welcomeChain();
  }
  setInterval(() => { if (UI.screen === 'home' && document.getElementById('screen') && !document.getElementById('screen').classList.contains('hide')) UI.badges(); }, 5000);
})();
