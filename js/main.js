// main.js — VTT entry point: engine, scene, camera, wire modules, initial tokens
(function initVTT() {
  // Run immediately if DOM is ready, otherwise wait
  function start() {
  var canvas = document.getElementById("renderCanvas");
  var engine = new BABYLON.Engine(canvas, true, {
    preserveDrawingBuffer: true, stencil: true, antialias: true,
  });

  var scene = new BABYLON.Scene(engine);
  scene.clearColor = new BABYLON.Color4(0.03, 0.025, 0.02, 1);

  var cfg = VTT.Config;
  var cell = cfg.grid.cellSize;
  var n = cfg.grid.cells;
  var mapSize = cell * n;

  // ---- Camera: ArcRotate (orbit, zoom, pan with right-click) ----
  var camera = new BABYLON.ArcRotateCamera(
    "camera",
    -Math.PI / 2.2,  // alpha (rotation around Y)
    Math.PI / 3.5,   // beta (tilt)
    mapSize * 1.1,   // radius
    new BABYLON.Vector3(0, 0, 0),
    scene
  );
  camera.attachControl(canvas, true);
  camera.lowerRadiusLimit = cell * 2;
  camera.upperRadiusLimit = mapSize * 3;
  camera.upperBetaLimit = Math.PI / 2.05; // keep camera above ground
  camera.lowerBetaLimit = 0.15;
  camera.wheelDeltaPercentage = 0.01;
  camera.pinchDeltaPercentage = 0.01;
  camera.panningSensibility = 1500;
  camera.minZ = 0.1;
  camera.fov = 0.85;

  // ---- Build environment (lights, shadows, ground, fog, post-processing) ----
  var envHandles = VTT.Environment.create(scene, cfg);

  // ---- Build GUI ----
  VTT.Gui.create(scene, cfg, envHandles);
  VTT.Token.setOnSelect(VTT.Gui.onTokenSelected);

  // ---- Place initial tokens (party on left, enemies on right) ----
  var midY = Math.floor(n / 2);
  VTT.Token.create(scene, cfg, cfg.presets[0], 2, midY, envHandles);     // Aldric
  VTT.Token.create(scene, cfg, cfg.presets[1], 2, midY - 2, envHandles); // Mira
  VTT.Token.create(scene, cfg, cfg.presets[2], 2, midY + 2, envHandles); // Soren
  VTT.Token.create(scene, cfg, cfg.presets[3], n - 3, midY - 1, envHandles); // Snik
  VTT.Token.create(scene, cfg, cfg.presets[4], n - 3, midY + 1, envHandles); // Grommash
  VTT.Token.create(scene, cfg, cfg.presets[5], n - 4, midY, envHandles);    // Grak

  // ---- Click on empty ground deselects tokens ----
  scene.onPointerObservable.add(function (info) {
    if (info.type === BABYLON.PointerEventTypes.POINTERTAP) {
      var pick = info.pickInfo;
      if (pick && pick.hit && pick.pickedMesh === envHandles.ground) {
        VTT.Token.deselectAll();
      }
    }
  });

  // ---- Keyboard shortcuts ----
  scene.onKeyboardObservable.add(function (kbInfo) {
    if (kbInfo.type === BABYLON.KeyboardEventTypes.KEYDOWN) {
      var key = kbInfo.event.key.toLowerCase();
      switch (key) {
        case "r":
          VTT.Dice.rollD20(scene, cfg, envHandles, function (r) {
            VTT.Gui.flash("Rolled: " + r + "!");
          });
          break;
        case "f":
          envHandles.fogTex.revealAll();
          VTT.Gui.flash("Fog cleared");
          break;
        case "h":
          envHandles.fogTex.hideAll();
          VTT.Gui.flash("Fog restored");
          break;
        case "escape":
          VTT.Token.deselectAll();
          break;
      }
    }
  });

  // ---- Resize handler ----
  window.addEventListener("resize", function () {
    engine.resize();
  });

  // ---- Render loop ----
  engine.runRenderLoop(function () {
    scene.render();
  });

  // ---- Hide loading screen after first render (with timeout fallback) ----
  var loadingHidden = false;
  function hideLoading() {
    if (loadingHidden) return;
    loadingHidden = true;
    var ls = document.getElementById("loadingScreen");
    if (ls) {
      ls.classList.add("hidden");
      setTimeout(function () { if (ls.parentNode) ls.parentNode.removeChild(ls); }, 900);
    }
    // Add the hint badge
    var hint = document.createElement("div");
    hint.className = "hint";
    hint.innerHTML =
      "<b>Drag</b> tokens &middot; <b>Scroll</b> zoom &middot; <b>Right-drag</b> pan &middot; " +
      "<b>R</b> roll d20 &middot; <b>F</b> reveal &middot; <b>H</b> hide fog &middot; <b>Esc</b> deselect";
    document.body.appendChild(hint);
  }

  scene.executeWhenReady(hideLoading);
  // Fallback: hide loading after 3s regardless (in case HDR/async blocks ready)
  setTimeout(hideLoading, 3000);
  }

  // Execute now if DOM is ready, otherwise wait for DOMContentLoaded
  if (document.readyState === "complete" || document.readyState === "interactive") {
    start();
  } else {
    window.addEventListener("DOMContentLoaded", start);
  }
})();