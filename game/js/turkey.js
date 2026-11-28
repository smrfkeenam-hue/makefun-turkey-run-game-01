/* Turkey Run v2 — Tom the turkey: run, jump, dash, hide, and unlockable
   skins. Physics, hiding, and all turkey art live here. */
(function () {
  'use strict';

  var GROUND_Y = 460;
  var DASH_TIME = 350;      // ms of burst
  var DASH_COOLDOWN = 2500; // ms before the next dash

  function Turkey() {
    this.x = 180;            // fixed screen position; the world scrolls past
    this.y = GROUND_Y;       // feet on the ground
    this.vy = 0;
    this.w = 46;
    this.h = 52;
    this.onGround = true;
    this.hidden = false;     // tucked inside a haystack or bush
    this.hideSpot = null;    // the haystack the turkey is hiding in
    this.invulnerableUntil = 0;
    this.stumbleUntil = 0;
    this.runCycle = 0;       // leg animation phase
    // v2: the dash — a short burst that is briefly invulnerable and can
    // smash hay bales and scare the dog off.
    this.dashing = false;
    this.dashUntil = 0;
    this.dashCooldownUntil = 0;
    this.skin = 'classic';
  }

  Turkey.prototype.reset = function () {
    this.y = GROUND_Y;
    this.vy = 0;
    this.onGround = true;
    this.hidden = false;
    this.hideSpot = null;
    this.invulnerableUntil = 0;
    this.stumbleUntil = 0;
    this.runCycle = 0;
    this.dashing = false;
    this.dashUntil = 0;
    this.dashCooldownUntil = 0;
  };

  Turkey.prototype.tryJump = function (now) {
    if (this.hidden) return false;
    if (!this.onGround) return false;
    this.vy = -560;
    this.onGround = false;
    TurkeySound.jump();
    return true;
  };

  Turkey.prototype.tryDash = function (now) {
    if (this.hidden) return false;
    if (this.dashing) return false;
    if (now < this.dashCooldownUntil) return false;
    this.dashing = true;
    this.dashUntil = now + DASH_TIME;
    this.dashCooldownUntil = now + DASH_COOLDOWN;
    TurkeySound.dash();
    return true;
  };

  Turkey.prototype.dashReady = function (now) {
    return now >= this.dashCooldownUntil;
  };

  // 0 when the dash is ready, 1 the moment it is spent.
  Turkey.prototype.dashCooldownFraction = function (now) {
    if (now >= this.dashCooldownUntil) return 0;
    var spent = now - (this.dashCooldownUntil - DASH_COOLDOWN);
    return Math.max(0, Math.min(1, 1 - spent / DASH_COOLDOWN));
  };

  Turkey.prototype.tryHide = function (spot) {
    if (!this.onGround || !spot) return false;
    this.hidden = true;
    this.hideSpot = spot;
    TurkeySound.hide();
    return true;
  };

  Turkey.prototype.leaveHide = function () {
    if (!this.hidden) return;
    this.hidden = false;
    this.hideSpot = null;
  };

  Turkey.prototype.hurt = function (now) {
    this.invulnerableUntil = now + 1400;
    this.stumbleUntil = now + 450;
    TurkeySound.hit();
  };

  Turkey.prototype.isInvulnerable = function (now) {
    return now < this.invulnerableUntil || (this.dashing && now < this.dashUntil);
  };

  Turkey.prototype.update = function (dt, speed, now) {
    if (this.dashing && now >= this.dashUntil) this.dashing = false;
    // Gravity and landing.
    if (!this.onGround) {
      this.vy += 1500 * dt;
      this.y += this.vy * dt;
      if (this.y >= GROUND_Y) {
        this.y = GROUND_Y;
        this.vy = 0;
        this.onGround = true;
      }
    }
    if (this.onGround && !this.hidden) {
      this.runCycle += dt * (6 + speed * 0.02);
    }
    // Hidden turkey rides along with its haystack as the world scrolls.
    if (this.hidden && this.hideSpot) {
      this.x = this.hideSpot.x + this.hideSpot.w / 2 - this.w / 2;
    } else if (!this.hidden) {
      this.x = 180;
    }
  };

  Turkey.prototype.top = function () { return this.y - this.h; };
  Turkey.prototype.bottom = function () { return this.y; };
  Turkey.prototype.left = function () { return this.x; };
  Turkey.prototype.right = function () { return this.x + this.w; };

  Turkey.prototype.draw = function (ctx, now) {
    if (this.hidden) return; // tucked away inside the haystack
    // Blink while invulnerable after a hit.
    if (this.isInvulnerable(now) && !this.dashing && Math.floor(now / 90) % 2 === 0) return;

    var cx = this.x + this.w / 2;
    var feetY = this.y;
    var bob = this.onGround ? Math.sin(this.runCycle) * 2 : 0;
    var bodyY = feetY - 30 + bob;
    var golden = this.skin === 'golden';
    var bodyColor = golden ? '#d4a017' : '#6d4c2f';
    var bodyShade = golden ? '#f2c14e' : '#8b5e3c';

    ctx.save();

    // Fanned tail feathers: five orange/red/gold arcs behind the body.
    var tailColors = golden
      ? ['#ffd54f', '#ffca28', '#ffb300', '#ffe082', '#ff8f00']
      : ['#c0392b', '#e67e22', '#f39c12', '#d35400', '#e74c3c'];
    for (var i = 0; i < 5; i++) {
      var a = Math.PI + (i - 2) * 0.34;
      ctx.strokeStyle = tailColors[i];
      ctx.lineWidth = 9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - 14, bodyY + 4);
      ctx.lineTo(cx - 14 + Math.cos(a) * 34, bodyY + 4 + Math.sin(a) * 34);
      ctx.stroke();
    }

    // Body: plump brown oval.
    ctx.fillStyle = bodyColor;
    ctx.beginPath();
    ctx.ellipse(cx, bodyY, 24, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = bodyShade;
    ctx.beginPath();
    ctx.ellipse(cx + 2, bodyY + 3, 18, 15, 0, 0, Math.PI * 2);
    ctx.fill();

    // Wing.
    ctx.fillStyle = golden ? '#b8860b' : '#5d3f27';
    ctx.beginPath();
    ctx.ellipse(cx - 4, bodyY + 2, 13, 9, -0.4, 0, Math.PI * 2);
    ctx.fill();

    // Neck and head.
    ctx.fillStyle = bodyColor;
    ctx.fillRect(cx + 12, bodyY - 26, 10, 26);
    ctx.fillStyle = bodyShade;
    ctx.beginPath();
    ctx.arc(cx + 17, bodyY - 30, 11, 0, Math.PI * 2);
    ctx.fill();

    // Red wattle and snood.
    ctx.fillStyle = '#c0392b';
    ctx.beginPath();
    ctx.arc(cx + 24, bodyY - 22, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(cx + 22, bodyY - 34, 4, 8);

    // Beak and eye.
    ctx.fillStyle = '#f39c12';
    ctx.beginPath();
    ctx.moveTo(cx + 26, bodyY - 32);
    ctx.lineTo(cx + 38, bodyY - 28);
    ctx.lineTo(cx + 26, bodyY - 25);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(cx + 20, bodyY - 33, 2.5, 0, Math.PI * 2);
    ctx.fill();

    // Skins: hats earned by running far.
    if (this.skin === 'pilgrim') {
      ctx.fillStyle = '#212121';
      ctx.fillRect(cx + 4, bodyY - 46, 26, 6);
      ctx.fillRect(cx + 9, bodyY - 58, 16, 13);
      ctx.fillStyle = '#ffd54f';
      ctx.fillRect(cx + 9, bodyY - 49, 16, 3);
    } else if (this.skin === 'chef') {
      ctx.fillStyle = '#fafafa';
      ctx.beginPath();
      ctx.arc(cx + 12, bodyY - 44, 8, 0, Math.PI * 2);
      ctx.arc(cx + 20, bodyY - 48, 9, 0, Math.PI * 2);
      ctx.arc(cx + 28, bodyY - 44, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(cx + 6, bodyY - 46, 28, 7);
    } else if (golden) {
      ctx.fillStyle = '#ffd54f';
      ctx.beginPath();
      ctx.moveTo(cx + 6, bodyY - 42);
      ctx.lineTo(cx + 10, bodyY - 54);
      ctx.lineTo(cx + 15, bodyY - 44);
      ctx.lineTo(cx + 20, bodyY - 55);
      ctx.lineTo(cx + 25, bodyY - 44);
      ctx.lineTo(cx + 29, bodyY - 54);
      ctx.lineTo(cx + 32, bodyY - 42);
      ctx.closePath();
      ctx.fill();
    }

    // Legs: two thin orange legs, animated while running.
    ctx.strokeStyle = '#e67e22';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    var legSwing = this.onGround ? Math.sin(this.runCycle) * 10 : 6;
    ctx.beginPath();
    ctx.moveTo(cx - 6, bodyY + 18);
    ctx.lineTo(cx - 6 + legSwing, feetY);
    ctx.moveTo(cx + 6, bodyY + 18);
    ctx.lineTo(cx + 6 - legSwing, feetY);
    ctx.stroke();

    // Dash streak: a little motion blur while bursting forward.
    if (this.dashing) {
      ctx.strokeStyle = 'rgba(255, 202, 40, 0.8)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx - 34, bodyY - 6);
      ctx.lineTo(cx - 58, bodyY - 6);
      ctx.moveTo(cx - 30, bodyY + 8);
      ctx.lineTo(cx - 52, bodyY + 8);
      ctx.stroke();
    }

    ctx.restore();
  };

  window.Turkey = Turkey;
  window.TURKEY_GROUND_Y = GROUND_Y;
})();
