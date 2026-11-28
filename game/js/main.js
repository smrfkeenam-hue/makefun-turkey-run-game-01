/* Turkey Run v2 — main: boot, game loop, state machine, input, HUD, scoring,
   the spawn director for the dog, bales and pots, and the screens. */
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
  var dog = new Dog();
  var hazards = new Hazards();
  var particles = new Particles();
  var combo = new ComboChain();
  var progression = new Progression();
  turkey.skin = progression.skin;

  var state = STATE_TITLE;
  var paused = false;
  var score = 0;
  var lives = 3;
  var alertLevel = 0;      // 0..100, how hot the farmer is
  var lastTime = 0;
  var runSpeed = 230;
  var keys = {};
  var stageFlash = 0;      // timer for the "stage changed" banner
  var spottedFlash = 0;    // timer for the "SPOTTED!" banner
  var prevFarmerState = 'patrol';
  var lastStage = 0;
  var endReason = '';
  var lastRunResult = null; // {newBest, medal, newSkin} from the last run
  var lastMultiplier = 1;
  var prevDistance = 0;
  // Spawn director timers (seconds until the next dog / bale / pot).
  var dogTimer = 8;
  var baleTimer = 6;
  var potTimer = 5;

  function refreshSkinButton() {
    var btn = document.getElementById('btnSkin');
    if (!btn) return;
    var name = 'Classic Tom';
    for (var i = 0; i < TURKEY_SKINS.length; i++) {
      if (TURKEY_SKINS[i].id === progression.skin) name = TURKEY_SKINS[i].name;
    }
    btn.textContent = 'SKIN: ' + name;
  }

  function resetRun() {
    turkey.reset();
    turkey.skin = progression.skin;
    farmer.reset();
    world.reset();
    dog.despawn();
    hazards.reset();
    combo.reset();
    particles = new Particles();
    score = 0;
    lives = 3;
    alertLevel = 0;
    state = STATE_PLAY;
    paused = false;
    lastStage = 0;
    stageFlash = 0;
    spottedFlash = 0;
    prevFarmerState = 'patrol';
    endReason = '';
    lastRunResult = null;
    lastMultiplier = 1;
    prevDistance = 0;
    dogTimer = 8;
    baleTimer = 6;
    potTimer = 5;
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
    lastRunResult = progression.recordRun(world.distance, false);
    if (lastRunResult.medal) TurkeySound.medal();
  }

  function endEscaped() {
    state = STATE_ESCAPED;
    score += 500; // freedom bonus
    TurkeySound.escaped();
    lastRunResult = progression.recordRun(world.distance, true);
    TurkeySound.medal();
  }

  function loseLife(reason) {
    lives -= 1;
    combo.breakChain();
    lastMultiplier = 1;
    particles.burstFeathers(turkey.x + 23, turkey.y - 30, 12);
    particles.shake(10);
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

  function spawnDirector(dt, stageIndex) {
    dogTimer -= dt;
    baleTimer -= dt;
    potTimer -= dt;
    // Biscuit the dog: farmyard and barn, and whenever Hank corners Tom.
    if (dogTimer <= 0 && (stageIndex === 0 || stageIndex === 1) && !dog.active) {
      dog.spawn();
      dogTimer = 9 + Math.random() * 5;
    }
    // Rolling hay bales: farmyard, barn and the woods.
    if (baleTimer <= 0 && stageIndex !== 2 && hazards.bales.length < 2) {
      hazards.spawnBale();
      TurkeySound.rumble();
      baleTimer = 7 + Math.random() * 4;
    }
    // Falling pots: the kitchen only.
    if (potTimer <= 0 && stageIndex === 2 && hazards.pots.length < 2) {
      hazards.spawnPot();
      potTimer = 5 + Math.random() * 3;
    }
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
    // A dash is a short burst on top of that.
    var speed = stage.speed;
    if (keys['ArrowRight']) speed += 45;
    if (keys['ArrowLeft']) speed -= 55;
    if (turkey.dashing) speed += 260;
    runSpeed = Math.max(150, speed);

    spawnDirector(dt, stageIndex);
    world.update(dt, runSpeed);
    turkey.update(dt, runSpeed, now);
    particles.update(dt);

    // The dog: sniffing out a hidden turkey blows the hiding spot.
    var dogFound = dog.update(dt, runSpeed, turkey, now, world.haystacks);
    if (dog.state === 'sniff' && !turkey.hidden) { dog.state = 'run'; dog.stateT = 0; }
    if (dogFound === 'found') {
      turkey.leaveHide();
      farmer.spotTurkey(now);
      alertLevel = 60;
      particles.popup(turkey.x + 23, turkey.y - 80, 'SNIFFED OUT!', '#ff8a65');
    }

    // Bales and pots: smash them, dodge them, or let a bale flatten Hank.
    var events = hazards.update(dt, runSpeed, turkey, farmer, now, particles);
    for (var e = 0; e < events.length; e++) {
      var ev = events[e];
      if (ev.type === 'bale-smashed') {
        score += 15;
        particles.popup(ev.x, ev.y - 20, 'BALE SMASH! +15', '#ffd54f');
        TurkeySound.smash();
      } else if (ev.type === 'bale-hit') {
        loseLife('A rolling hay bale flattened Tom!');
        if (state !== STATE_PLAY) return;
      } else if (ev.type === 'bale-farmer') {
        farmer.flatten(now);
        alertLevel = 10;
        score += 30;
        particles.popup(ev.x, ev.y - 20, 'FARMER DOWN! +30', '#aed581');
        particles.shake(8);
        TurkeySound.smash();
      } else if (ev.type === 'pot-hit') {
        loseLife('A falling pot bonked Tom!');
        if (state !== STATE_PLAY) return;
      } else if (ev.type === 'pot-landed') {
        particles.puff(ev.x, GROUND_Y, 6);
        particles.shake(4);
        TurkeySound.potThud();
      }
    }

    // Dashing into the dog scares him off — good dog.
    if (turkey.dashing && dog.active && dog.state !== 'flee' &&
        turkey.right() > dog.x && turkey.left() < dog.x + dog.w &&
        turkey.bottom() > dog.y - dog.h && turkey.top() < dog.y + 10) {
      dog.scareOff();
      score += 20;
      particles.popup(dog.x + 26, dog.y - 50, 'GOOD DOG! +20', '#aed581');
      TurkeySound.smash();
    }

    // Farmer AI: spot, chase, search, corner.
    if (!turkey.hidden) farmer.noticeTurkey(dt, turkey, stageIndex, now);
    else farmer.loseTurkey();
    farmer.update(dt, runSpeed, stage.speed, turkey, world.haystacks, now, stageIndex);
    if (farmer.state !== prevFarmerState) {
      if (farmer.state === 'chase' || farmer.state === 'corner') spottedFlash = now + 1100;
      if (farmer.state === 'corner' && !dog.active) {
        dog.spawn();
        particles.popup(turkey.x + 23, turkey.y - 90, 'Hank called Biscuit!', '#ff8a65');
      }
      prevFarmerState = farmer.state;
    }

    // Alert meter follows the farmer's mood.
    if (farmer.state === 'chase' || farmer.state === 'corner') alertLevel = Math.min(100, alertLevel + dt * 55);
    else if (farmer.state === 'flat') alertLevel = Math.max(0, alertLevel - dt * 60);
    else alertLevel = Math.max(0, alertLevel - dt * 30);

    // Corn, scored through the combo chain: chains raise the multiplier.
    var found = world.collectCorn(turkey);
    var p;
    for (p = 0; p < found.golden; p++) score += combo.pickup(true);
    for (p = 0; p < found.n - found.golden; p++) score += combo.pickup(false);
    if (found.n > 0) {
      if (found.golden > 0) TurkeySound.golden(); else TurkeySound.pickup();
      if (combo.multiplier() > lastMultiplier) {
        lastMultiplier = combo.multiplier();
        particles.popup(turkey.x + 23, turkey.y - 70, 'COMBO x' + lastMultiplier + '!', '#ffd54f');
        TurkeySound.comboDing(lastMultiplier);
      }
    }

    // Near misses: sailing over an obstacle with a feather to spare.
    var misses = world.nearMisses(turkey);
    for (p = 0; p < misses; p++) {
      var pts = combo.nearMiss();
      score += pts;
      particles.popup(turkey.x + 23, turkey.y - 70, 'CLOSE! +' + pts, '#ffca28');
      TurkeySound.comboDing(combo.multiplier());
    }

    // Distance points.
    score += Math.floor(world.distance) - Math.floor(prevDistance);
    prevDistance = world.distance;
    if (score < 0) score = 0;

    // Obstacle hit.
    var hit = world.hitObstacle(turkey, now);
    if (hit) {
      world.obstacles.splice(world.obstacles.indexOf(hit), 1);
      loseLife('Tom tripped over a ' + hit.type + '!');
      if (state !== STATE_PLAY) return;
    }

    // Bowled over by the dog.
    if (dog.collides(turkey)) {
      loseLife('Biscuit the dog bowled Tom over!');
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
    ctx.fillText('BEST ' + Math.floor(progression.best) + ' m', 370, 29);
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
    // Second row: combo badge and dash meter.
    if (combo.count > 0) {
      ctx.fillStyle = 'rgba(43, 26, 16, 0.75)';
      ctx.fillRect(14, 50, 190, 26);
      ctx.fillStyle = '#ffd54f';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText('COMBO x' + combo.multiplier() + '  ·  ' + combo.count + ' chain', 22, 68);
    }
    ctx.fillStyle = 'rgba(43, 26, 16, 0.75)';
    ctx.fillRect(700, 50, 190, 26);
    var dashReady = turkey.dashReady(now);
    ctx.fillStyle = dashReady ? '#7cb342' : '#fb8c00';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(dashReady ? 'DASH READY' : 'DASH...', 708, 68);
    ctx.fillStyle = '#3e2723';
    ctx.fillRect(800, 56, 82, 12);
    ctx.fillStyle = dashReady ? '#7cb342' : '#ffb74d';
    ctx.fillRect(800, 56, 82 * (1 - turkey.dashCooldownFraction(now)), 12);
    ctx.strokeStyle = '#ffe9c4';
    ctx.strokeRect(800, 56, 82, 12);
    // Stage banner.
    if (now < stageFlash) Scenery.drawStageBanner(ctx, world.stage().name);
    // SPOTTED! flash.
    if (now < spottedFlash) {
      ctx.font = 'bold 34px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ff5252';
      ctx.fillText('SPOTTED!', 480, 130);
    }
    // Hide hint.
    var hs = world.nearHaystack(turkey);
    if (hs && !turkey.hidden && state === STATE_PLAY) {
      ctx.font = 'bold 16px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fff59d';
      ctx.fillText('Press ↓ or HIDE to duck into the hay!', 480, 96);
    }
    ctx.restore();
  }

  // ---- screens ----

  function drawDemoChase(now) {
    // A tiny Tom sprinting across the title screen with Hank on his tail.
    var dx = ((now / 14) % 1200) - 120;
    var bob = Math.sin(now / 120) * 2;
    ctx.save();
    // Mini turkey.
    ctx.fillStyle = '#6d4c2f';
    ctx.beginPath();
    ctx.ellipse(dx, 512 + bob, 20, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e67e22';
    ctx.lineWidth = 5;
    for (var i = 0; i < 3; i++) {
      var a = Math.PI + (i - 1) * 0.4;
      ctx.beginPath();
      ctx.moveTo(dx - 14, 510);
      ctx.lineTo(dx - 14 + Math.cos(a) * 24, 510 + Math.sin(a) * 24);
      ctx.stroke();
    }
    ctx.fillStyle = '#8b5e3c';
    ctx.beginPath();
    ctx.arc(dx + 14, 492 + bob, 8, 0, Math.PI * 2);
    ctx.fill();
    // Mini farmer, 70 px behind and gaining.
    var fx = dx - 70;
    ctx.fillStyle = '#b71c1c';
    ctx.fillRect(fx - 12, 486, 24, 26);
    ctx.fillStyle = '#ffcc9e';
    ctx.beginPath();
    ctx.arc(fx, 480, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f9d976';
    ctx.beginPath();
    ctx.ellipse(fx, 472, 14, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function medalColor(medal) {
    return medal === 'PLATINUM' ? '#7dd3fc' : medal === 'GOLD' ? '#ffd54f' :
      medal === 'SILVER' ? '#e0e0e0' : medal === 'BRONZE' ? '#cd7f32' : '#ffe9c4';
  }

  function drawTitle(now) {
    drawWorld(now);
    drawDemoChase(now);
    ctx.save();
    ctx.fillStyle = 'rgba(43, 26, 16, 0.72)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffb347';
    ctx.font = 'bold 64px "Trebuchet MS", sans-serif';
    ctx.fillText('TURKEY RUN', 480, 120);
    ctx.fillStyle = '#ffe9c4';
    ctx.font = 'italic 24px "Trebuchet MS", sans-serif';
    ctx.fillText('Escape Thanksgiving dinner!', 480, 162);
    ctx.font = '20px "Trebuchet MS", sans-serif';
    ctx.fillText('The farmer is coming with his pitchfork — and Biscuit the dog.', 480, 214);
    ctx.fillText('Dodge fences, ovens and the carving knife. Dash through hay', 480, 242);
    ctx.fillText('bales, hide in the hay, chain corn for combos — run 1000 m', 480, 270);
    ctx.fillText('to the woods and be FREE.', 480, 298);
    ctx.fillStyle = '#ffca28';
    ctx.font = 'bold 26px "Trebuchet MS", sans-serif';
    ctx.fillText('▶  Press START or hit SPACE to run!  ◀', 480, 344);
    ctx.fillStyle = '#e8c9a0';
    ctx.font = '18px "Trebuchet MS", sans-serif';
    ctx.fillText('↑ / Space jump      Shift / X dash      ↓ hide in hay      ← → speed      P pause', 480, 384);
    var skinName = 'Classic Tom';
    for (var i = 0; i < TURKEY_SKINS.length; i++) {
      if (TURKEY_SKINS[i].id === progression.skin) skinName = TURKEY_SKINS[i].name;
    }
    ctx.fillStyle = '#aed581';
    ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
    var line = 'Playing as ' + skinName;
    if (progression.best > 0) line += '   ·   Best ' + Math.floor(progression.best) + ' m';
    if (progression.bestMedal) line += '   ·   Medal ' + progression.bestMedal;
    ctx.fillText(line, 480, 424);
    ctx.fillStyle = '#e8c9a0';
    ctx.font = '16px "Trebuchet MS", sans-serif';
    ctx.fillText('SKIN button (or S) changes Tom — new skins unlock at 400 m, 650 m, and by escaping.', 480, 452);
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
      ctx.fillText('ESCAPED!', 480, 130);
      ctx.fillStyle = '#ffe9c4';
      ctx.font = '24px "Trebuchet MS", sans-serif';
      ctx.fillText('Tom made it to the woods. Thanksgiving is cancelled', 480, 178);
      ctx.fillText('(for turkeys, anyway). The farmer is still looking.', 480, 210);
    } else {
      ctx.fillStyle = '#ff8a65';
      ctx.font = 'bold 60px "Trebuchet MS", sans-serif';
      ctx.fillText('CAUGHT!', 480, 130);
      ctx.fillStyle = '#ffe9c4';
      ctx.font = '24px "Trebuchet MS", sans-serif';
      ctx.fillText(endReason, 480, 178);
      ctx.fillText('Dinner is served... and Tom is the main course.', 480, 210);
    }
    ctx.fillStyle = '#ffca28';
    ctx.font = 'bold 28px "Trebuchet MS", sans-serif';
    ctx.fillText('Score ' + score + '   ·   Distance ' + Math.floor(world.distance) + ' m   ·   Best ' + Math.floor(progression.best) + ' m', 480, 272);
    // Medal and unlocks: the reason to run again.
    var medal = lastRunResult ? lastRunResult.medal : '';
    var y = 316;
    if (medal) {
      ctx.fillStyle = medalColor(medal);
      ctx.font = 'bold 26px "Trebuchet MS", sans-serif';
      ctx.fillText('★ ' + medal + ' MEDAL ★', 480, y);
      y += 34;
    }
    if (lastRunResult && lastRunResult.newSkin) {
      var skinName = lastRunResult.newSkin;
      for (var i = 0; i < TURKEY_SKINS.length; i++) {
        if (TURKEY_SKINS[i].id === skinName) skinName = TURKEY_SKINS[i].name;
      }
      ctx.fillStyle = '#aed581';
      ctx.font = 'bold 22px "Trebuchet MS", sans-serif';
      ctx.fillText('New skin unlocked: ' + skinName + '!', 480, y);
      y += 30;
    }
    if (lastRunResult && lastRunResult.newBest) {
      ctx.fillStyle = '#aed581';
      ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
      ctx.fillText('New best distance!', 480, y);
      y += 28;
    }
    if (combo.bestChain > 0) {
      ctx.fillStyle = '#e8c9a0';
      ctx.font = '18px "Trebuchet MS", sans-serif';
      ctx.fillText('Best combo chain this run: ' + combo.bestChain, 480, y);
      y += 28;
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px "Trebuchet MS", sans-serif';
    ctx.fillText('▶  Press START or SPACE to run again!  ◀', 480, y + 16);
    ctx.restore();
  }

  function drawWorld(now) {
    var stageIndex = world.stageIndex();
    var scroll = world.distance * 12;
    var off = particles.offset();
    ctx.save();
    ctx.translate(off.x, off.y);
    Scenery.drawSky(ctx, stageIndex, now / 1000);
    Scenery.drawHills(ctx, stageIndex, scroll);
    Scenery.drawBuildings(ctx, stageIndex, scroll);
    Scenery.drawGround(ctx, stageIndex);
    if (stageIndex === 3) world.drawFireflies(ctx, now);
    for (var i = 0; i < world.haystacks.length; i++) world.drawHaystack(ctx, world.haystacks[i]);
    for (var j = 0; j < world.corns.length; j++) world.drawCorn(ctx, world.corns[j], now);
    for (var k = 0; k < world.obstacles.length; k++) world.drawObstacle(ctx, world.obstacles[k]);
    hazards.draw(ctx, now);
    dog.draw(ctx, now);
    turkey.draw(ctx, now);
    if (farmer.x > -70) farmer.draw(ctx, now);
    world.drawLeaves(ctx);
    particles.draw(ctx);
    ctx.restore();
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

  function doDash() {
    if (state === STATE_PLAY && !paused) {
      if (turkey.tryDash(performance.now())) particles.speedLines(5);
    }
  }

  function doHide() {
    if (state !== STATE_PLAY || paused) return;
    if (turkey.hidden) { turkey.leaveHide(); return; }
    var hs = world.nearHaystack(turkey);
    if (hs) turkey.tryHide(hs);
  }

  function doSkin() {
    progression.cycleSkin();
    turkey.skin = progression.skin;
    refreshSkinButton();
    TurkeySound.click();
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
    } else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyX') {
      e.preventDefault();
      doDash();
    } else if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
      keys[e.code] = true;
      e.preventDefault();
    } else if (e.code === 'KeyP') {
      togglePause();
    } else if (e.code === 'KeyS') {
      if (state !== STATE_PLAY) doSkin();
    } else if (e.code === 'Enter') {
      if (state !== STATE_PLAY) startGame();
    }
  });
  window.addEventListener('keyup', function (e) {
    keys[e.code] = false;
  });

  document.getElementById('btnJump').addEventListener('click', function () { TurkeySound.unlock(); doJump(); });
  document.getElementById('btnHide').addEventListener('click', function () { TurkeySound.unlock(); doHide(); });
  document.getElementById('btnDash').addEventListener('click', function () { TurkeySound.unlock(); doDash(); });
  document.getElementById('btnSkin').addEventListener('click', function () { TurkeySound.unlock(); doSkin(); });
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

  refreshSkinButton();

  // Public handle for the screenshot helper (shots.js) and debugging.
  window.TurkeyGame = {
    state: function () { return state; },
    start: startGame,
    reset: resetRun,
    setState: function (s) { state = s; },
    turkey: turkey,
    farmer: farmer,
    world: world,
    dog: dog,
    hazards: hazards,
    particles: particles,
    combo: combo,
    progression: progression,
    setScore: function (v) { score = v; },
    setLives: function (v) { lives = v; },
    setAlert: function (v) { alertLevel = v; },
    setBest: function (v) { progression.best = v; },
    setEndReason: function (r) { endReason = r; },
    setSkin: function (s) { progression.skin = s; turkey.skin = s; refreshSkinButton(); },
    setCombo: function (v) { combo.count = v; },
    setLastRun: function (r) { lastRunResult = r; },
    ESCAPE_DISTANCE: ESCAPE_DISTANCE
  };

  requestAnimationFrame(frame);
})();
