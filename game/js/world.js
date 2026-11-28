/* Turkey Run v2 — the world: stages, obstacles, corn, haystacks, spawning,
   collisions, and near-miss detection for the combo chain. */
(function () {
  'use strict';

  var GROUND_Y = 460;

  // Stages: the run gets harder from farmyard to kitchen, then the woods
  // at dusk. v2 tightens the gaps and quickens the pace a touch.
  var STAGES = [
    { name: 'FARMYARD', from: 0,   to: 300, speed: 230, gap: 330,
      obstacles: ['fence', 'pumpkin'] },
    { name: 'THE BARN', from: 300, to: 600, speed: 275, gap: 295,
      obstacles: ['crate', 'pitchfork', 'fence'] },
    { name: 'THE KITCHEN', from: 600, to: 900, speed: 320, gap: 260,
      obstacles: ['oven', 'knife', 'pot'] },
    { name: 'THE WOODS', from: 900, to: 1000, speed: 345, gap: 310,
      obstacles: ['log', 'bush'] }
  ];

  function World() {
    this.distance = 0;      // metres run
    this.obstacles = [];    // {x, w, h, type, passed, nearChecked}
    this.corns = [];        // {x, y, golden, taken}
    this.haystacks = [];    // {x, w, h, checked}
    this.spawnX = 1000;     // next spawn position ahead
    this.leaves = [];       // falling autumn leaves (pure decoration)
    for (var i = 0; i < 26; i++) {
      this.leaves.push({ x: Math.random() * 960, y: Math.random() * 540,
        s: 3 + Math.random() * 4, v: 12 + Math.random() * 20,
        drift: Math.random() * 20, ph: Math.random() * 6.28 });
    }
    this.fireflies = [];    // dusk woods fireflies
    for (var j = 0; j < 18; j++) {
      this.fireflies.push({ x: Math.random() * 960, y: 60 + Math.random() * 320,
        ph: Math.random() * 6.28, s: 2 + Math.random() * 2 });
    }
  }

  World.prototype.reset = function () {
    this.distance = 0;
    this.obstacles = [];
    this.corns = [];
    this.haystacks = [];
    this.spawnX = 1000;
  };

  World.prototype.stageIndex = function () {
    for (var i = 0; i < STAGES.length; i++) {
      if (this.distance < STAGES[i].to) return i;
    }
    return STAGES.length - 1;
  };

  World.prototype.stage = function () { return STAGES[this.stageIndex()]; };

  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

  World.prototype.spawnAhead = function () {
    var st = this.stage();
    var x = this.spawnX;
    var roll = Math.random();
    if (roll < 0.30) {
      // Haystack: a hiding spot (and a breather).
      this.haystacks.push({ x: x, w: 74, h: 62, checked: false });
    } else if (roll < 0.42) {
      // A row of corn to collect.
      var baseY = GROUND_Y - 40 - Math.floor(Math.random() * 70);
      for (var c = 0; c < 4; c++) {
        this.corns.push({ x: x + c * 34, y: baseY, golden: false, taken: false });
      }
      if (Math.random() < 0.3) {
        this.corns.push({ x: x + 150, y: GROUND_Y - 130, golden: true, taken: false });
      }
    } else {
      // An obstacle to jump.
      var type = pick(st.obstacles);
      var dims = { fence: [34, 62], pumpkin: [44, 34], crate: [46, 52],
        pitchfork: [30, 70], oven: [64, 78], knife: [26, 76],
        pot: [48, 40], log: [58, 30], bush: [52, 44] }[type];
      this.obstacles.push({ x: x, w: dims[0], h: dims[1], type: type,
        passed: false, nearChecked: false });
    }
    this.spawnX = x + st.gap + Math.random() * 160;
  };

  World.prototype.update = function (dt, speed) {
    var dx = speed * dt;
    this.distance += dx / 12; // 12 px = 1 metre
    var i;
    for (i = this.obstacles.length - 1; i >= 0; i--) {
      this.obstacles[i].x -= dx;
      if (this.obstacles[i].x < -120) this.obstacles.splice(i, 1);
    }
    for (i = this.corns.length - 1; i >= 0; i--) {
      this.corns[i].x -= dx;
      if (this.corns[i].x < -40) this.corns.splice(i, 1);
    }
    for (i = this.haystacks.length - 1; i >= 0; i--) {
      this.haystacks[i].x -= dx;
      if (this.haystacks[i].x < -120) this.haystacks.splice(i, 1);
    }
    this.spawnX -= dx;
    while (this.spawnX < 1000) this.spawnAhead();
    for (i = 0; i < this.leaves.length; i++) {
      var lf = this.leaves[i];
      lf.y += lf.v * dt;
      lf.x += Math.sin(lf.ph + lf.y / 40) * lf.drift * dt;
      if (lf.y > 545) { lf.y = -8; lf.x = Math.random() * 960; }
    }
    for (i = 0; i < this.fireflies.length; i++) {
      var ff = this.fireflies[i];
      ff.ph += dt * 1.5;
      ff.x += Math.sin(ff.ph) * 14 * dt;
      ff.y += Math.cos(ff.ph * 0.7) * 10 * dt;
    }
  };

  // Axis-aligned overlap between the turkey and an obstacle.
  World.prototype.hitObstacle = function (turkey, now) {
    if (turkey.isInvulnerable(now)) return null;
    for (var i = 0; i < this.obstacles.length; i++) {
      var o = this.obstacles[i];
      var oTop = GROUND_Y - o.h;
      if (turkey.right() > o.x + 6 && turkey.left() < o.x + o.w - 6 &&
          turkey.bottom() > oTop + 6 && turkey.top() < GROUND_Y) {
        return o;
      }
    }
    return null;
  };

  // v2: a near miss — the turkey sails over an obstacle with barely a
  // feather to spare. Feeds the combo chain and a "CLOSE!" popup.
  World.prototype.nearMisses = function (turkey) {
    var count = 0;
    for (var i = 0; i < this.obstacles.length; i++) {
      var o = this.obstacles[i];
      if (o.nearChecked) continue;
      if (o.x + o.w < turkey.left()) {
        o.nearChecked = true;
        o.passed = true;
        if (!turkey.onGround && turkey.bottom() > GROUND_Y - o.h - 6 &&
            turkey.bottom() < GROUND_Y - o.h + 42) {
          count++;
        }
      }
    }
    return count;
  };

  World.prototype.nearHaystack = function (turkey) {
    for (var i = 0; i < this.haystacks.length; i++) {
      var hs = this.haystacks[i];
      if (!hs.checked && Math.abs((hs.x + hs.w / 2) - (turkey.x + turkey.w / 2)) < 60) return hs;
    }
    return null;
  };

  // Returns the pickups this frame: {n, golden} so the combo chain can
  // score them with its multiplier.
  World.prototype.collectCorn = function (turkey) {
    var found = { n: 0, golden: 0 };
    for (var i = 0; i < this.corns.length; i++) {
      var c = this.corns[i];
      if (c.taken) continue;
      if (turkey.right() > c.x - 14 && turkey.left() < c.x + 14 &&
          turkey.bottom() > c.y - 14 && turkey.top() < c.y + 14) {
        c.taken = true;
        found.n++;
        if (c.golden) found.golden++;
      }
    }
    return found;
  };

  // ---- drawing ----

  World.prototype.drawObstacle = function (ctx, o) {
    var top = GROUND_Y - o.h;
    ctx.save();
    if (o.type === 'fence') {
      ctx.fillStyle = '#8d5a2b';
      ctx.fillRect(o.x, top + 8, 6, o.h - 8);
      ctx.fillRect(o.x + o.w - 6, top + 8, 6, o.h - 8);
      ctx.fillStyle = '#a9713a';
      ctx.fillRect(o.x - 4, top, o.w + 8, 10);
      ctx.fillRect(o.x - 4, top + 26, o.w + 8, 10);
    } else if (o.type === 'pumpkin') {
      ctx.fillStyle = '#e67e22';
      ctx.beginPath();
      ctx.ellipse(o.x + o.w / 2, GROUND_Y - o.h / 2, o.w / 2, o.h / 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#d35400';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(o.x + o.w / 2 - 10, GROUND_Y - o.h + 4);
      ctx.quadraticCurveTo(o.x + o.w / 2, GROUND_Y - 4, o.x + o.w / 2 - 10, GROUND_Y - 2);
      ctx.moveTo(o.x + o.w / 2 + 10, GROUND_Y - o.h + 4);
      ctx.quadraticCurveTo(o.x + o.w / 2, GROUND_Y - 4, o.x + o.w / 2 + 10, GROUND_Y - 2);
      ctx.stroke();
      ctx.fillStyle = '#2e7d32';
      ctx.fillRect(o.x + o.w / 2 - 3, top - 6, 6, 8);
    } else if (o.type === 'crate') {
      ctx.fillStyle = '#a9713a';
      ctx.fillRect(o.x, top, o.w, o.h);
      ctx.strokeStyle = '#7a4a21';
      ctx.lineWidth = 3;
      ctx.strokeRect(o.x + 2, top + 2, o.w - 4, o.h - 4);
      ctx.beginPath();
      ctx.moveTo(o.x, top); ctx.lineTo(o.x + o.w, GROUND_Y);
      ctx.moveTo(o.x + o.w, top); ctx.lineTo(o.x, GROUND_Y);
      ctx.stroke();
    } else if (o.type === 'pitchfork') {
      ctx.strokeStyle = '#8d6e63';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(o.x + o.w / 2, GROUND_Y);
      ctx.lineTo(o.x + o.w / 2, top + 12);
      ctx.stroke();
      ctx.strokeStyle = '#b0bec5';
      ctx.lineWidth = 3;
      for (var t = -1; t <= 1; t++) {
        ctx.beginPath();
        ctx.moveTo(o.x + o.w / 2 + t * 8, top + 12);
        ctx.lineTo(o.x + o.w / 2 + t * 11, top);
        ctx.stroke();
      }
    } else if (o.type === 'oven') {
      // The dreaded oven: black iron box, open door glowing with heat.
      ctx.fillStyle = '#37474f';
      ctx.fillRect(o.x, top, o.w, o.h);
      ctx.fillStyle = '#ff5722';
      ctx.fillRect(o.x + 10, top + 26, o.w - 20, o.h - 34);
      ctx.fillStyle = '#ffcc80';
      ctx.fillRect(o.x + 14, top + 30, o.w - 28, o.h - 42);
      ctx.fillStyle = '#263238';
      ctx.fillRect(o.x + 4, top + 6, o.w - 8, 12);
      ctx.fillStyle = '#ff5252';
      ctx.beginPath();
      ctx.arc(o.x + 12, top + 12, 3, 0, Math.PI * 2);
      ctx.arc(o.x + o.w - 12, top + 12, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#eceff1';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('OVEN', o.x + o.w / 2, top - 6);
    } else if (o.type === 'knife') {
      // The carving knife, stuck blade-up in a chopping board.
      ctx.fillStyle = '#6d4c41';
      ctx.fillRect(o.x - 4, GROUND_Y - 14, o.w + 8, 14);
      ctx.fillStyle = '#cfd8dc';
      ctx.beginPath();
      ctx.moveTo(o.x + o.w / 2 - 6, top + 26);
      ctx.lineTo(o.x + o.w / 2 + 6, top + 26);
      ctx.lineTo(o.x + o.w / 2, top);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#4e342e';
      ctx.fillRect(o.x + o.w / 2 - 6, top + 26, 12, 26);
      ctx.fillStyle = '#eceff1';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('KNIFE!', o.x + o.w / 2, top - 6);
    } else if (o.type === 'pot') {
      ctx.fillStyle = '#455a64';
      ctx.beginPath();
      ctx.ellipse(o.x + o.w / 2, GROUND_Y - o.h / 2, o.w / 2, o.h / 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#78909c';
      ctx.beginPath();
      ctx.ellipse(o.x + o.w / 2, top + 6, o.w / 2 - 4, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (o.type === 'log') {
      ctx.fillStyle = '#6d4c41';
      ctx.beginPath();
      ctx.ellipse(o.x + o.w / 2, GROUND_Y - o.h / 2, o.w / 2, o.h / 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#a1887f';
      ctx.beginPath();
      ctx.ellipse(o.x + 8, GROUND_Y - o.h / 2, 7, o.h / 2 - 3, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (o.type === 'bush') {
      ctx.fillStyle = '#2e7d32';
      ctx.beginPath();
      ctx.arc(o.x + 14, GROUND_Y - 18, 16, 0, Math.PI * 2);
      ctx.arc(o.x + 30, GROUND_Y - 26, 18, 0, Math.PI * 2);
      ctx.arc(o.x + 44, GROUND_Y - 16, 14, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };

  World.prototype.drawHaystack = function (ctx, hs) {
    var top = GROUND_Y - hs.h;
    ctx.save();
    ctx.fillStyle = hs.checked ? '#c9a227' : '#e8b93b';
    ctx.beginPath();
    ctx.moveTo(hs.x, GROUND_Y);
    ctx.quadraticCurveTo(hs.x + hs.w / 2, top - 14, hs.x + hs.w, GROUND_Y);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#a67c00';
    ctx.lineWidth = 2;
    for (var i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(hs.x + hs.w / 2 + i * 12, top + 12);
      ctx.lineTo(hs.x + hs.w / 2 + i * 16, GROUND_Y - 6);
      ctx.stroke();
    }
    if (hs.checked) {
      ctx.fillStyle = '#5d4037';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('CHECKED', hs.x + hs.w / 2, top - 6);
    }
    ctx.restore();
  };

  World.prototype.drawCorn = function (ctx, c, now) {
    if (c.taken) return;
    ctx.save();
    var bobY = c.y + Math.sin(now / 240 + c.x / 30) * 3;
    if (c.golden) {
      ctx.fillStyle = '#ffd54f';
      ctx.strokeStyle = '#ff8f00';
      ctx.lineWidth = 2;
    } else {
      ctx.fillStyle = '#ffca28';
      ctx.strokeStyle = '#f57f17';
      ctx.lineWidth = 2;
    }
    ctx.beginPath();
    ctx.ellipse(c.x, bobY, 11, 14, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = c.golden ? '#ff8f00' : '#f57f17';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(c.x - 5, bobY - 6); ctx.lineTo(c.x - 5, bobY + 6);
    ctx.moveTo(c.x, bobY - 8); ctx.lineTo(c.x, bobY + 8);
    ctx.moveTo(c.x + 5, bobY - 6); ctx.lineTo(c.x + 5, bobY + 6);
    ctx.stroke();
    ctx.restore();
  };

  World.prototype.drawLeaves = function (ctx) {
    var colors = ['#e67e22', '#c0392b', '#f39c12', '#d35400'];
    for (var i = 0; i < this.leaves.length; i++) {
      var lf = this.leaves[i];
      ctx.fillStyle = colors[i % colors.length];
      ctx.save();
      ctx.translate(lf.x, lf.y);
      ctx.rotate(lf.ph + lf.y / 60);
      ctx.fillRect(-lf.s / 2, -lf.s / 2, lf.s, lf.s * 0.6);
      ctx.restore();
    }
  };

  // v2: fireflies drift over the woods at dusk.
  World.prototype.drawFireflies = function (ctx, now) {
    ctx.save();
    for (var i = 0; i < this.fireflies.length; i++) {
      var ff = this.fireflies[i];
      var glow = 0.45 + 0.55 * Math.sin(now / 300 + ff.ph * 2);
      ctx.fillStyle = 'rgba(255, 241, 118,' + glow.toFixed(2) + ')';
      ctx.beginPath();
      ctx.arc(ff.x, ff.y, ff.s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };

  window.World = World;
  window.STAGES = STAGES;
})();
