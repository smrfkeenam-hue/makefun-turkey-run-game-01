/* Turkey Run v2 — Hank the farmer. A small state machine: patrol, chase,
   search, corner, and flat (when a rolling hay bale bowls him over). His
   search now checks the nearest haystack first and remembers the ones he
   has already poked. */
(function () {
  'use strict';

  var GROUND_Y = 460;

  // Farmer states.
  var PATROL = 'patrol';   // strolling, turkey out of sight
  var CHASE = 'chase';     // turkey spotted: run him down
  var SEARCH = 'search';   // turkey hidden: poke haystacks one by one
  var CORNER = 'corner';   // near the kitchen: sprint to cut the turkey off
  var FLAT = 'flat';       // bowled over by a hay bale: out for a moment

  function Farmer() {
    this.x = -80;           // starts off-screen left, behind the turkey
    this.y = GROUND_Y;
    this.w = 54;
    this.h = 78;
    this.state = PATROL;
    this.speed = 0;
    this.searchTarget = null;
    this.searchTimer = 0;
    this.spotTimer = 0;     // how long the turkey has been in plain sight
    this.walkCycle = 0;
    this.grumble = 0;       // "!" bubble timer when the turkey is spotted
    this.flatUntil = 0;     // when the flattening wears off
  }

  Farmer.prototype.reset = function () {
    this.x = -80;
    this.state = PATROL;
    this.speed = 0;
    this.searchTarget = null;
    this.searchTimer = 0;
    this.spotTimer = 0;
    this.grumble = 0;
    this.flatUntil = 0;
  };

  Farmer.prototype.spotTurkey = function (now) {
    if (this.state !== CHASE) {
      this.state = CHASE;
      this.grumble = now + 900;
      TurkeySound.alert();
    }
  };

  Farmer.prototype.loseTurkey = function () {
    this.spotTimer = 0;
    if (this.state === CHASE) this.state = SEARCH;
  };

  Farmer.prototype.cornerTurkey = function () {
    this.state = CORNER;
  };

  // A rolling hay bale bowls him flat: two seconds on his back, stars
  // circling, and the ALERT meter drops. Comedy is a game mechanic too.
  Farmer.prototype.flatten = function (now) {
    this.state = FLAT;
    this.flatUntil = now + 2000;
    this.searchTarget = null;
    this.searchTimer = 0;
  };

  // Called every frame while the turkey is out in the open. The farmer
  // needs a couple of seconds of plain sight before he gives chase, so a
  // quick dash past him is safe — but a stumble spots you at once.
  Farmer.prototype.noticeTurkey = function (dt, turkey, stageIndex, now) {
    if (this.state === CHASE || this.state === CORNER || this.state === FLAT) return;
    if (this.x < -70) { this.spotTimer = 0; return; }
    this.spotTimer += dt;
    if (this.spotTimer > 2.2) {
      if (stageIndex === 2 && this.x > turkey.x - 280) this.cornerTurkey();
      else this.spotTurkey(now);
    }
  };

  // How the farmer moves on screen. His world speed is fixed per state;
  // the scroll speed is the run speed, so sprinting (faster scroll) shakes
  // him off and dawdling lets him close in.
  Farmer.prototype.update = function (dt, runSpeed, baseSpeed, turkey, haystacks, now, stageIndex) {
    var vx = 0;
    if (this.state === FLAT) {
      // Flat on his back; the world scrolls on without him.
      this.x += runSpeed * dt * 0.5;
      if (now >= this.flatUntil) {
        this.state = PATROL;
        this.spotTimer = 0;
      }
      return;
    }
    if (this.state === PATROL) {
      // Pace just off the left edge, half-visible and menacing.
      var target = -30;
      vx = Math.max(-140, Math.min(140, (target - this.x) * 2.5));
    } else if (this.state === CHASE) {
      vx = baseSpeed * 1.10 - runSpeed;
    } else if (this.state === CORNER) {
      vx = baseSpeed * 1.22 - runSpeed;
    }
    this.x += vx * dt;
    this.speed = vx + runSpeed;
    this.walkCycle += dt * (4 + Math.abs(vx) * 0.03);

    // SEARCH: track the scrolling world, then walk over to a haystack.
    // v2: he checks the NEAREST unchecked haystack first, so hiding in the
    // closest one is riskier than it used to be.
    if (this.state === SEARCH) {
      this.x += runSpeed * dt;
      if (!this.searchTarget || this.searchTarget.checked || this.searchTarget.x < -60) {
        var best = null;
        var bestDist = Infinity;
        for (var i = 0; i < haystacks.length; i++) {
          var hs = haystacks[i];
          if (hs.checked || hs.x < -60 || hs.x > 1000) continue;
          var d = Math.abs((hs.x + hs.w / 2) - (this.x + this.w / 2));
          if (d < bestDist) { bestDist = d; best = hs; }
        }
        this.searchTarget = best;
      }
      if (this.searchTarget) {
        var dx = (this.searchTarget.x + this.searchTarget.w / 2) - (this.x + this.w / 2);
        this.x += Math.max(-1, Math.min(1, dx / 60)) * 110 * dt;
        if (Math.abs(dx) < 26) {
          this.searchTimer += dt;
          if (this.searchTimer > 0.9) {
            this.searchTarget.checked = true;
            this.searchTimer = 0;
            this.searchTarget = null;
            // Found the turkey's hiding spot: the chase is back on.
            if (turkey.hidden) {
              turkey.leaveHide();
              this.spotTurkey(now);
            }
          }
        }
      } else {
        // Nothing left to search: give up and go back to patrolling.
        this.state = PATROL;
        this.spotTimer = 0;
      }
    }

    // Never let the farmer drift off the left edge entirely.
    if (this.x < -120) this.x = -120;
    // And never let him pass the turkey's screen position by much.
    if (this.x > turkey.x + turkey.w) this.x = turkey.x + turkey.w;
  };

  Farmer.prototype.catches = function (turkey) {
    if (turkey.hidden) return false;
    if (this.state === FLAT) return false;
    return this.x + this.w - 8 >= turkey.x + 4;
  };

  Farmer.prototype.draw = function (ctx, now) {
    var cx = this.x + this.w / 2;
    var feetY = this.y;
    var bob = Math.sin(this.walkCycle) * 2;
    var bodyY = feetY - 44 + bob;

    ctx.save();

    if (this.state === FLAT) {
      // Flat on his back, boots up, stars circling his head.
      ctx.strokeStyle = '#37474f';
      ctx.lineWidth = 9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - 14, feetY - 8);
      ctx.lineTo(cx - 22, feetY - 34);
      ctx.moveTo(cx + 10, feetY - 8);
      ctx.lineTo(cx + 18, feetY - 34);
      ctx.stroke();
      ctx.fillStyle = '#5d4037';
      ctx.fillRect(cx - 20, feetY - 22, 40, 16);
      ctx.fillStyle = '#b71c1c';
      ctx.fillRect(cx - 20, feetY - 30, 40, 10);
      ctx.fillStyle = '#ffcc9e';
      ctx.beginPath();
      ctx.arc(cx + 24, feetY - 18, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f9d976';
      ctx.beginPath();
      ctx.ellipse(cx + 24, feetY - 30, 20, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd54f';
      for (var s = 0; s < 3; s++) {
        var ang = now / 300 + s * 2.1;
        ctx.beginPath();
        ctx.arc(cx + 24 + Math.cos(ang) * 24, feetY - 34 + Math.sin(ang) * 8, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('FLATTENED!', cx, feetY - 58);
      ctx.restore();
      return;
    }

    // Pitchfork, carried over the shoulder.
    ctx.strokeStyle = '#8d6e63';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 20, bodyY + 30);
    ctx.lineTo(cx + 6, bodyY - 62);
    ctx.stroke();
    ctx.strokeStyle = '#b0bec5';
    ctx.lineWidth = 3;
    for (var t = -1; t <= 1; t++) {
      ctx.beginPath();
      ctx.moveTo(cx + 6 + t * 7, bodyY - 62);
      ctx.lineTo(cx + 6 + t * 10, bodyY - 76);
      ctx.stroke();
    }

    // Legs: denim, mid-stride.
    var swing = Math.sin(this.walkCycle) * 12;
    ctx.strokeStyle = '#37474f';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(cx - 8, bodyY + 16);
    ctx.lineTo(cx - 8 + swing, feetY);
    ctx.moveTo(cx + 8, bodyY + 16);
    ctx.lineTo(cx + 8 - swing, feetY);
    ctx.stroke();

    // Overalls body.
    ctx.fillStyle = '#5d4037';
    ctx.fillRect(cx - 18, bodyY - 8, 36, 26);
    ctx.fillStyle = '#4e342e';
    ctx.fillRect(cx - 14, bodyY - 8, 28, 8);

    // Red plaid shirt arms and torso.
    ctx.fillStyle = '#b71c1c';
    ctx.fillRect(cx - 20, bodyY - 26, 40, 20);
    ctx.fillStyle = '#d32f2f';
    ctx.fillRect(cx - 20, bodyY - 26, 40, 6);

    // Head with angry eyebrows.
    ctx.fillStyle = '#ffcc9e';
    ctx.beginPath();
    ctx.arc(cx, bodyY - 38, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(cx + 4, bodyY - 40, 2, 0, Math.PI * 2);
    ctx.arc(cx + 11, bodyY - 40, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1a1a1a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx + 1, bodyY - 46);
    ctx.lineTo(cx + 7, bodyY - 43);
    ctx.moveTo(cx + 14, bodyY - 46);
    ctx.lineTo(cx + 8, bodyY - 43);
    ctx.stroke();
    // Moustache.
    ctx.fillStyle = '#6d4c41';
    ctx.fillRect(cx + 2, bodyY - 32, 14, 4);

    // Straw hat.
    ctx.fillStyle = '#f9d976';
    ctx.beginPath();
    ctx.ellipse(cx, bodyY - 50, 22, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f0c75e';
    ctx.beginPath();
    ctx.ellipse(cx, bodyY - 54, 13, 8, 0, Math.PI, 0);
    ctx.fill();

    // "!" bubble right after spotting the turkey.
    if (now < this.grumble) {
      ctx.fillStyle = '#fff';
      ctx.strokeStyle = '#333';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx + 26, bodyY - 72, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#c62828';
      ctx.font = 'bold 20px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('!', cx + 26, bodyY - 65);
    }

    // State label so the player always knows what the farmer is doing.
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    var label = this.state === CHASE ? 'CHASING!' : this.state === SEARCH ? 'SEARCHING...' : this.state === CORNER ? 'CORNERING!' : '';
    if (label) {
      ctx.fillStyle = this.state === CHASE || this.state === CORNER ? '#c62828' : '#e65100';
      ctx.fillText(label, cx, bodyY - 84);
    }

    ctx.restore();
  };

  window.Farmer = Farmer;
  window.FarmerStates = { PATROL: PATROL, CHASE: CHASE, SEARCH: SEARCH, CORNER: CORNER, FLAT: FLAT };
})();
