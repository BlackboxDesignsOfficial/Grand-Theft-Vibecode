/* Glaia - main.js
 * Boot: load save, wire UI + town, run the frame loop.
 */
(function (G) {
  'use strict';

  function boot() {
    var splashDone = false;
    var begin = null;

    function go() {
      if (!splashDone || !begin) return;
      begin();
    }

    function armSplash() {
      var splash = document.getElementById('splash');
      if (!splash) {
        splashDone = true;
        go();
        return;
      }
      function finish() {
        if (splashDone) return;
        splashDone = true;
        splash.hidden = true;
        splash.removeEventListener('pointerdown', finish);
        document.removeEventListener('keydown', onKey);
        clearTimeout(timer);
        go();
      }
      function onKey(e) {
        if (e.key === 'Tab') return;
        e.preventDefault();
        finish();
      }
      var timer = setTimeout(finish, 3200);
      splash.addEventListener('pointerdown', finish);
      document.addEventListener('keydown', onKey);
    }

    function start() {
      G.State.load();
      G.UI.init();
      G.Town.init(document.getElementById('town'), {
        onEnter: function (shop, who) { G.UI.openShop(shop, who); },
        onEncounter: function (key, who) { G.UI.openEncounter(key, who); },
        onTalk: function (npc, who) { G.UI.talkNpc(npc, who); }
      });

      var last = performance.now();
      function frame(now) {
        var raw = (now - last) / 1000;
        if (!(raw > 0)) raw = 0;
        last = now;
        var dt = raw > 0.05 ? 0.05 : raw;
        if (G.State.tickTime) G.State.tickTime(raw);
        if (G.UI.paintClock) G.UI.paintClock();
        G.Town.update(dt);
        if (G.Audio && G.Audio.tick) G.Audio.tick(dt);
        G.Town.render();
        requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);

      G.Town.setActive(false);
      if (G.UI.showTitle) G.UI.showTitle();
    }
    armSplash();
    if (G.State.pullEditedSave) {
      G.State.pullEditedSave(function () {
        begin = start;
        go();
      });
    } else {
      begin = start;
      go();
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})(window.Glaia = window.Glaia || {});
