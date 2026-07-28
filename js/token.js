// token.js — BoxIt: wax seal tokens, brass ring, ink selection circle. NO glow, NO emissive.
VTT.Token = (function () {
  var Token = {};
  var tokens = [];
  var selectedToken = null;
  var onSelectCallback = null;

  Token.getList = function () { return tokens; };
  Token.getSelected = function () { return selectedToken; };
  Token.setOnSelect = function (cb) { onSelectCallback = cb; };

  function hexToColor3(hex) {
    return BABYLON.Color3.FromHexString(hex);
  }

  // Create a wax-seal style token at grid cell (gx, gy)
  Token.create = function (scene, cfg, preset, gx, gy, envHandles) {
    var cell = cfg.grid.cellSize;
    var n = cfg.grid.cells;
    var halfMap = (cell * n) / 2;
    var worldX = gx * cell - halfMap + cell / 2;
    var worldZ = gy * cell - halfMap + cell / 2;
    var color3 = hexToColor3(preset.color);
    var P = cfg.paper;

    var root = new BABYLON.TransformNode("tokenRoot_" + preset.name, scene);
    root.position.set(worldX, 0, worldZ);

    // ---- Wax seal base: flat cylinder with irregular edge (wax drip) ----
    var base = BABYLON.MeshBuilder.CreateCylinder("tokenBase_" + preset.name, {
      diameter: cell * 0.72, height: cell * 0.08, tessellation: 24,
    }, scene);
    base.parent = root;
    base.position.y = cell * 0.04;
    base.receiveShadows = true;

    var baseMat = new BABYLON.StandardMaterial("tokenBaseMat_" + preset.name, scene);
    baseMat.diffuseColor = color3;
    baseMat.specularColor = new BABYLON.Color3(0.15, 0.1, 0.08);
    baseMat.specularPower = 12; // wax: low gloss
    baseMat.emissiveColor = color3.scale(0.03); // very faint, just to avoid pure black in shadow
    base.material = baseMat;

    // ---- Brass ring around the seal (thin torus, sharp) ----
    var ring = BABYLON.MeshBuilder.CreateTorus("tokenRing_" + preset.name, {
      diameter: cell * 0.75, thickness: cell * 0.025, tessellation: 32,
    }, scene);
    ring.parent = root;
    ring.position.y = cell * 0.09;
    ring.isPickable = false;

    var ringMat = new BABYLON.StandardMaterial("tokenRingMat_" + preset.name, scene);
    ringMat.diffuseColor = hexToColor3(P.brass);
    ringMat.specularColor = hexToColor3("#d0a840");
    ringMat.specularPower = 96;
    ringMat.emissiveColor = hexToColor3(P.brassD).scale(0.1);
    ring.material = ringMat;

    // ---- Wax body: dome on top of base (the seal embossment) ----
    var body = BABYLON.MeshBuilder.CreateSphere("tokenBody_" + preset.name, {
      diameter: cell * 0.5, segments: 12,
    }, scene);
    body.parent = root;
    body.position.y = cell * 0.08 + cell * 0.12;
    body.scaling.y = 0.45; // flatten to dome
    body.receiveShadows = true;
    envHandles.shadowGen.addShadowCaster(body);

    var bodyMat = new BABYLON.StandardMaterial("tokenBodyMat_" + preset.name, scene);
    bodyMat.diffuseColor = color3.scale(0.85);
    bodyMat.specularColor = new BABYLON.Color3(0.2, 0.15, 0.1);
    bodyMat.specularPower = 16;
    body.material = bodyMat;

    // ---- Ink initial letter on top of the seal (DynamicTexture on a plane) ----
    var letterTex = new BABYLON.DynamicTexture("letterTex_" + preset.name, 128, scene, false);
    var lctx = letterTex.getContext();
    lctx.clearRect(0, 0, 128, 128);
    lctx.fillStyle = "rgba(40,28,18,0.85)";
    lctx.font = "bold 72px Georgia, 'Times New Roman', serif";
    lctx.textAlign = "center";
    lctx.textBaseline = "middle";
    lctx.fillText(preset.name.charAt(0).toUpperCase(), 64, 64);
    letterTex.hasAlpha = true;
    letterTex.update();

    var letterPlane = BABYLON.MeshBuilder.CreatePlane("letter_" + preset.name, {
      width: cell * 0.35, height: cell * 0.35,
    }, scene);
    letterPlane.parent = root;
    letterPlane.position.y = cell * 0.08 + cell * 0.24;
    letterPlane.rotation.x = Math.PI / 2; // lie flat
    letterPlane.isPickable = false;

    var letterMat = new BABYLON.StandardMaterial("letterMat_" + preset.name, scene);
    letterMat.diffuseTexture = letterTex;
    letterMat.diffuseTexture.hasAlpha = true;
    letterMat.useAlphaFromDiffuseTexture = true;
    letterMat.emissiveColor = new BABYLON.Color3(0.15, 0.1, 0.06); // faint ink glow so it's readable
    letterMat.specularColor = new BABYLON.Color3(0, 0, 0);
    letterMat.transparencyMode = BABYLON.Material.MATERIAL_ALPHABLEND;
    letterPlane.material = letterMat;

    // ---- Selection circle (ink ring drawn on ground, hidden until selected) ----
    var selTex = new BABYLON.DynamicTexture("selTex_" + preset.name, 256, scene, false);
    selTex.hasAlpha = true;
    var sctx = selTex.getContext();
    sctx.clearRect(0, 0, 256, 256);
    sctx.strokeStyle = "rgba(58,42,28,0.85)";
    sctx.lineWidth = 3;
    sctx.beginPath();
    sctx.arc(128, 128, 110, 0, Math.PI * 2);
    sctx.stroke();
    // Dashed inner ring
    sctx.setLineDash([6, 6]);
    sctx.lineWidth = 1.5;
    sctx.beginPath();
    sctx.arc(128, 128, 96, 0, Math.PI * 2);
    sctx.stroke();
    selTex.update();

    var selPlane = BABYLON.MeshBuilder.CreatePlane("selPlane_" + preset.name, {
      width: cell * 0.95, height: cell * 0.95,
    }, scene);
    selPlane.parent = root;
    selPlane.position.y = 0.03;
    selPlane.rotation.x = Math.PI / 2;
    selPlane.isVisible = false;
    selPlane.isPickable = false;

    var selMat = new BABYLON.StandardMaterial("selMat_" + preset.name, scene);
    selMat.diffuseTexture = selTex;
    selMat.diffuseTexture.hasAlpha = true;
    selMat.useAlphaFromDiffuseTexture = true;
    selMat.emissiveColor = new BABYLON.Color3(0.1, 0.07, 0.04);
    selMat.specularColor = new BABYLON.Color3(0, 0, 0);
    selMat.transparencyMode = BABYLON.Material.MATERIAL_ALPHABLEND;
    selPlane.material = selMat;

    // ---- Drag behavior (snap to grid on release) ----
    var drag = new BABYLON.PointerDragBehavior({
      dragPlaneNormal: new BABYLON.Vector3(0, 1, 0),
    });
    drag.useObjectOrientationForDragging = false;
    drag.moveAttached = true;

    drag.onDragStartObservable.add(function () {
      Token.select(scene, cfg, root, envHandles);
    });
    drag.onDragEndObservable.add(function () {
      var snapped = VTT.Grid.snapToGrid(root.position, cell, n);
      BABYLON.Animation.CreateAndStartAnimation(
        "snap_" + preset.name,
        root, "position", 60, 10,
        root.position.clone(),
        new BABYLON.Vector3(snapped.x, 0, snapped.z),
        BABYLON.Animation.ANIMATIONLOOPMODE_CONSTANT,
        new BABYLON.CubicEase()
      );
      setTimeout(function () {
        if (envHandles.fogTex && envHandles.fogTex.revealCircle) {
          envHandles.fogTex.revealCircle(snapped.gx, snapped.gy, 2);
        }
      }, 160);
    });

    base.addBehavior(drag);
    body.addBehavior(drag);

    // Hover cursor + click to select
    base.actionManager = new BABYLON.ActionManager(scene);
    base.actionManager.registerAction(new BABYLON.ExecuteCodeAction(
      BABYLON.ActionManager.OnPointerOverTrigger, function () { scene.cursor = "grab"; }
    ));
    base.actionManager.registerAction(new BABYLON.ExecuteCodeAction(
      BABYLON.ActionManager.OnPointerOutTrigger, function () { scene.cursor = "default"; }
    ));
    base.actionManager.registerAction(new BABYLON.ExecuteCodeAction(
      BABYLON.ActionManager.OnPickTrigger, function () {
        Token.select(scene, cfg, root, envHandles);
      }
    ));

    var t = {
      root: root, base: base, body: body, ring: ring,
      letterPlane: letterPlane, selPlane: selPlane,
      preset: preset, gx: gx, gy: gy, color3: color3,
    };
    tokens.push(t);

    if (envHandles.fogTex && envHandles.fogTex.revealCircle) {
      envHandles.fogTex.revealCircle(gx, gy, 2);
    }
    return t;
  };

  Token.select = function (scene, cfg, root, envHandles) {
    if (selectedToken) selectedToken.selPlane.isVisible = false;
    var t = tokens.find(function (tok) { return tok.root === root; });
    if (t) {
      selectedToken = t;
      t.selPlane.isVisible = true;
      // subtle pulse on the ink ring
      BABYLON.Animation.CreateAndStartAnimation(
        "selPulse_" + t.preset.name,
        t.selPlane, "scaling", 60, 24,
        new BABYLON.Vector3(1, 1, 1),
        new BABYLON.Vector3(1.08, 1.08, 1.08),
        BABYLON.Animation.ANIMATIONLOOPMODE_YOYO,
        new BABYLON.SineEase()
      );
      if (onSelectCallback) onSelectCallback(t);
    }
  };

  Token.deselectAll = function () {
    if (selectedToken) {
      selectedToken.selPlane.isVisible = false;
      selectedToken = null;
    }
    if (onSelectCallback) onSelectCallback(null);
  };

  Token.remove = function (t) {
    if (!t) return;
    t.base.dispose(); t.body.dispose(); t.ring.dispose();
    t.letterPlane.dispose(); t.selPlane.dispose(); t.root.dispose();
    var idx = tokens.indexOf(t);
    if (idx >= 0) tokens.splice(idx, 1);
    if (selectedToken === t) selectedToken = null;
  };

  return Token;
})();