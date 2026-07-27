// token.js — VTT tokens: cylinder body, emissive ring, drag with grid snap, selection halo, torch light
VTT.Token = (function () {
  var Token = {};
  var tokens = [];
  var selectedToken = null;
  var onSelectCallback = null;

  Token.getList = function () { return tokens; };
  Token.getSelected = function () { return selectedToken; };
  Token.setOnSelect = function (cb) { onSelectCallback = cb; };

  // Convert hex string to BABYLON.Color3
  function hexToColor3(hex) {
    var r = parseInt(hex.substr(1, 2), 16) / 255;
    var g = parseInt(hex.substr(3, 2), 16) / 255;
    var b = parseInt(hex.substr(5, 2), 16) / 255;
    return new BABYLON.Color3(r, g, b);
  }

  // Create a token at a given grid cell (gx, gy)
  Token.create = function (scene, cfg, preset, gx, gy, envHandles) {
    var cell = cfg.grid.cellSize;
    var n = cfg.grid.cells;
    var halfMap = (cell * n) / 2;
    var worldX = gx * cell - halfMap + cell / 2;
    var worldZ = gy * cell - halfMap + cell / 2;

    var color3 = hexToColor3(preset.color);

    // Root transform node
    var root = new BABYLON.TransformNode("tokenRoot_" + preset.name, scene);
    root.position.set(worldX, 0, worldZ);

    // Base disc (slightly above ground)
    var base = BABYLON.MeshBuilder.CreateCylinder("tokenBase_" + preset.name, {
      diameter: cell * 0.72, height: cell * 0.1, tessellation: 32,
    }, scene);
    base.parent = root;
    base.position.y = cell * 0.05;
    base.receiveShadows = true;

    var baseMat = new BABYLON.StandardMaterial("tokenBaseMat_" + preset.name, scene);
    baseMat.diffuseColor = color3.scale(0.55);
    baseMat.specularColor = new BABYLON.Color3(0.4, 0.4, 0.4);
    baseMat.specularPower = 64;
    base.material = baseMat;

    // Pillar body (the token "figurine")
    var body = BABYLON.MeshBuilder.CreateCylinder("tokenBody_" + preset.name, {
      diameterTop: cell * 0.28, diameterBottom: cell * 0.4, height: cell * 0.85, tessellation: 16,
    }, scene);
    body.parent = root;
    body.position.y = cell * 0.1 + cell * 0.425;
    body.receiveShadows = true;
    envHandles.shadowGen.addShadowCaster(body);

    var bodyMat = new BABYLON.StandardMaterial("tokenBodyMat_" + preset.name, scene);
    bodyMat.diffuseColor = color3;
    bodyMat.specularColor = new BABYLON.Color3(0.6, 0.55, 0.5);
    bodyMat.specularPower = 96;
    bodyMat.emissiveColor = color3.scale(0.18);
    body.material = bodyMat;

    // Emissive ring (glow layer picks this up)
    var ring = BABYLON.MeshBuilder.CreateTorus("tokenRing_" + preset.name, {
      diameter: cell * 0.78, thickness: cell * 0.06, tessellation: 48,
    }, scene);
    ring.parent = root;
    ring.position.y = cell * 0.12;
    ring.isPickable = false;

    var ringMat = new BABYLON.StandardMaterial("tokenRingMat_" + preset.name, scene);
    ringMat.emissiveColor = color3;
    ringMat.diffuseColor = new BABYLON.Color3(0, 0, 0);
    ringMat.specularColor = new BABYLON.Color3(0, 0, 0);
    ring.material = ringMat;

    // Top cap (small dome)
    var cap = BABYLON.MeshBuilder.CreateSphere("tokenCap_" + preset.name, {
      diameter: cell * 0.3, segments: 12,
    }, scene);
    cap.parent = root;
    cap.position.y = cell * 0.1 + cell * 0.85 + cell * 0.05;
    cap.scaling.y = 0.5;
    cap.isPickable = false;
    var capMat = new BABYLON.StandardMaterial("tokenCapMat_" + preset.name, scene);
    capMat.diffuseColor = color3.scale(0.8);
    capMat.emissiveColor = color3.scale(0.25);
    capMat.specularColor = new BABYLON.Color3(0.7, 0.7, 0.7);
    capMat.specularPower = 128;
    cap.material = capMat;

    // Selection halo (torus, hidden until selected)
    var halo = BABYLON.MeshBuilder.CreateTorus("tokenHalo_" + preset.name, {
      diameter: cell * 0.95, thickness: cell * 0.04, tessellation: 48,
    }, scene);
    halo.parent = root;
    halo.position.y = cell * 0.02;
    halo.isVisible = false;
    halo.isPickable = false;
    var haloMat = new BABYLON.StandardMaterial("haloMat_" + preset.name, scene);
    haloMat.emissiveColor = hexToColor3(cfg.colors.select);
    haloMat.diffuseColor = new BABYLON.Color3(0, 0, 0);
    halo.material = haloMat;

    // ---- PointerDragBehavior: drag on the ground plane, snap to grid ----
    var drag = new BABYLON.PointerDragBehavior({
      dragPlaneNormal: new BABYLON.Vector3(0, 1, 0),
    });
    drag.useObjectOrientationForDragging = false;
    drag.moveAttached = true;

    var draggingActive = false;
    drag.onDragStartObservable.add(function () {
      draggingActive = true;
      Token.select(scene, cfg, root, envHandles);
    });
    drag.onDragObservable.add(function (evt) {
      // live drag — no snap yet
    });
    drag.onDragEndObservable.add(function () {
      draggingActive = false;
      // Snap root to nearest grid cell
      var snapped = VTT.Grid.snapToGrid(root.position, cell, n);
      // Animate to snapped position
      var anim = BABYLON.Animation.CreateAndStartAnimation(
        "snap_" + preset.name,
        root, "position", 60, 12,
        root.position.clone(),
        new BABYLON.Vector3(snapped.x, 0, snapped.z),
        BABYLON.Animation.ANIMATIONLOOPMODE_CONSTANT,
        new BABYLON.CubicEase()
      );
      // Reveal fog around new cell
      setTimeout(function () {
        if (envHandles.fogTex && envHandles.fogTex.revealCircle) {
          envHandles.fogTex.revealCircle(snapped.gx, snapped.gy, 2);
        }
      }, 180);
    });

    base.addBehavior(drag);
    body.addBehavior(drag); // either part can be grabbed

    // Pointer hover cursor
    base.actionManager = new BABYLON.ActionManager(scene);
    base.actionManager.registerAction(new BABYLON.ExecuteCodeAction(
      BABYLON.ActionManager.OnPointerOverTrigger, function () {
        scene.cursor = "grab";
      }
    ));
    base.actionManager.registerAction(new BABYLON.ExecuteCodeAction(
      BABYLON.ActionManager.OnPointerOutTrigger, function () {
        scene.cursor = "default";
      }
    ));

    // click to select (without dragging)
    base.actionManager.registerAction(new BABYLON.ExecuteCodeAction(
      BABYLON.ActionManager.OnPickTrigger, function () {
        Token.select(scene, cfg, root, envHandles);
      }
    ));

    var t = {
      root: root,
      base: base,
      body: body,
      ring: ring,
      cap: cap,
      halo: halo,
      preset: preset,
      gx: gx,
      gy: gy,
      color3: color3,
    };
    tokens.push(t);

    // Reveal fog around starting cell
    if (envHandles.fogTex && envHandles.fogTex.revealCircle) {
      envHandles.fogTex.revealCircle(gx, gy, 2);
    }

    return t;
  };

  // Select a token (show halo, deselect previous, notify GUI)
  Token.select = function (scene, cfg, root, envHandles) {
    // deselect previous
    if (selectedToken) {
      selectedToken.halo.isVisible = false;
    }
    var t = tokens.find(function (tok) { return tok.root === root; });
    if (t) {
      selectedToken = t;
      t.halo.isVisible = true;
      // pulse animation on the halo
      var scaleAnim = BABYLON.Animation.CreateAndStartAnimation(
        "haloPulse_" + t.preset.name,
        t.halo, "scaling", 60, 30,
        new BABYLON.Vector3(1, 1, 1),
        new BABYLON.Vector3(1.15, 1.15, 1.15),
        BABYLON.Animation.ANIMATIONLOOPMODE_YOYO,
        new BABYLON.SineEase()
      );
      if (onSelectCallback) onSelectCallback(t);
    }
  };

  Token.deselectAll = function () {
    if (selectedToken) {
      selectedToken.halo.isVisible = false;
      selectedToken = null;
    }
    if (onSelectCallback) onSelectCallback(null);
  };

  // Delete a token
  Token.remove = function (t) {
    if (!t) return;
    t.base.dispose();
    t.body.dispose();
    t.ring.dispose();
    t.cap.dispose();
    t.halo.dispose();
    t.root.dispose();
    var idx = tokens.indexOf(t);
    if (idx >= 0) tokens.splice(idx, 1);
    if (selectedToken === t) selectedToken = null;
  };

  return Token;
})();