// grid.js — procedural grid texture, fog-of-war texture, dot texture, snap helper
VTT.Grid = (function () {
  var Grid = {};

  // ---- Small soft dot texture for particles / torch glow ----
  Grid.makeDotTexture = function (scene) {
    var tex = new BABYLON.DynamicTexture("dotTex", 64, scene, false);
    var ctx = tex.getContext();
    var grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, "rgba(255,255,255,1)");
    grad.addColorStop(0.4, "rgba(255,240,200,0.5)");
    grad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
    tex.hasAlpha = true;
    tex.update();
    return tex;
  };

  // ---- Procedural grid + stone texture for the ground ----
  Grid.createGridTexture = function (scene, n, cell) {
    var res = 1024;
    var tex = new BABYLON.DynamicTexture("gridTex", res, scene, false);
    var ctx = tex.getContext();

    // Base stone gradient
    var baseGrad = ctx.createRadialGradient(res / 2, res / 2, 0, res / 2, res / 2, res * 0.7);
    baseGrad.addColorStop(0, "#3a342a");
    baseGrad.addColorStop(0.5, "#2e2820");
    baseGrad.addColorStop(1, "#1e1812");
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, res, res);

    // Stone noise speckle
    for (var i = 0; i < 8000; i++) {
      var x = Math.random() * res;
      var y = Math.random() * res;
      var v = Math.random();
      ctx.fillStyle = "rgba(" + (40 + v * 30) + "," + (36 + v * 28) + "," + (28 + v * 22) + ",0.4)";
      ctx.fillRect(x, y, 2, 2);
    }

    // Cracks (random short lines)
    ctx.strokeStyle = "rgba(15,12,8,0.35)";
    ctx.lineWidth = 1;
    for (var c = 0; c < 60; c++) {
      ctx.beginPath();
      var cx = Math.random() * res;
      var cy = Math.random() * res;
      ctx.moveTo(cx, cy);
      var len = 20 + Math.random() * 60;
      var ang = Math.random() * Math.PI * 2;
      ctx.lineTo(cx + Math.cos(ang) * len, cy + Math.sin(ang) * len);
      ctx.stroke();
    }

    // Grid lines
    var step = res / n;
    ctx.strokeStyle = "rgba(190,170,110,0.25)";
    ctx.lineWidth = 1.5;
    for (var gx = 0; gx <= n; gx++) {
      ctx.beginPath();
      ctx.moveTo(gx * step, 0);
      ctx.lineTo(gx * step, res);
      ctx.stroke();
    }
    for (var gy = 0; gy <= n; gy++) {
      ctx.beginPath();
      ctx.moveTo(0, gy * step);
      ctx.lineTo(res, gy * step);
      ctx.stroke();
    }

    // Stronger diagonal crosshair at center cell
    ctx.strokeStyle = "rgba(220,190,120,0.15)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(res, res);
    ctx.moveTo(res, 0); ctx.lineTo(0, res);
    ctx.stroke();

    tex.update();
    return tex;
  };

  // ---- Fog of war texture (alpha overlay: black = hidden, transparent = visible) ----
  // We track a boolean grid of revealed cells and redraw.
  Grid.createFogTexture = function (scene, n, cell) {
    var res = 1024;
    var tex = new BABYLON.DynamicTexture("fogTex", res, scene, false);
    tex.hasAlpha = true;
    var ctx = tex.getContext();
    var revealed = []; // [y][x] = true if visible
    for (var y = 0; y < n; y++) {
      revealed.push(new Array(n).fill(false));
    }
    var step = res / n;

    function redraw() {
      // Fill everything dark
      ctx.clearRect(0, 0, res, res);
      ctx.fillStyle = "rgba(2,2,6,0.82)";
      ctx.fillRect(0, 0, res, res);

      // Cut holes for revealed cells (radial gradient for soft edge)
      for (var yy = 0; yy < n; yy++) {
        for (var xx = 0; xx < n; xx++) {
          if (revealed[yy][xx]) {
            var cx = xx * step + step / 2;
            var cy = yy * step + step / 2;
            var g = ctx.createRadialGradient(cx, cy, 0, cx, cy, step * 0.75);
            g.addColorStop(0, "rgba(0,0,0,1)");
            g.addColorStop(0.7, "rgba(0,0,0,0.95)");
            g.addColorStop(1, "rgba(0,0,0,0)");
            ctx.save();
            ctx.globalCompositeOperation = "destination-out";
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(cx, cy, step * 0.75, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        }
      }
      tex.update();
    }

    redraw();

    return {
      texture: tex,
      reveal: function (gx, gy) {
        if (gx >= 0 && gx < n && gy >= 0 && gy < n && !revealed[gy][gx]) {
          revealed[gy][gx] = true;
          redraw();
        }
      },
      revealAll: function () {
        for (var y2 = 0; y2 < n; y2++)
          for (var x2 = 0; x2 < n; x2++) revealed[y2][x2] = true;
        redraw();
      },
      hideAll: function () {
        for (var y3 = 0; y3 < n; y3++)
          for (var x3 = 0; x3 < n; x3++) revealed[y3][x3] = false;
        redraw();
      },
      revealCircle: function (gx, gy, radius) {
        for (var dy = -radius; dy <= radius; dy++)
          for (var dx = -radius; dx <= radius; dx++) {
            if (dx * dx + dy * dy <= radius * radius + 1) {
              Grid._revealSafe(revealed, n, gx + dx, gy + dy);
            }
          }
        redraw();
      },
    };
  };

  Grid._revealSafe = function (revealed, n, x, y) {
    if (x >= 0 && x < n && y >= 0 && y < n) revealed[y][x] = true;
  };

  // ---- Snap a world position to nearest grid cell center ----
  Grid.snapToGrid = function (pos, cell, n) {
    var halfMap = (cell * n) / 2;
    var gx = Math.round((pos.x + halfMap) / cell - 0.5);
    var gy = Math.round((pos.z + halfMap) / cell - 0.5);
    gx = Math.max(0, Math.min(n - 1, gx));
    gy = Math.max(0, Math.min(n - 1, gy));
    return {
      x: gx * cell - halfMap + cell / 2,
      z: gy * cell - halfMap + cell / 2,
      gx: gx,
      gy: gy,
    };
  };

  return Grid;
})();