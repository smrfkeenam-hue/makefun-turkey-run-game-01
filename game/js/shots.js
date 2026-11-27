/* Turkey Run — screenshot staging (?shot=title|play|chase|caught|escaped).
   Stages a real game state with the game's own objects and holds it still,
   so the screenshots are true renders of the game. Normal play never sets
   ?shot, so this changes nothing for players. */
(function () {
  'use strict';

  var params = new URLSearchParams(window.location.search);
  var shot = params.get('shot');
  if (!shot) return;

  var G = window.TurkeyGame;
  if (!G) return;

  function stagePlay() {
    G.start();
    G.world.distance = 120;
    G.setScore(340);
    G.setLives(3);
    G.setAlert(25);
    G.setBest(640);
    // A fence to jump and a row of corn, placed by hand.
    G.world.obstacles.push({ x: 520, w: 34, h: 62, type: 'fence', passed: false });
    for (var i = 0; i < 4; i++) {
      G.world.corns.push({ x: 380 + i * 34, y: 420, golden: false, taken: false });
    }
    // Tom mid-jump over the fence.
    G.turkey.y = 380;
    G.turkey.vy = -160;
    G.turkey.onGround = false;
  }

  function stageChase() {
    G.start();
    G.world.distance = 520;
    G.setScore(1280);
    G.setLives(2);
    G.setAlert(85);
    G.setBest(640);
    // The farmer right on Tom's tail, shouting.
    G.farmer.x = 55;
    G.farmer.state = 'chase';
    G.farmer.grumble = performance.now() + 60000;
    // A haystack to dive into and a crate ahead.
    G.world.haystacks.push({ x: 640, w: 74, h: 62, checked: false });
    G.world.obstacles.push({ x: 780, w: 46, h: 52, type: 'crate', passed: false });
    G.world.corns.push({ x: 560, y: 400, golden: true, taken: false });
  }

  function stageCaught() {
    G.start();
    G.world.distance = 640;
    G.setScore(2140);
    G.setLives(0);
    G.setBest(640);
    G.setEndReason('The farmer grabbed Tom by the tail feathers!');
    G.setState('caught');
  }

  function stageEscaped() {
    G.start();
    G.world.distance = 1000;
    G.setScore(3860);
    G.setLives(2);
    G.setBest(1000);
    G.setState('escaped');
  }

  // Stage after the first frame has run, then hold the scene still.
  requestAnimationFrame(function () {
    if (shot === 'play') stagePlay();
    else if (shot === 'chase') stageChase();
    else if (shot === 'caught') stageCaught();
    else if (shot === 'escaped') stageEscaped();
    // 'title' needs no staging: the title screen is the default state.
    window.__shotHold = true;
  });
})();
