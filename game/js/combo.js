/* Turkey Run v2 — combo chain, near-miss bonuses, medals and unlockable
   turkey skins. This is the reason to run again. */
(function () {
  'use strict';

  var MEDAL_RANK = { '': 0, BRONZE: 1, SILVER: 2, GOLD: 3, PLATINUM: 4 };

  var SKINS = [
    { id: 'classic', name: 'Classic Tom', need: 0, hint: 'The original runaway.' },
    { id: 'pilgrim', name: 'Pilgrim Tom', need: 400, hint: 'Best 400 m to unlock.' },
    { id: 'chef', name: 'Chef Tom', need: 650, hint: 'Best 650 m to unlock.' },
    { id: 'golden', name: 'Golden Tom', need: 'escape', hint: 'Escape once to unlock.' }
  ];

  function load(key, fallback) {
    try {
      var v = localStorage.getItem(key);
      return v === null ? fallback : v;
    } catch (e) { return fallback; }
  }

  function save(key, value) {
    try { localStorage.setItem(key, value); } catch (e) { /* storage blocked; the game plays on */ }
  }

  function Progression() {
    this.best = parseInt(load('turkeyRunBest', '0'), 10) || 0;
    this.escaped = load('turkeyRunEscaped', '0') === '1';
    this.skin = load('turkeyRunSkin', 'classic');
    this.bestMedal = load('turkeyRunMedal', '');
    if (!this.skinUnlocked(this.skin)) this.skin = 'classic';
  }

  Progression.prototype.medalFor = function (distance, escaped) {
    if (escaped) return 'PLATINUM';
    if (distance >= 900) return 'GOLD';
    if (distance >= 650) return 'SILVER';
    if (distance >= 400) return 'BRONZE';
    return '';
  };

  Progression.prototype.skinUnlocked = function (skinId) {
    var i, s;
    for (i = 0; i < SKINS.length; i++) {
      s = SKINS[i];
      if (s.id !== skinId) continue;
      if (s.need === 'escape') return this.escaped;
      return this.best >= s.need;
    }
    return false;
  };

  Progression.prototype.cycleSkin = function () {
    var i, next;
    for (i = 0; i < SKINS.length; i++) {
      if (SKINS[i].id === this.skin) {
        next = SKINS[(i + 1) % SKINS.length];
        if (this.skinUnlocked(next.id)) { this.skin = next.id; save('turkeyRunSkin', this.skin); }
        return this.skin;
      }
    }
    return this.skin;
  };

  // Record a finished run. Returns what changed, so the end screen can
  // celebrate it: a new best, the medal earned, and any skin just unlocked.
  Progression.prototype.recordRun = function (distance, escaped) {
    var before = { best: this.best, escaped: this.escaped };
    var medal = this.medalFor(distance, escaped);
    var newBest = distance > this.best;
    var newSkin = null;
    var i;
    if (newBest) this.best = Math.floor(distance);
    if (escaped) this.escaped = true;
    if (MEDAL_RANK[medal] > MEDAL_RANK[this.bestMedal]) this.bestMedal = medal;
    for (i = 0; i < SKINS.length; i++) {
      if (SKINS[i].id === 'classic') continue;
      if (!this.skinUnlockedBefore(SKINS[i], before) && this.skinUnlocked(SKINS[i].id)) {
        newSkin = SKINS[i].id;
        break;
      }
    }
    save('turkeyRunBest', String(this.best));
    save('turkeyRunEscaped', this.escaped ? '1' : '0');
    save('turkeyRunMedal', this.bestMedal);
    return { newBest: newBest, medal: medal, newSkin: newSkin };
  };

  Progression.prototype.skinUnlockedBefore = function (skin, before) {
    if (skin.need === 'escape') return before.escaped;
    return before.best >= skin.need;
  };

  // A chain of corn pickups and near misses without taking a hit. Every six
  // links raises the score multiplier, up to x4. One hit breaks the chain.
  function ComboChain() {
    this.count = 0;
    this.bestChain = 0;
  }

  ComboChain.prototype.multiplier = function () {
    return Math.min(4, 1 + Math.floor(this.count / 6));
  };

  ComboChain.prototype.pickup = function (golden) {
    this.count += golden ? 2 : 1;
    if (this.count > this.bestChain) this.bestChain = this.count;
    return (golden ? 50 : 10) * this.multiplier();
  };

  ComboChain.prototype.nearMiss = function () {
    this.count += 2;
    if (this.count > this.bestChain) this.bestChain = this.count;
    return 25 * this.multiplier();
  };

  ComboChain.prototype.breakChain = function () {
    this.count = 0;
  };

  ComboChain.prototype.reset = function () {
    this.count = 0;
    this.bestChain = 0;
  };

  window.Progression = Progression;
  window.ComboChain = ComboChain;
  window.TURKEY_SKINS = SKINS;
})();
