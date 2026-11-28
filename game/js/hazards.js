/* Turkey Run v2 — rolling hay bales and falling kitchen pots. Bales roll in
   from the right and can be smashed with a dash — or left to flatten the
   farmer. Pots drop from the kitchen shelves with a warning shadow. */
(function () {
  'use strict';

  var GROUND_Y = 460;

  function Hazards() {
    this.bales = []; // {x, r, angle, rollSpeed}
    this.pots = [];  // {x, y, vy, state, timer}
  }

  Hazards.prototype.reset = function () {
    this.bales = [];
    this.pots = [];
  };

  Hazards.prototype.spawnBale = function () {
    this.bales.push({ x: 1020, r: 26, angle: 0, rollSpeed: 110 + Math.random() * 60 });
  };

  Hazards.prototype.spawnPot = function () {
    // Falls somewhere ahead of the turkey, never right on top of him.
    this.pots.push({
      x: 420 + Math.random() * 480, y: -30, vy: 0,
      state: 'warn', timer: 0.65, life: 0
    });
  };

  // Returns events for main.js to score and sound:
  // bale-smashed, bale-hit, bale-farmer, pot-hit, pot-landed.
  Hazards.prototype.update = function (dt, scrollSpeed, turkey, farmer, now, particles) {
    var events = [];
    var i, b, p;
    for (i = this.bales.length - 1; i >= 0; i--) {
      b = this.bales[i];
      b.x -= (scrollSpeed + b.rollSpeed) * dt;
      b.angle += (scrollSpeed + b.rollSpeed) / b.r * dt;
      var overlap = turkey.right() > b.x - b.r + 4 && turkey.left() < b.x + b.r - 4 &&
        turkey.bottom() > GROUND_Y - b.r * 2 + 8 && turkey.top() < GROUND_Y;
      if (overlap && !turkey.hidden) {
        if (turkey.dashing) {
          events.push({ type: 'bale-smashed', x: b.x, y: GROUND_Y - b.r });
          particles.burstFeathers(b.x, GROUND_Y - b.r, 6);
          this.bales.splice(i, 1);
          continue;
        }
        if (!turkey.isInvulnerable(now)) {
          events.push({ type: 'bale-hit', x: b.x, y: GROUND_Y - b.r });
          this.bales.splice(i, 1);
          continue;
        }
      }
      // A bale that reaches the farmer flattens him — comic relief, and the
      // ALERT meter drops. Only when he is actually chasing.
      if ((farmer.state === 'chase' || farmer.state === 'corner') &&
          b.x - b.r < farmer.x + farmer.w && b.x + b.r > farmer.x) {
        events.push({ type: 'bale-farmer', x: farmer.x + farmer.w / 2, y: GROUND_Y - 30 });
        this.bales.splice(i, 1);
        continue;
      }
      if (b.x < -90) this.bales.splice(i, 1);
    }

    for (i = this.pots.length - 1; i >= 0; i--) {
      p = this.pots[i];
      if (p.state === 'warn') {
        p.timer -= dt;
        if (p.timer <= 0) { p.state = 'fall'; p.vy = 0; }
      } else if (p.state === 'fall') {
        p.vy += 1900 * dt;
        p.y += p.vy * dt;
        if (p.y >= GROUND_Y - 12) {
          p.y = GROUND_Y - 12;
          p.state = 'landed';
          p.life = 0.45;
          events.push({ type: 'pot-landed', x: p.x, y: GROUND_Y });
          if (!turkey.hidden && !turkey.isInvulnerable(now) &&
              Math.abs((turkey.x + turkey.w / 2) - p.x) < 44 && turkey.bottom() > GROUND_Y - 60) {
            events.push({ type: 'pot-hit', x: p.x, y: GROUND_Y - 20 });
          }
        }
      } else {
        p.life -= dt;
        if (p.life <= 0) this.pots.splice(i, 1);
      }
    }
    return events;
  };

  Hazards.prototype.draw = function (ctx, now) {
    var i, b, p;
    for (i = 0; i < this.bales.length; i++) {
      b = this.bales[i];
      ctx.save();
      ctx.translate(b.x, GROUND_Y - b.r);
      ctx.rotate(b.angle);
      ctx.fillStyle = '#e8b93b';
      ctx.beginPath();
      ctx.arc(0, 0, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#a67c00';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, b.r - 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, b.r - 13, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-b.r + 3, 0);
      ctx.lineTo(b.r - 3, 0);
      ctx.moveTo(0, -b.r + 3);
      ctx.lineTo(0, b.r - 3);
      ctx.stroke();
      ctx.restore();
    }
    for (i = 0; i < this.pots.length; i++) {
      p = this.pots[i];
      ctx.save();
      if (p.state === 'warn') {
        // Warning shadow on the floor + a flashing "!" — fair telegraph.
        var pulse = 0.5 + 0.5 * Math.sin(now / 90);
        ctx.fillStyle = 'rgba(198, 40, 40,' + (0.25 + 0.35 * pulse) + ')';
        ctx.beginPath();
        ctx.ellipse(p.x, GROUND_Y - 4, 30, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#c62828';
        ctx.font = 'bold 22px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('!', p.x, GROUND_Y - 46);
      } else {
        ctx.fillStyle = '#455a64';
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, 24, 18, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#78909c';
        ctx.beginPath();
        ctx.ellipse(p.x, p.y - 6, 18, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        if (p.state === 'landed') {
          // Shards.
          ctx.strokeStyle = '#37474f';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(p.x - 26, GROUND_Y - 2);
          ctx.lineTo(p.x - 14, GROUND_Y - 12);
          ctx.lineTo(p.x - 4, GROUND_Y - 2);
          ctx.moveTo(p.x + 8, GROUND_Y - 2);
          ctx.lineTo(p.x + 18, GROUND_Y - 10);
          ctx.lineTo(p.x + 28, GROUND_Y - 2);
          ctx.stroke();
        }
      }
      ctx.restore();
    }
  };

  window.Hazards = Hazards;
})();
