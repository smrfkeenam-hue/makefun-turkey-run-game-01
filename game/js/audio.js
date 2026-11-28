/* Turkey Run v2 — sound effects, all synthesized with WebAudio. No audio files. */
(function () {
  'use strict';

  var ctx = null;
  var enabled = true;

  function ensureContext() {
    if (!ctx) {
      try {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (AC) ctx = new AC();
      } catch (e) { ctx = null; }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function blip(freqStart, freqEnd, duration, type, volume, delay) {
    if (!enabled) return;
    var ac = ensureContext();
    if (!ac) return;
    var t0 = ac.currentTime + (delay || 0);
    var osc = ac.createOscillator();
    var gain = ac.createGain();
    osc.type = type || 'square';
    osc.frequency.setValueAtTime(freqStart, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t0 + duration);
    gain.gain.setValueAtTime(volume || 0.12, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  function gobble() {
    // A turkey gobble: three fast descending chirps.
    blip(700, 320, 0.09, 'sawtooth', 0.10, 0);
    blip(620, 280, 0.09, 'sawtooth', 0.10, 0.10);
    blip(560, 240, 0.12, 'sawtooth', 0.10, 0.20);
  }

  window.TurkeySound = {
    unlock: ensureContext,
    toggle: function () { enabled = !enabled; return enabled; },
    isEnabled: function () { return enabled; },
    jump: function () { blip(300, 620, 0.14, 'square', 0.10); },
    pickup: function () { blip(880, 1320, 0.10, 'sine', 0.12); blip(1320, 1760, 0.10, 'sine', 0.08, 0.07); },
    golden: function () { blip(660, 660, 0.09, 'triangle', 0.12); blip(880, 880, 0.09, 'triangle', 0.12, 0.09); blip(1320, 1320, 0.16, 'triangle', 0.12, 0.18); },
    hit: function () { blip(220, 70, 0.25, 'sawtooth', 0.16); },
    alert: function () { blip(440, 440, 0.12, 'square', 0.12); blip(440, 440, 0.12, 'square', 0.12, 0.16); },
    hide: function () { blip(500, 240, 0.18, 'sine', 0.08); },
    caught: function () {
      // Sad trombone: four descending notes.
      blip(392, 392, 0.22, 'sawtooth', 0.13, 0);
      blip(370, 370, 0.22, 'sawtooth', 0.13, 0.24);
      blip(349, 349, 0.22, 'sawtooth', 0.13, 0.48);
      blip(311, 180, 0.55, 'sawtooth', 0.13, 0.72);
    },
    escaped: function () {
      gobble();
      blip(523, 523, 0.14, 'triangle', 0.12, 0.35);
      blip(659, 659, 0.14, 'triangle', 0.12, 0.49);
      blip(784, 784, 0.14, 'triangle', 0.12, 0.63);
      blip(1047, 1047, 0.30, 'triangle', 0.13, 0.77);
    },
    click: function () { blip(600, 600, 0.05, 'square', 0.07); },
    // v2 sounds.
    dash: function () {
      // A quick whoosh: a fast rising sweep.
      blip(180, 900, 0.16, 'sawtooth', 0.09);
      blip(120, 500, 0.14, 'triangle', 0.07, 0.03);
    },
    bark: function () {
      // Two sharp low barks.
      blip(220, 140, 0.08, 'square', 0.14);
      blip(200, 120, 0.10, 'square', 0.14, 0.12);
    },
    smash: function () {
      // A bale bursting apart: a crunch that drops fast.
      blip(320, 50, 0.22, 'sawtooth', 0.16);
      blip(160, 40, 0.18, 'square', 0.10, 0.05);
    },
    rumble: function () {
      // A rolling bale, low and grumbly.
      blip(70, 55, 0.4, 'sawtooth', 0.08);
    },
    comboDing: function (multiplier) {
      // Pitch climbs with the multiplier: x2, x3, x4 each ring higher.
      var base = 660 + (multiplier - 1) * 180;
      blip(base, base, 0.08, 'triangle', 0.12);
      blip(base * 1.25, base * 1.25, 0.12, 'triangle', 0.12, 0.08);
    },
    potThud: function () {
      blip(140, 50, 0.2, 'sine', 0.16);
      blip(90, 40, 0.15, 'square', 0.08, 0.04);
    },
    medal: function () {
      // A tiny fanfare for medals and skin unlocks.
      blip(523, 523, 0.12, 'triangle', 0.12, 0);
      blip(659, 659, 0.12, 'triangle', 0.12, 0.12);
      blip(784, 784, 0.12, 'triangle', 0.12, 0.24);
      blip(1047, 1047, 0.28, 'triangle', 0.13, 0.36);
    }
  };
})();
