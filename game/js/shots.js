/* Turkey Run v2 — screenshot staging (?shot=title|play|chase|caught).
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

  function stageTitle() {
    // A returning player: best run, a medal, and the Pilgrim skin on.
    G.setBest(640);
    G.setSkin('pilgrim');
  }

  function stagePlay() {
    G.start();
    G.world.distance = 380;
    G.setScore(1240);
    G.setLives(3);
    G.setAlert(30);
    G.setBest(640);
    G.setCombo(12); // COMBO x3 showing in the HUD
    // Biscuit running in and a hay bale rolling at Tom.
    G.dog.spawn();
    G.dog.x = 700;
    G.hazards.spawnBale();
    G.hazards.bales[0].x = 830;
    G.hazards.bales[0].angle = 1.2;
    // A haystack to dive into, a fence to jump, and golden corn.
    G.world.haystacks.push({ x: 640, w: 74, h: 62, checked: false });
    G.world.obstacles.push({ x: 380, w: 34, h: 62, type: 'fence', passed: false, nearChecked: false });
    for (var i = 0; i < 4; i++) {
      G.world.corns.push({ x: 470 + i * 34, y: 420, golden: false, taken: false });
    }
    G.world.corns.push({ x: 640, y: 330, golden: true, taken: false });
    // Tom mid-jump over the fence, dash ready.
    G.turkey.y = 380;
    G.turkey.vy = -160;
    G.turkey.onGround = false;
  }

  function stageChase() {
    G.start();
    G.world.distance = 640;
    G.setScore(2410);
    G.setLives(2);
    G.setAlert(90);
    G.setBest(640);
    G.setCombo(7); // COMBO x2
    // The farmer right on Tom's tail, shouting.
    G.farmer.x = 55;
    G.farmer.state = 'chase';
    G.farmer.grumble = performance.now() + 60000;
    // Biscuit lunging in from the right.
    G.dog.spawn();
    G.dog.x = 330;
    G.dog.y = 380;
    G.dog.vy = -120;
    G.dog.onGround = false;
    G.dog.state = 'lunge';
    G.dog.stateT = 0;
    // Kitchen dangers ahead: the oven, the carving knife, a falling pot.
    G.world.obstacles.push({ x: 700, w: 64, h: 78, type: 'oven', passed: false, nearChecked: false });
    G.world.obstacles.push({ x: 830, w: 26, h: 76, type: 'knife', passed: false, nearChecked: false });
    G.hazards.spawnPot();
    G.hazards.pots[0].x = 600;
    G.hazards.pots[0].state = 'warn';
    G.hazards.pots[0].timer = 60;
    // A haystack to dive into and golden corn to risk it for.
    G.world.haystacks.push({ x: 480, w: 74, h: 62, checked: false });
    G.world.corns.push({ x: 560, y: 400, golden: true, taken: false });
  }

  function stageCaught() {
    G.start();
    G.world.distance = 640;
    G.setScore(2140);
    G.setLives(0);
    G.setBest(640);
    G.setEndReason('The farmer grabbed Tom by the tail feathers!');
    G.setLastRun({ newBest: true, medal: 'BRONZE', newSkin: 'pilgrim' });
    G.setState('caught');
  }

  // Stage after the first frame has run, then hold the scene still.
  requestAnimationFrame(function () {
    if (shot === 'title') stageTitle();
    else if (shot === 'play') stagePlay();
    else if (shot === 'chase') stageChase();
    else if (shot === 'caught') stageCaught();
    // 'title' needs no game start: the title screen is the default state.
    window.__shotHold = true;
  });
})();
