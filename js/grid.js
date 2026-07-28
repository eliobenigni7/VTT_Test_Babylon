// grid.js — BoxIt: parchment texture with ink grid, paper fog-of-war (veil), compass rose, snap
VTT.Grid = (function () {
  var Grid = {};

  // ---- Parchment + ink grid texture ----
  Grid.createGridTexture = function (scene, n, cell) {
    var res = 1024;
    var tex = new BABYLON.DynamicTexture("gridTex", res, scene, false);
    var ctx = tex.getContext();

    // Base parchment: warm cream gradient with fibrous texture
    var baseGrad = ctx.createRadialGradient(res / 2, res / 2, res * 0.1, res / 2, res / 2, res * 0.75);
    baseGrad.addColorStop(0, "#ede0c4");
    baseGrad.addColorStop(0.5, "#e0d0b0");
    baseGrad.addColorStop(1, "#c8b890");
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, res, res);

    // Paper fibers — subtle horizontal lines (paper grain)
    ctx.strokeStyle = "rgba(180,165,130,0.08)";
    ctx.lineWidth = 0.5;
    for (var f = 0; f < 200; f++) {
      var fy = Math.random() * res;
      ctx.beginPath();
      ctx.moveTo(0, fy);
      // Wavy line
      var fx = 0;
      while (fx < res) {
        fx += 20 + Math.random() * 30;
        ctx.lineTo(fx, fy + (Math.random() - 0.5) * 2);
      }
      ctx.stroke();
    }

    // Aged spots — small irregular blotches
    for (var s = 0; s < 30; s++) {
      var sx = Math.random() * res;
      var sy = Math.random() * res;
      var sr = 5 + Math.random() * 25;
      var sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, sr);
      sg.addColorStop(0, "rgba(160,130,80,0.12)");
      sg.addColorStop(1, "rgba(160,130,80,0)");
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }

    // Edge darkening (parchment border aging)
    var edgeGrad = ctx.createLinearGradient(0, 0, 0, res);
    edgeGrad.addColorStop(0, "rgba(120,100,70,0.18)");
    edgeGrad.addColorStop(0.08, "rgba(120,100,70,0)");
    edgeGrad.addColorStop(0.92, "rgba(120,100,70,0)");
    edgeGrad.addColorStop(1, "rgba(120,100,70,0.22)");
    ctx.fillStyle = edgeGrad;
    ctx.fillRect(0, 0, res, res);
    var edgeGrad2 = ctx.createLinearGradient(0, 0, res, 0);
    edgeGrad2.addColorStop(0, "rgba(120,100,70,0.18)");
    edgeGrad2.addColorStop(0.08, "rgba(120,100,70,0)");
    edgeGrad2.addColorStop(0.92, "rgba(120,100,70,0)");
    edgeGrad2.addColorStop(1, "rgba(120,100,70,0.22)");
    ctx.fillStyle = edgeGrad2;
    ctx.fillRect(0, 0, res, res);

    // ---- Ink grid lines (hand-drawn, slightly imperfect) ----
    var step = res / n;
    ctx.strokeStyle = "rgba(58,42,28,0.55)";
    ctx.lineWidth = 1.2;
    ctx.lineCap = "round";
    for (var gx = 0; gx <= n; gx++) {
      var x = gx * step;
      ctx.beginPath();
      // Slightly wavy hand-drawn line
      for (var y = 0; y <= res; y += 8) {
        var wobble = Math.sin(y * 0.05 + gx) * 0.6;
        if (y === 0) ctx.moveTo(x + wobble, y);
        else ctx.lineTo(x + wobble, y);
      }
      ctx.stroke();
    }
    for (var gy = 0; gy <= n; gy++) {
      var y2 = gy * step;
      ctx.beginPath();
      for (var x2 = 0; x2 <= res; x2 += 8) {
        var wobble2 = Math.sin(x2 * 0.05 + gy) * 0.6;
        if (x2 === 0) ctx.moveTo(x2, y2 + wobble2);
        else ctx.lineTo(x2, y2 + wobble2);
      }
      ctx.stroke();
    }

    // Grid intersection dots (small ink dots at each crossing)
    ctx.fillStyle = "rgba(58,42,28,0.4)";
    for (var dx = 0; dx <= n; dx++) {
      for (var dy = 0; dy <= n; dy++) {
        ctx.beginPath();
        ctx.arc(dx * step, dy * step, 1.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    tex.update();
    return tex;
  };

  // ---- Fog of war: parchment veil (unexplored = aged paper, explored = transparent) ----
  Grid.createFogTexture = function (scene, n, cell) {
    var res = 1024;
    var tex = new BABYLON.DynamicTexture("fogTex", res, scene, false);
    tex.hasAlpha = true;
    var ctx = tex.getContext();
    var revealed = [];
    for (var y = 0; y < n; y++) revealed.push(new Array(n).fill(false));
    var step = res / n;

    function redraw() {
      ctx.clearRect(0, 0, res, res);
      // Base: aged parchment veil (slightly darker than the map)
      ctx.fillStyle = "rgba(160,140,100,0.7)";
      ctx.fillRect(0, 0, res, res);
      // Fiber texture on veil
      ctx.strokeStyle = "rgba(140,120,90,0.15)";
      ctx.lineWidth = 0.5;
      for (var f = 0; f < 80; f++) {
        var fy = Math.random() * res;
        ctx.beginPath();
        ctx.moveTo(0, fy);
        var fx = 0;
        while (fx < res) {
          fx += 30 + Math.random() * 40;
          ctx.lineTo(fx, fy + (Math.random() - 0.5) * 2);
        }
        ctx.stroke();
      }
      // Cut holes for revealed cells (soft circular cutout)
      for (var yy = 0; yy < n; yy++) {
        for (var xx = 0; xx < n; xx++) {
          if (revealed[yy][xx]) {
            var cx = xx * step + step / 2;
            var cy = yy * step + step / 2;
            var g = ctx.createRadialGradient(cx, cy, 0, cx, cy, step * 0.7);
            g.addColorStop(0, "rgba(0,0,0,1)");
            g.addColorStop(0.65, "rgba(0,0,0,0.92)");
            g.addColorStop(1, "rgba(0,0,0,0)");
            ctx.save();
            ctx.globalCompositeOperation = "destination-out";
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(cx, cy, step * 0.7, 0, Math.PI * 2);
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
              if (gx + dx >= 0 && gx + dx < n && gy + dy >= 0 && gy + dy < n) {
                revealed[gy + dy][gx + dx] = true;
              }
            }
          }
        redraw();
      },
    };
  };

  // ---- Compass rose texture (ink on transparent) ----
  Grid.makeCompassTexture = function (scene) {
    var res = 512;
    var tex = new BABYLON.DynamicTexture("compassTex", res, scene, false);
    tex.hasAlpha = true;
    var ctx = tex.getContext();
    ctx.clearRect(0, 0, res, res);
    var cx = res / 2, cy = res / 2;
    var ink = "rgba(58,42,28,0.7)";

    // Outer circle
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, res * 0.4, 0, Math.PI * 2);
    ctx.stroke();
    // Inner circle
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, res * 0.32, 0, Math.PI * 2);
    ctx.stroke();

    // 8-point star
    ctx.fillStyle = ink;
    var r1 = res * 0.38;
    var r2 = res * 0.12;
    for (var i = 0; i < 4; i++) {
      var ang = (i * Math.PI) / 2;
      var ang2 = ang + Math.PI / 4;
      // Long point
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
      ctx.lineTo(cx + Math.cos(ang2) * r2, cy + Math.sin(ang2) * r2);
      ctx.lineTo(cx + Math.cos(ang + Math.PI) * r1, cy + Math.sin(ang + Math.PI) * r1);
      ctx.lineTo(cx + Math.cos(ang2 + Math.PI) * r2, cy + Math.sin(ang2 + Math.PI) * r2);
      ctx.closePath();
      ctx.fill();
    }

    // N, E, S, W labels
    ctx.fillStyle = "rgba(58,42,28,0.8)";
    ctx.font = "bold 28px Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("N", cx, cy - res * 0.44);
    ctx.fillText("E", cx + res * 0.44, cy);
    ctx.fillText("S", cx, cy + res * 0.44);
    ctx.fillText("W", cx - res * 0.44, cy);

    tex.update();
    return tex;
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
      z: gy * cell - halfMap + cell /2,
      gx: gx,
      gy: gy,
    };
  };

  return Grid;
})();