/* Turkey Run — the farmer. A small state machine: patrol, chase, search, corner. */
(function () {
  'use strict';

  var GROUND_Y = 460;

  // Farmer states.
  var PATROL = 'patrol';   // strolling, turkey out of sight
  var CHASE = 'chase';     // turkey spotted: run him down
  var SEARCH = 'search';   // turkey hidden: poke haystacks one by one
  var CORNER = 'corner';   // near the kitchen: sprint to cut the turkey off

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
  }

  Farmer.prototype.reset = function () {
    this.x = -80;
    this.state = PATROL;
    this.speed = 0;
    this.searchTarget = null;
    this.searchTimer = 0;
    this.spotTimer = 0;
    this.grumble = 0;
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

  // Called every frame while the turkey is out in the open. The farmer
  // needs a couple of seconds of plain sight before he gives chase, so a
  // quick dash past him is safe — but a stumble spots you at once.
  Farmer.prototype.noticeTurkey = function (dt, turkey, stageIndex, now) {
    if (this.state === CHASE || this.state === CORNER) return;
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
    if (this.state === SEARCH) {
      this.x += runSpeed * dt;
      if (!this.searchTarget || this.searchTarget.checked || this.searchTarget.x < -60) {
        var best = null;
        for (var i = 0; i < haystacks.length; i++) {
          var hs = haystacks[i];
          if (!hs.checked && hs.x > -60 && hs.x < 1000) { best = hs; break; }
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
    return this.x + this.w - 8 >= turkey.x + 4;
  };

  Farmer.prototype.draw = function (ctx, now) {
    var cx = this.x + this.w / 2;
    var feetY = this.y;
    var bob = Math.sin(this.walkCycle) * 2;
    var bodyY = feetY - 44 + bob;

    ctx.save();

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
  window.FarmerStates = { PATROL: PATROL, CHASE: CHASE, SEARCH: SEARCH, CORNER: CORNER };
})();
