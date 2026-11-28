/* Turkey Run v2 — Biscuit, the farm dog. He runs in from the right, lunges
   at Tom, sniffs haystacks when Tom hides, and bolts from a dash. */
(function () {
  'use strict';

  var GROUND_Y = 460;

  function Dog() {
    this.active = false;
    this.x = 0;
    this.y = GROUND_Y;
    this.w = 52;
    this.h = 34;
    this.vy = 0;
    this.onGround = true;
    this.state = 'idle'; // run | lunge | sniff | flee
    this.stateT = 0;
    this.sniffSpot = null;
    this.runCycle = 0;
    this.lunged = false;
  }

  Dog.prototype.spawn = function () {
    this.active = true;
    this.x = 1020;
    this.y = GROUND_Y;
    this.vy = 0;
    this.onGround = true;
    this.state = 'run';
    this.stateT = 0;
    this.sniffSpot = null;
    this.lunged = false;
  };

  Dog.prototype.despawn = function () {
    this.active = false;
    this.state = 'idle';
    this.sniffSpot = null;
  };

  // Returns 'found' when the dog sniffs out a hidden turkey, else null.
  Dog.prototype.update = function (dt, scrollSpeed, turkey, now, haystacks) {
    if (!this.active) return null;
    this.stateT += dt;
    this.runCycle += dt * 14;

    if (this.state === 'run') {
      // Gains on the turkey from the right, then lunges when close.
      this.x -= (scrollSpeed + 150) * dt;
      if (!this.lunged && this.x - (turkey.x + turkey.w) < 120 && this.x > turkey.x) {
        this.state = 'lunge';
        this.stateT = 0;
        this.vy = -430;
        this.onGround = false;
        this.lunged = true;
        TurkeySound.bark();
      }
      // A hidden turkey makes the dog stop and sniff the nearest haystack.
      if (turkey.hidden && turkey.hideSpot && this.x > turkey.hideSpot.x - 40 && this.x < turkey.hideSpot.x + 160) {
        this.state = 'sniff';
        this.stateT = 0;
        this.sniffSpot = turkey.hideSpot;
      }
      if (this.x < -90) this.despawn();
    } else if (this.state === 'lunge') {
      this.vy += 1600 * dt;
      this.x -= (scrollSpeed + 260) * dt;
      this.y += this.vy * dt;
      if (this.y >= GROUND_Y) {
        this.y = GROUND_Y;
        this.vy = 0;
        this.onGround = true;
        this.state = 'run';
      }
    } else if (this.state === 'sniff') {
      // Sniffing takes a moment — then the hiding spot is blown.
      if (this.stateT > 1.2) {
        this.despawn();
        return 'found';
      }
    } else if (this.state === 'flee') {
      // Scared off by a dash: bolts right, tail between his legs.
      this.x += 520 * dt;
      if (this.x > 1080) this.despawn();
    }
    return null;
  };

  Dog.prototype.scareOff = function () {
    if (!this.active || this.state === 'flee') return false;
    this.state = 'flee';
    this.stateT = 0;
    this.sniffSpot = null;
    return true;
  };

  Dog.prototype.collides = function (turkey) {
    if (!this.active || turkey.hidden) return false;
    if (turkey.isInvulnerable(performance.now())) return false;
    return turkey.right() > this.x + 6 && turkey.left() < this.x + this.w - 6 &&
      turkey.bottom() > this.y - this.h + 8 && turkey.top() < this.y;
  };

  Dog.prototype.draw = function (ctx, now) {
    if (!this.active) return;
    var cx = this.x + this.w / 2;
    var feetY = this.y;
    var bob = this.onGround ? Math.sin(this.runCycle) * 2 : 0;
    var bodyY = feetY - 20 + bob;
    var stretch = this.state === 'lunge' ? 8 : 0;

    ctx.save();

    // Tail, wagging hard.
    ctx.strokeStyle = '#8d5a2b';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    var wag = Math.sin(now / 90) * 8;
    ctx.beginPath();
    ctx.moveTo(cx - 24, bodyY - 6);
    ctx.quadraticCurveTo(cx - 36, bodyY - 16 + wag, cx - 30, bodyY - 26 + wag);
    ctx.stroke();

    // Legs, mid-stride (tucked while lunging).
    var swing = this.onGround ? Math.sin(this.runCycle) * 9 : 5;
    ctx.strokeStyle = '#6d4c41';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx - 14, bodyY + 10);
    ctx.lineTo(cx - 14 + swing, feetY);
    ctx.moveTo(cx + 12, bodyY + 10);
    ctx.lineTo(cx + 12 - swing, feetY);
    ctx.stroke();

    // Body: long brown sausage.
    ctx.fillStyle = '#8d5a2b';
    ctx.beginPath();
    ctx.ellipse(cx, bodyY, 26 + stretch, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#a9713a';
    ctx.beginPath();
    ctx.ellipse(cx + 4, bodyY + 3, 18, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Head with a floppy ear, pointing left at the turkey.
    ctx.fillStyle = '#8d5a2b';
    ctx.beginPath();
    ctx.arc(cx - 28, bodyY - 12, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6d4c41';
    ctx.beginPath();
    ctx.ellipse(cx - 24, bodyY - 10, 5, 9, 0.3, 0, Math.PI * 2);
    ctx.fill();
    // Snout and nose.
    ctx.fillStyle = '#a9713a';
    ctx.fillRect(cx - 42, bodyY - 10, 12, 7);
    ctx.fillStyle = '#3e2723';
    ctx.beginPath();
    ctx.arc(cx - 43, bodyY - 7, 3.5, 0, Math.PI * 2);
    ctx.fill();
    // Eye: wide and locked on.
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(cx - 30, bodyY - 16, 2.5, 0, Math.PI * 2);
    ctx.fill();
    // "WOOF" bubble while lunging.
    if (this.state === 'lunge') {
      ctx.fillStyle = '#fff';
      ctx.strokeStyle = '#333';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx - 10, bodyY - 44, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#c62828';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('WOOF!', cx - 10, bodyY - 40);
    }
    // Sniff marks while sniffing a haystack.
    if (this.state === 'sniff') {
      ctx.fillStyle = '#fff59d';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('sniff... sniff...', cx, bodyY - 40);
    }

    ctx.restore();
  };

  window.Dog = Dog;
})();
