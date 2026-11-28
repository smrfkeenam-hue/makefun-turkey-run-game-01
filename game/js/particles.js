/* Turkey Run v2 — particles: feathers, dust, speed lines, floating score
   popups and screen shake. Pure canvas, no assets. */
(function () {
  'use strict';

  var FEATHER_COLORS = ['#c0392b', '#e67e22', '#f39c12', '#d35400', '#6d4c2f'];

  function Particles() {
    this.bits = [];
    this.texts = [];
    this.shakeMag = 0;
  }

  Particles.prototype.burstFeathers = function (x, y, n) {
    var i, c;
    for (i = 0; i < (n || 10); i++) {
      c = FEATHER_COLORS[i % FEATHER_COLORS.length];
      this.bits.push({
        kind: 'feather', x: x, y: y,
        vx: -40 - Math.random() * 160, vy: -60 - Math.random() * 180,
        life: 0, maxLife: 0.8 + Math.random() * 0.6,
        size: 5 + Math.random() * 6, color: c,
        rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 12
      });
    }
  };

  Particles.prototype.puff = function (x, y, n) {
    var i;
    for (i = 0; i < (n || 6); i++) {
      this.bits.push({
        kind: 'dust', x: x + (Math.random() - 0.5) * 20, y: y + (Math.random() - 0.5) * 6,
        vx: -30 - Math.random() * 40, vy: -10 - Math.random() * 30,
        life: 0, maxLife: 0.5 + Math.random() * 0.3,
        size: 6 + Math.random() * 8, color: '#d7ccc8',
        rot: 0, vr: 0
      });
    }
  };

  Particles.prototype.speedLines = function (n) {
    var i;
    for (i = 0; i < (n || 5); i++) {
      this.bits.push({
        kind: 'streak', x: 960 + Math.random() * 120, y: 80 + Math.random() * 360,
        vx: -700 - Math.random() * 300, vy: 0,
        life: 0, maxLife: 0.45,
        size: 30 + Math.random() * 50, color: 'rgba(255,255,255,0.7)',
        rot: 0, vr: 0
      });
    }
  };

  Particles.prototype.popup = function (x, y, text, color) {
    this.texts.push({ x: x, y: y, text: text, color: color || '#ffca28', life: 0, maxLife: 1.1 });
  };

  Particles.prototype.shake = function (mag) {
    if (mag > this.shakeMag) this.shakeMag = mag;
  };

  Particles.prototype.offset = function () {
    var m = this.shakeMag;
    return { x: (Math.random() - 0.5) * m, y: (Math.random() - 0.5) * m };
  };

  Particles.prototype.update = function (dt) {
    var i, b, t;
    for (i = this.bits.length - 1; i >= 0; i--) {
      b = this.bits[i];
      b.life += dt;
      if (b.life >= b.maxLife) { this.bits.splice(i, 1); continue; }
      if (b.kind === 'feather') b.vy += 500 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.rot += b.vr * dt;
    }
    for (i = this.texts.length - 1; i >= 0; i--) {
      t = this.texts[i];
      t.life += dt;
      t.y -= 42 * dt;
      if (t.life >= t.maxLife) this.texts.splice(i, 1);
    }
    this.shakeMag = Math.max(0, this.shakeMag - dt * 26);
  };

  Particles.prototype.draw = function (ctx) {
    var i, b, t, a;
    for (i = 0; i < this.bits.length; i++) {
      b = this.bits[i];
      a = 1 - b.life / b.maxLife;
      ctx.save();
      ctx.globalAlpha = a;
      if (b.kind === 'feather') {
        ctx.translate(b.x, b.y);
        ctx.rotate(b.rot);
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, b.size, b.size * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (b.kind === 'dust') {
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.size * (1 + b.life), 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.strokeStyle = b.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(b.x, b.y);
        ctx.lineTo(b.x + b.size, b.y);
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.save();
    ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    for (i = 0; i < this.texts.length; i++) {
      t = this.texts[i];
      a = 1 - t.life / t.maxLife;
      ctx.globalAlpha = a;
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.restore();
  };

  window.Particles = Particles;
})();
