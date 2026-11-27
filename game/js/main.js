/* Turkey Run — main: boot, game loop, state machine, input, HUD, scoring. */
(function () {
  'use strict';

  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d');
  var W = 960, H = 540;
  var GROUND_Y = 460;
  var ESCAPE_DISTANCE = 1000; // metres to the woods

  var STATE_TITLE = 'title';
  var STATE_PLAY = 'play';
  var STATE_CAUGHT = 'caught';
  var STATE_ESCAPED = 'escaped';

  var turkey = new Turkey();
  var farmer = new Farmer();
  var world = new World();

  var state = STATE_TITLE;
  var paused = false;
  var score = 0;
  var lives = 3;
  var alertLevel = 0;      // 0..100, how hot the farmer is
  var best = 0;            // best distance, kept across runs
  var lastTime = 0;
  var runSpeed = 230;
  var keys = {};
  var stageFlash = 0;      // timer for the "stage changed" banner
  var lastStage = 0;
  var endReason = '';

  try { best = parseInt(localStorage.getItem('turkeyRunBest') || '0', 10) || 0; } catch (e) { best = 0; }
  function saveBest() {
    try { localStorage.setItem('turkeyRunBest', String(Math.floor(best))); } catch (e) { /* storage may be blocked; the game plays on */ }
  }

  function resetRun() {
    turkey.reset();
    farmer.reset();
    world.reset();
    score = 0;
    lives = 3;
    alertLevel = 0;
    state = STATE_PLAY;
    paused = false;
    lastStage = 0;
    stageFlash = 0;
    endReason = '';
    runSpeed = world.stage().speed;
  }

  function startGame() {
    TurkeySound.unlock();
    TurkeySound.click();
    resetRun();
  }

  function endCaught(reason) {
    state = STATE_CAUGHT;
    endReason = reason || 'The farmer caught Tom!';
    TurkeySound.caught();
    if (world.distance > best) { best = world.distance; saveBest(); }
  }

  function endEscaped() {
    state = STATE_ESCAPED;
    TurkeySound.escaped();
    if (world.distance > best) { best = world.distance; saveBest(); }
  }

  function loseLife(reason) {
    lives -= 1;
    if (lives <= 0) {
      endCaught(reason);
      return;
    }
    // A narrow escape: the farmer is shoved back, Tom gets a breather —
    // but the stumble gives the farmer a good look at him.
    turkey.hurt(performance.now());
    farmer.x = -140;
    farmer.state = 'patrol';
    farmer.searchTarget = null;
    farmer.spotTimer = 0;
    farmer.spotTurkey(performance.now());
    alertLevel = 30;
  }

  function update(dt, now) {
    if (state !== STATE_PLAY || paused) return;
    if (window.__shotHold) return; // screenshot staging holds the scene still
    var stage = world.stage();
    var stageIndex = world.stageIndex();
    if (stageIndex !== lastStage) {
      lastStage = stageIndex;
      stageFlash = now + 2200;
    }

    // Arrow keys: right runs a little faster, left eases off.
    var speed = stage.speed;
    if (keys['ArrowRight']) speed += 45;
    if (keys['ArrowLeft']) speed -= 55;
    runSpeed = Math.max(150, speed);

    world.update(dt, runSpeed);
    turkey.update(dt, runSpeed, now);

    // Farmer AI: spot, chase, search, corner.
    if (!turkey.hidden) farmer.noticeTurkey(dt, turkey, stageIndex, now);
    else farmer.loseTurkey();
    farmer.update(dt, runSpeed, stage.speed, turkey, world.haystacks, now, stageIndex);

    // Alert meter follows the farmer's mood.
    if (farmer.state === 'chase' || farmer.state === 'corner') alertLevel = Math.min(100, alertLevel + dt * 55);
    else alertLevel = Math.max(0, alertLevel - dt * 30);

    // Corn.
    score += world.collectCorn(turkey);
    score += Math.floor(world.distance) - Math.floor(world.distance - runSpeed * dt / 12);
    if (score < 0) score = 0;

    // Obstacle hit.
    var hit = world.hitObstacle(turkey, now);
    if (hit) {
      world.obstacles.splice(world.obstacles.indexOf(hit), 1);
      loseLife('Tom tripped over a ' + hit.type + '!');
      if (state !== STATE_PLAY) return;
    }

    // Caught by the farmer.
    if (farmer.catches(turkey)) {
      loseLife('The farmer grabbed Tom by the tail feathers!');
      if (state !== STATE_PLAY) return;
    }

    // Escaped!
    if (world.distance >= ESCAPE_DISTANCE) endEscaped();
  }

  // ---- HUD ----

  function drawHeart(x, y, filled) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(0.9, 0.9);
    ctx.fillStyle = filled ? '#e53935' : '#5d4037';
    ctx.beginPath();
    ctx.moveTo(0, 6);
    ctx.bezierCurveTo(-11, -4, -6, -12, 0, -5);
    ctx.bezierCurveTo(6, -12, 11, -4, 0, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawHud(now) {
    ctx.save();
    // Top bar.
    ctx.fillStyle = 'rgba(43, 26, 16, 0.82)';
    ctx.fillRect(0, 0, W, 44);
    ctx.fillStyle = '#ffe9c4';
    ctx.font = 'bold 19px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('SCORE ' + score, 14, 29);
    ctx.fillText('DIST ' + Math.floor(world.distance) + ' m', 190, 29);
    ctx.fillText('BEST ' + Math.floor(best) + ' m', 370, 29);
    // Lives.
    ctx.fillText('LIVES', 540, 29);
    for (var i = 0; i < 3; i++) drawHeart(610 + i * 26, 24, i < lives);
    // Alert meter.
    ctx.fillText('ALERT', 700, 29);
    ctx.fillStyle = '#3e2723';
    ctx.fillRect(770, 14, 120, 16);
    ctx.fillStyle = alertLevel > 66 ? '#e53935' : alertLevel > 33 ? '#fb8c00' : '#7cb342';
    ctx.fillRect(770, 14, 120 * alertLevel / 100, 16);
    ctx.strokeStyle = '#ffe9c4';
    ctx.lineWidth = 1;
    ctx.strokeRect(770, 14, 120, 16);
    // Stage banner.
    if (now < stageFlash) Scenery.drawStageBanner(ctx, world.stage().name);
    // Hide hint.
    var hs = world.nearHaystack(turkey);
    if (hs && !turkey.hidden && state === STATE_PLAY) {
      ctx.font = 'bold 16px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fff59d';
      ctx.fillText('Press ↓ or HIDE to duck into the hay!', 480, 70);
    }
    ctx.restore();
  }

  // ---- screens ----

  function drawTitle(now) {
    drawWorld(now);
    ctx.save();
    ctx.fillStyle = 'rgba(43, 26, 16, 0.72)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffb347';
    ctx.font = 'bold 64px "Trebuchet MS", sans-serif';
    ctx.fillText('TURKEY RUN', 480, 130);
    ctx.fillStyle = '#ffe9c4';
    ctx.font = 'italic 24px "Trebuchet MS", sans-serif';
    ctx.fillText('Escape Thanksgiving dinner!', 480, 172);
    ctx.font = '20px "Trebuchet MS", sans-serif';
    ctx.fillText('The farmer is coming with his pitchfork. Dodge the fences,', 480, 230);
    ctx.fillText('the oven and the carving knife. Hide in the hay when he', 480, 258);
    ctx.fillText('gets close — and run 1000 m to the woods to be FREE.', 480, 286);
    ctx.fillStyle = '#ffca28';
    ctx.font = 'bold 26px "Trebuchet MS", sans-serif';
    ctx.fillText('▶  Press START or hit SPACE to run!  ◀', 480, 350);
    ctx.fillStyle = '#e8c9a0';
    ctx.font = '18px "Trebuchet MS", sans-serif';
    ctx.fillText('↑ / Space jump      ↓ hide in hay      ← → speed up / slow down      P pause', 480, 396);
    if (best > 0) {
      ctx.fillStyle = '#aed581';
      ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
      ctx.fillText('Best escape so far: ' + Math.floor(best) + ' m', 480, 436);
    }
    ctx.restore();
  }

  function drawEnd(now) {
    drawWorld(now);
    ctx.save();
    ctx.fillStyle = state === STATE_ESCAPED ? 'rgba(27, 94, 32, 0.78)' : 'rgba(90, 20, 10, 0.78)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    if (state === STATE_ESCAPED) {
      ctx.fillStyle = '#aed581';
      ctx.font = 'bold 60px "Trebuchet MS", sans-serif';
      ctx.fillText('ESCAPED!', 480, 140);
      ctx.fillStyle = '#ffe9c4';
      ctx.font = '24px "Trebuchet MS", sans-serif';
      ctx.fillText('Tom made it to the woods. Thanksgiving is cancelled', 480, 190);
      ctx.fillText('(for turkeys, anyway). The farmer is still looking.', 480, 222);
    } else {
      ctx.fillStyle = '#ff8a65';
      ctx.font = 'bold 60px "Trebuchet MS", sans-serif';
      ctx.fillText('CAUGHT!', 480, 140);
      ctx.fillStyle = '#ffe9c4';
      ctx.font = '24px "Trebuchet MS", sans-serif';
      ctx.fillText(endReason, 480, 190);
      ctx.fillText('Dinner is served... and Tom is the main course.', 480, 222);
    }
    ctx.fillStyle = '#ffca28';
    ctx.font = 'bold 28px "Trebuchet MS", sans-serif';
    ctx.fillText('Score ' + score + '   ·   Distance ' + Math.floor(world.distance) + ' m   ·   Best ' + Math.floor(best) + ' m', 480, 290);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px "Trebuchet MS", sans-serif';
    ctx.fillText('▶  Press START or SPACE to run again!  ◀', 480, 360);
    ctx.restore();
  }

  function drawWorld(now) {
    var stageIndex = world.stageIndex();
    var scroll = world.distance * 12;
    Scenery.drawSky(ctx, stageIndex, now / 1000);
    Scenery.drawHills(ctx, stageIndex, scroll);
    Scenery.drawBuildings(ctx, stageIndex, scroll);
    Scenery.drawGround(ctx, stageIndex);
    for (var i = 0; i < world.haystacks.length; i++) world.drawHaystack(ctx, world.haystacks[i]);
    for (var j = 0; j < world.corns.length; j++) world.drawCorn(ctx, world.corns[j], now);
    for (var k = 0; k < world.obstacles.length; k++) world.drawObstacle(ctx, world.obstacles[k]);
    turkey.draw(ctx, now);
    if (farmer.x > -70) farmer.draw(ctx, now);
    world.drawLeaves(ctx);
  }

  function drawPaused() {
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 48px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', 480, 270);
    ctx.font = '20px "Trebuchet MS", sans-serif';
    ctx.fillText('Press P to keep running', 480, 310);
    ctx.restore();
  }

  function frame(t) {
    var now = t;
    var dt = Math.min(0.05, (now - lastTime) / 1000 || 0.016);
    lastTime = now;
    if (state === STATE_TITLE) {
      // Title backdrop: a gentle idle scene.
      world.update(dt * 0.25, 60);
      drawTitle(now);
    } else if (state === STATE_PLAY) {
      update(dt, now);
      drawWorld(now);
      drawHud(now);
      if (paused) drawPaused();
    } else {
      drawEnd(now);
    }
    requestAnimationFrame(frame);
  }

  // ---- input ----

  function doJump() {
    if (state === STATE_PLAY && !paused) turkey.tryJump(performance.now());
  }

  function doHide() {
    if (state !== STATE_PLAY || paused) return;
    if (turkey.hidden) { turkey.leaveHide(); return; }
    var hs = world.nearHaystack(turkey);
    if (hs) turkey.tryHide(hs);
  }

  function togglePause() {
    if (state === STATE_PLAY) paused = !paused;
  }

  window.addEventListener('keydown', function (e) {
    if (e.code === 'Space' || e.code === 'ArrowUp') {
      e.preventDefault();
      if (state === STATE_TITLE || state === STATE_CAUGHT || state === STATE_ESCAPED) startGame();
      else doJump();
    } else if (e.code === 'ArrowDown') {
      e.preventDefault();
      doHide();
    } else if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
      keys[e.code] = true;
      e.preventDefault();
    } else if (e.code === 'KeyP') {
      togglePause();
    } else if (e.code === 'Enter') {
      if (state !== STATE_PLAY) startGame();
    }
  });
  window.addEventListener('keyup', function (e) {
    keys[e.code] = false;
  });

  document.getElementById('btnJump').addEventListener('click', function () { TurkeySound.unlock(); doJump(); });
  document.getElementById('btnHide').addEventListener('click', function () { TurkeySound.unlock(); doHide(); });
  document.getElementById('btnStart').addEventListener('click', startGame);
  document.getElementById('btnSound').addEventListener('click', function () {
    var on = TurkeySound.toggle();
    this.textContent = on ? 'SOUND: ON' : 'SOUND: OFF';
  });

  // Handle touch on the canvas: tap = jump.
  canvas.addEventListener('pointerdown', function (e) {
    e.preventDefault();
    TurkeySound.unlock();
    if (state === STATE_PLAY && !paused) doJump();
  });

  // Public handle for the screenshot helper (shots.js) and debugging.
  window.TurkeyGame = {
    state: function () { return state; },
    start: startGame,
    reset: resetRun,
    setState: function (s) { state = s; },
    turkey: turkey,
    farmer: farmer,
    world: world,
    setScore: function (v) { score = v; },
    setLives: function (v) { lives = v; },
    setAlert: function (v) { alertLevel = v; },
    setBest: function (v) { best = v; },
    setEndReason: function (r) { endReason = r; },
    ESCAPE_DISTANCE: ESCAPE_DISTANCE
  };

  requestAnimationFrame(frame);
})();
