// environment.js — BoxIt aesthetic: parchment table, warm afternoon light, ink and brass
// NO bloom, NO glow layer, NO fog volume, NO dust particles. Clean, material, tactile.
VTT.Environment = (function () {
  var Env = {};

  Env.create = function (scene, cfg) {
    var cell = cfg.grid.cellSize;
    var n = cfg.grid.cells;
    var mapSize = cell * n;
    var P = cfg.paper;

    // ---- Skybox: warm neutral (table room, no sky) ----
    var skybox = BABYLON.MeshBuilder.CreateBox("skyBox", { size: 1000 }, scene);
    var skyMat = new BABYLON.StandardMaterial("skyMat", scene);
    skyMat.backFaceCulling = false;
    skyMat.diffuseColor = BABYLON.Color3.FromHexString("#d8c8a8");
    skyMat.specularColor = new BABYLON.Color3(0, 0, 0);
    skyMat.emissiveColor = BABYLON.Color3.FromHexString("#c8b898");
    skybox.material = skyMat;
    skybox.infiniteDistance = true;
    skybox.isPickable = false;
    scene.environmentIntensity = 0.4;

    // ---- Lights: warm afternoon from upper-left ----
    var hemi = new BABYLON.HemisphericLight("hemi", new BABYLON.Vector3(0.2, 1, 0.3), scene);
    hemi.intensity = 0.55;
    hemi.diffuse = BABYLON.Color3.FromHexString("#f0e0c0");
    hemi.groundColor = BABYLON.Color3.FromHexString("#a0907a");
    hemi.specular = BABYLON.Color3.FromHexString("#e8d8b8");

    var dir = new BABYLON.DirectionalLight("sun", new BABYLON.Vector3(-0.5, -1, -0.3), scene);
    dir.intensity = 1.1;
    dir.diffuse = BABYLON.Color3.FromHexString("#f5e8d0");
    dir.specular = BABYLON.Color3.FromHexString("#d8c090");
    dir.position = new BABYLON.Vector3(25, 40, 20);

    // ---- Shadow generator (soft, but controlled — paper shadows) ----
    var shadowGen = new BABYLON.ShadowGenerator(1024, dir);
    shadowGen.useBlurExponentialShadowMap = true;
    shadowGen.blurScale = 1;
    shadowGen.depthScale = 1;
    shadowGen.darkness = 0.35;
    shadowGen.shadowScale = 1;
    dir.shadowMinZ = 1;
    dir.shadowMaxZ = 100;

    // ---- Ground: parchment map ----
    var ground = BABYLON.MeshBuilder.CreateGround("ground", {
      width: mapSize, height: mapSize, subdivisions: n,
    }, scene);
    ground.receiveShadows = true;

    var gridTex = VTT.Grid.createGridTexture(scene, n, cell);
    var groundMat = new BABYLON.StandardMaterial("groundMat", scene);
    groundMat.diffuseTexture = gridTex;
    groundMat.specularColor = new BABYLON.Color3(0.04, 0.035, 0.025);
    groundMat.specularPower = 8;
    ground.material = groundMat;

    // ---- Fog-of-war overlay (parchment veil on unexplored areas) ----
    var fogObj = VTT.Grid.createFogTexture(scene, n, cell);
    var fogMat = new BABYLON.StandardMaterial("fogMat", scene);
    fogMat.diffuseTexture = fogObj.texture;
    fogMat.diffuseTexture.hasAlpha = true;
    fogMat.useAlphaFromDiffuseTexture = true;
    fogMat.specularColor = new BABYLON.Color3(0, 0, 0);
    fogMat.emissiveColor = new BABYLON.Color3(0, 0, 0);
    fogMat.transparencyMode = BABYLON.Material.MATERIAL_ALPHABLEND;
    var fogPlane = BABYLON.MeshBuilder.CreateGround("fogPlane", {
      width: mapSize, height: mapSize, subdivisions: 1,
    }, scene);
    fogPlane.position.y = 0.02;
    fogPlane.material = fogMat;
    fogPlane.isPickable = false;

    // ---- Border: brass frame (thin, sharp corners) ----
    var brassMat = new BABYLON.StandardMaterial("brassMat", scene);
    brassMat.diffuseColor = BABYLON.Color3.FromHexString(P.brass);
    brassMat.specularColor = BABYLON.Color3.FromHexString("#d0a840");
    brassMat.specularPower = 64;
    brassMat.emissiveColor = BABYLON.Color3.FromHexString(P.brassD).scale(0.15);

    var frameH = cell * 0.12;
    var frameT = cell * 0.15;
    var sides = [
      { w: mapSize + frameT * 2, d: frameT, x: 0, z: mapSize / 2 + frameT / 2 },
      { w: mapSize + frameT * 2, d: frameT, x: 0, z: -mapSize / 2 - frameT / 2 },
      { w: frameT, d: mapSize + frameT * 2, x: mapSize / 2 + frameT / 2, z: 0 },
      { w: frameT, d: mapSize + frameT * 2, x: -mapSize / 2 - frameT / 2, z: 0 },
    ];
    sides.forEach(function (s, i) {
      var w = BABYLON.MeshBuilder.CreateBox("frame" + i, { width: s.w, depth: s.d, height: frameH }, scene);
      w.position.set(s.x, frameH / 2, s.z);
      w.material = brassMat;
      w.receiveShadows = true;
      shadowGen.addShadowCaster(w);
    });

    // ---- Central decorative element: ink compass rose (drawn on parchment) ----
    // A flat plane just above ground with a compass rose drawn in ink
    var compassTex = VTT.Grid.makeCompassTexture(scene);
    var compassPlane = BABYLON.MeshBuilder.CreateGround("compass", {
      width: cell * 3, height: cell * 3, subdivisions: 1,
    }, scene);
    compassPlane.position.y = 0.015;
    compassPlane.isPickable = false;
    var compassMat = new BABYLON.StandardMaterial("compassMat", scene);
    compassMat.diffuseTexture = compassTex;
    compassMat.diffuseTexture.hasAlpha = true;
    compassMat.useAlphaFromDiffuseTexture = true;
    compassMat.specularColor = new BABYLON.Color3(0, 0, 0);
    compassMat.emissiveColor = new BABYLON.Color3(0, 0, 0);
    compassMat.transparencyMode = BABYLON.Material.MATERIAL_ALPHABLEND;
    compassPlane.material = compassMat;

    // ---- Rendering pipeline: clean, NO bloom, NO vignette. Just FXAA. ----
    var pipeline = new BABYLON.DefaultRenderingPipeline("pipeline", true, scene, [scene.activeCamera]);
    pipeline.bloomEnabled = false;
    pipeline.fxaaEnabled = true;
    pipeline.imageProcessing.vignetteEnabled = false;
    pipeline.imageProcessing.contrast = 1.0;
    pipeline.imageProcessing.exposure = 1.0;
    pipeline.imageProcessing.toneMappingEnabled = false;

    return {
      ground: ground,
      shadowGen: shadowGen,
      fogTex: fogObj,
      gridTex: gridTex,
      hemi: hemi,
      dir: dir,
    };
  };

  return Env;
})();