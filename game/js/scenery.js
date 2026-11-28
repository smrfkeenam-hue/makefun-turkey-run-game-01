/* Turkey Run v2 — scenery: the autumn sky, farmhouse, barn, kitchen, and
   the woods at dusk, where fireflies come out. */
(function () {
  'use strict';

  var GROUND_Y = 460;

  function drawSky(ctx, stageIndex, t) {
    var g = ctx.createLinearGradient(0, 0, 0, 460);
    if (stageIndex === 2) {
      // Kitchen: warm indoor glow instead of sky.
      g.addColorStop(0, '#8d6e63');
      g.addColorStop(1, '#d7ccc8');
    } else if (stageIndex === 3) {
      // The woods at dusk: purple-orange sunset fading to night.
      g.addColorStop(0, '#4a2b5e');
      g.addColorStop(0.5, '#b35a3c');
      g.addColorStop(1, '#f6c453');
    } else {
      g.addColorStop(0, '#ff9a3c');
      g.addColorStop(0.55, '#f6c453');
      g.addColorStop(1, '#ffe3a3');
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 960, 460);

    if (stageIndex === 2) return;

    if (stageIndex === 3) {
      // A pale moon rising over the woods.
      ctx.fillStyle = '#fffde7';
      ctx.beginPath();
      ctx.arc(820, 80, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 253, 231, 0.3)';
      ctx.beginPath();
      ctx.arc(820, 80, 50, 0, Math.PI * 2);
      ctx.fill();
      return;
    }

    // Low autumn sun.
    ctx.fillStyle = '#fff176';
    ctx.beginPath();
    ctx.arc(820, 90, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 241, 118, 0.35)';
    ctx.beginPath();
    ctx.arc(820, 90, 62, 0, Math.PI * 2);
    ctx.fill();
    // Drifting clouds.
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (var i = 0; i < 3; i++) {
      var cx = ((t * 8 + i * 380) % 1150) - 100;
      ctx.beginPath();
      ctx.ellipse(cx, 70 + i * 42, 60, 18, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 40, 76 + i * 42, 44, 14, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawHills(ctx, stageIndex, scroll) {
    ctx.save();
    if (stageIndex === 2) {
      // Kitchen wall: checker tiles and a window.
      for (var y = 0; y < 460; y += 46) {
        for (var x = 0; x < 960; x += 46) {
          ctx.fillStyle = ((x + y) / 46) % 2 === 0 ? '#d7ccc8' : '#bcaaa4';
          ctx.fillRect(x, y, 46, 46);
        }
      }
      ctx.fillStyle = '#90caf9';
      ctx.fillRect(80, 60, 150, 130);
      ctx.strokeStyle = '#5d4037';
      ctx.lineWidth = 6;
      ctx.strokeRect(80, 60, 150, 130);
      ctx.beginPath();
      ctx.moveTo(155, 60); ctx.lineTo(155, 190);
      ctx.moveTo(80, 125); ctx.lineTo(230, 125);
      ctx.stroke();
    } else if (stageIndex === 3) {
      // Dusk hills, dark and quiet.
      ctx.fillStyle = '#3e2a4d';
      ctx.beginPath();
      ctx.moveTo(0, 400);
      for (var x = 0; x <= 960; x += 60) {
        ctx.lineTo(x, 380 + Math.sin((x + scroll * 0.3) / 160) * 22);
      }
      ctx.lineTo(960, 460);
      ctx.lineTo(0, 460);
      ctx.closePath();
      ctx.fill();
    } else {
      // Rolling hills and a distant tree line.
      ctx.fillStyle = '#a1887f';
      ctx.beginPath();
      ctx.moveTo(0, 400);
      for (var x = 0; x <= 960; x += 60) {
        ctx.lineTo(x, 380 + Math.sin((x + scroll * 0.3) / 160) * 22);
      }
      ctx.lineTo(960, 460);
      ctx.lineTo(0, 460);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#6d4c41';
      for (var i = 0; i < 7; i++) {
        var tx = ((i * 173 - scroll * 0.15) % 1100 + 1100) % 1100 - 70;
        ctx.beginPath();
        ctx.arc(tx, 372, 26, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(tx - 4, 372, 8, 40);
      }
    }
    ctx.restore();
  }

  function drawBuildings(ctx, stageIndex, scroll) {
    ctx.save();
    if (stageIndex === 0) {
      // Red farmhouse with a pumpkin patch.
      var fx = 700 - (scroll * 0.5 % 1400);
      ctx.fillStyle = '#b71c1c';
      ctx.fillRect(fx, 300, 190, 130);
      ctx.fillStyle = '#7f0000';
      ctx.beginPath();
      ctx.moveTo(fx - 14, 302);
      ctx.lineTo(fx + 95, 238);
      ctx.lineTo(fx + 204, 302);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffeb3b';
      ctx.fillRect(fx + 30, 340, 34, 34);
      ctx.fillRect(fx + 120, 340, 34, 34);
      ctx.fillStyle = '#5d4037';
      ctx.fillRect(fx + 80, 370, 34, 60);
      ctx.fillStyle = '#e67e22';
      ctx.beginPath();
      ctx.arc(fx + 220, 428, 16, 0, Math.PI * 2);
      ctx.arc(fx + 250, 432, 12, 0, Math.PI * 2);
      ctx.fill();
    } else if (stageIndex === 1) {
      // Big barn with the classic X doors.
      var bx = 620 - (scroll * 0.5 % 1300);
      ctx.fillStyle = '#8d2f23';
      ctx.fillRect(bx, 260, 230, 170);
      ctx.fillStyle = '#6d1f16';
      ctx.beginPath();
      ctx.moveTo(bx - 16, 262);
      ctx.lineTo(bx + 115, 190);
      ctx.lineTo(bx + 246, 262);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#ffd54f';
      ctx.lineWidth = 5;
      ctx.strokeRect(bx + 70, 320, 90, 110);
      ctx.beginPath();
      ctx.moveTo(bx + 70, 320); ctx.lineTo(bx + 160, 430);
      ctx.moveTo(bx + 160, 320); ctx.lineTo(bx + 70, 430);
      ctx.stroke();
      ctx.fillStyle = '#ffeb3b';
      ctx.fillRect(bx + 30, 290, 30, 30);
    } else if (stageIndex === 3) {
      // The woods: tall pines, darker now, and the freedom line.
      for (var i = 0; i < 9; i++) {
        var px = ((i * 137 - scroll * 0.6) % 1100 + 1100) % 1100 - 70;
        ctx.fillStyle = '#1b3a24';
        ctx.beginPath();
        ctx.moveTo(px, 180);
        ctx.lineTo(px - 34, 330);
        ctx.lineTo(px + 34, 330);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(px, 250);
        ctx.lineTo(px - 42, 400);
        ctx.lineTo(px + 42, 400);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#3e2723';
        ctx.fillRect(px - 7, 400, 14, 34);
      }
    }
    ctx.restore();
  }

  function drawGround(ctx, stageIndex) {
    ctx.save();
    if (stageIndex === 2) {
      ctx.fillStyle = '#a1887f';
      ctx.fillRect(0, GROUND_Y, 960, 80);
      ctx.fillStyle = '#8d6e63';
      for (var x = 0; x < 960; x += 60) {
        ctx.fillRect(x, GROUND_Y + 34, 60, 4);
      }
    } else if (stageIndex === 3) {
      // Dusk forest floor.
      ctx.fillStyle = '#4e342e';
      ctx.fillRect(0, GROUND_Y, 960, 80);
      ctx.fillStyle = '#6d4c41';
      ctx.fillRect(0, GROUND_Y, 960, 8);
    } else {
      ctx.fillStyle = '#8d5a2b';
      ctx.fillRect(0, GROUND_Y, 960, 80);
      ctx.fillStyle = '#a9713a';
      ctx.fillRect(0, GROUND_Y, 960, 8);
      // Grass tufts on the ground.
      ctx.fillStyle = '#7cb342';
      for (var i = 0; i < 24; i++) {
        var gx = (i * 97 + 31) % 960;
        ctx.beginPath();
        ctx.moveTo(gx, GROUND_Y + 12);
        ctx.lineTo(gx + 5, GROUND_Y + 2);
        ctx.lineTo(gx + 10, GROUND_Y + 12);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawStageBanner(ctx, stageName) {
    ctx.save();
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(43, 26, 16, 0.75)';
    var w = ctx.measureText(stageName).width + 36;
    ctx.fillRect(480 - w / 2, 8, w, 30);
    ctx.fillStyle = '#ffb347';
    ctx.fillText(stageName, 480, 30);
    ctx.restore();
  }

  window.Scenery = {
    drawSky: drawSky,
    drawHills: drawHills,
    drawBuildings: drawBuildings,
    drawGround: drawGround,
    drawStageBanner: drawStageBanner
  };
})();
