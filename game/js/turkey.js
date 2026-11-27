/* Turkey Run — the player: Tom the turkey. Physics, hiding, and all turkey art. */
(function () {
  'use strict';

  var GROUND_Y = 460;

  function Turkey() {
    this.x = 180;            // fixed screen position; the world scrolls past
    this.y = GROUND_Y;       // feet on the ground
    this.vy = 0;
    this.w = 46;
    this.h = 52;
    this.onGround = true;
    this.hidden = false;     // tucked inside a haystack or bush
    this.hideSpot = null;    // the haystack/bush the turkey is hiding in
    this.invulnerableUntil = 0;
    this.stumbleUntil = 0;
    this.runCycle = 0;       // leg animation phase
    this.facing = 1;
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
  };

  Turkey.prototype.tryJump = function (now) {
    if (this.hidden) return false;
    if (!this.onGround) return false;
    this.vy = -560;
    this.onGround = false;
    TurkeySound.jump();
    return true;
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
    return now < this.invulnerableUntil;
  };

  Turkey.prototype.update = function (dt, speed, now) {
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
    if (this.isInvulnerable(now) && Math.floor(now / 90) % 2 === 0) return;

    var cx = this.x + this.w / 2;
    var feetY = this.y;
    var bob = this.onGround ? Math.sin(this.runCycle) * 2 : 0;
    var bodyY = feetY - 30 + bob;

    ctx.save();

    // Fanned tail feathers: five orange/red/gold arcs behind the body.
    var tailColors = ['#c0392b', '#e67e22', '#f39c12', '#d35400', '#e74c3c'];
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
    ctx.fillStyle = '#6d4c2f';
    ctx.beginPath();
    ctx.ellipse(cx, bodyY, 24, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8b5e3c';
    ctx.beginPath();
    ctx.ellipse(cx + 2, bodyY + 3, 18, 15, 0, 0, Math.PI * 2);
    ctx.fill();

    // Wing.
    ctx.fillStyle = '#5d3f27';
    ctx.beginPath();
    ctx.ellipse(cx - 4, bodyY + 2, 13, 9, -0.4, 0, Math.PI * 2);
    ctx.fill();

    // Neck and head.
    ctx.fillStyle = '#6d4c2f';
    ctx.fillRect(cx + 12, bodyY - 26, 10, 26);
    ctx.fillStyle = '#8b5e3c';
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

    ctx.restore();
  };

  window.Turkey = Turkey;
  window.TURKEY_GROUND_Y = GROUND_Y;
})();
