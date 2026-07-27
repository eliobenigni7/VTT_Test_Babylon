// environment.js — skybox, lights, shadows, ground, walls, post-processing, dust particles
VTT.Environment = (function () {
  var Env = {};

  // Creates the full environment in the given scene and returns handles.
  Env.create = function (scene, cfg) {
    var cell = cfg.grid.cellSize;
    var n = cfg.grid.cells;
    var mapSize = cell * n;

    // ---- Skybox: simple gradient (no HDR dependency for max compatibility) ----
    var skybox = BABYLON.MeshBuilder.CreateBox("skyBox", { size: 1000 }, scene);
    var skyMat = new BABYLON.StandardMaterial("skyMat", scene);
    skyMat.backFaceCulling = false;
    skyMat.diffuseColor = new BABYLON.Color3(0.03, 0.025, 0.02);
    skyMat.specularColor = new BABYLON.Color3(0, 0, 0);
    skyMat.emissiveColor = new BABYLON.Color3(0.04, 0.035, 0.03);
    skybox.material = skyMat;
    skybox.infiniteDistance = true;
    skybox.isPickable = false;

    // Environment intensity (no HDR — rely on lights)
    scene.environmentIntensity = 0.3;

    // ---- Fog for atmospheric depth ----
    scene.fogMode = BABYLON.Scene.FOGMODE_EXP2;
    scene.fogColor = new BABYLON.Color3(0.04, 0.035, 0.03);
    scene.fogDensity = 0.012;

    // ---- Lights ----
    var hemi = new BABYLON.HemisphericLight("hemi", new BABYLON.Vector3(0, 1, 0), scene);
    hemi.intensity = 0.7;
    hemi.diffuse = new BABYLON.Color3(0.8, 0.75, 0.65);
    hemi.groundColor = new BABYLON.Color3(0.25, 0.2, 0.15);

    var dir = new BABYLON.DirectionalLight("sun", new BABYLON.Vector3(-0.6, -1, -0.4), scene);
    dir.intensity = 1.2;
    dir.diffuse = new BABYLON.Color3(1, 0.95, 0.82);
    dir.specular = new BABYLON.Color3(0.9, 0.8, 0.6);
    dir.position = new BABYLON.Vector3(30, 50, 30);

    // ---- Shadow generator (soft exponential blur) ----
    var shadowGen = new BABYLON.ShadowGenerator(2048, dir);
    shadowGen.useBlurExponentialShadowMap = true;
    shadowGen.blurScale = 2;
    shadowGen.depthScale = 2;
    shadowGen.darkness = 0.45;
    shadowGen.shadowScale = 2;
    dir.shadowMinZ = 1;
    dir.shadowMaxZ = 120;

    // ---- Ground (stone table) ----
    var ground = BABYLON.MeshBuilder.CreateGround("ground", {
      width: mapSize, height: mapSize, subdivisions: n,
    }, scene);
    ground.receiveShadows = true;

    // Procedural stone + grid texture
    var gridTex = VTT.Grid.createGridTexture(scene, n, cell);
    var groundMat = new BABYLON.StandardMaterial("groundMat", scene);
    groundMat.diffuseTexture = gridTex;
    groundMat.specularColor = new BABYLON.Color3(0.08, 0.07, 0.05);
    groundMat.specularPower = 24;
    ground.material = groundMat;

    // Fog-of-war overlay plane (sits just above ground)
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

    // ---- Border walls (low stone parapet) ----
    var wallMat = new BABYLON.StandardMaterial("wallMat", scene);
    wallMat.diffuseColor = new BABYLON.Color3(0.22, 0.19, 0.14);
    wallMat.specularColor = new BABYLON.Color3(0.1, 0.09, 0.07);
    wallMat.specularPower = 16;
    var wallH = cell * 0.45;
    var wallT = cell * 0.3;
    var sides = [
      { w: mapSize + wallT * 2, d: wallT, x: 0, z: mapSize / 2 + wallT / 2 },
      { w: mapSize + wallT * 2, d: wallT, x: 0, z: -mapSize / 2 - wallT / 2 },
      { w: wallT, d: mapSize + wallT * 2, x: mapSize / 2 + wallT / 2, z: 0 },
      { w: wallT, d: mapSize + wallT * 2, x: -mapSize / 2 - wallT / 2, z: 0 },
    ];
    sides.forEach(function (s, i) {
      var w = BABYLON.MeshBuilder.CreateBox("wall" + i, { width: s.w, depth: s.d, height: wallH }, scene);
      w.position.set(s.x, wallH / 2, s.z);
      w.material = wallMat;
      w.receiveShadows = true;
      shadowGen.addShadowCaster(w);
    });

    // ---- Central decorative prop: a ruined pillar (atmosphere) ----
    var pillarBase = BABYLON.MeshBuilder.CreateCylinder("pillarBase", {
      diameter: cell * 0.7, height: cell * 0.15, tessellation: 12,
    }, scene);
    pillarBase.position.set(0, cell * 0.075, 0);
    pillarBase.material = wallMat;
    pillarBase.receiveShadows = true;
    shadowGen.addShadowCaster(pillarBase);

    var pillar = BABYLON.MeshBuilder.CreateCylinder("pillar", {
      diameterTop: cell * 0.45, diameterBottom: cell * 0.5, height: cell * 1.8, tessellation: 16,
    }, scene);
    pillar.position.set(0, cell * 0.15 + cell * 0.9, 0);
    pillar.material = wallMat;
    shadowGen.addShadowCaster(pillar);

    // ---- Glow layer (for emissive token rings + torches) ----
    var glow = new BABYLON.GlowLayer("glow", scene);
    glow.intensity = 0.8;

    // ---- Rendering pipeline: bloom + FXAA + vignette ----
    var pipeline = new BABYLON.DefaultRenderingPipeline("pipeline", true, scene, [scene.activeCamera]);
    pipeline.bloomEnabled = true;
    pipeline.bloomThreshold = 0.6;
    pipeline.bloomWeight = 0.5;
    pipeline.bloomKernel = 64;
    pipeline.bloomScale = 0.5;
    pipeline.fxaaEnabled = true;
    pipeline.imageProcessing.vignetteEnabled = true;
    pipeline.imageProcessing.vignetteWeight = 2.5;
    pipeline.imageProcessing.vignetteStretch = 0.5;
    pipeline.imageProcessing.vignetteColor = new BABYLON.Color4(0, 0, 0, 1);
    pipeline.imageProcessing.contrast = 1.15;
    pipeline.imageProcessing.exposure = 1.05;
    pipeline.imageProcessing.toneMappingEnabled = true;
    pipeline.imageProcessing.toneMappingType = BABYLON.ImageProcessingConfiguration.TONEMAPPING_ACES;

    // ---- Dust mote particles (atmospheric) ----
    var dust = new BABYLON.ParticleSystem("dust", 400, scene);
    dust.particleTexture = VTT.Grid.makeDotTexture(scene);
    dust.emitter = new BABYLON.Vector3(0, 2, 0);
    dust.minEmitBox = new BABYLON.Vector3(-mapSize / 2, 0.5, -mapSize / 2);
    dust.maxEmitBox = new BABYLON.Vector3(mapSize / 2, 4, mapSize / 2);
    dust.color1 = new BABYLON.Color4(0.9, 0.85, 0.7, 0.15);
    dust.color2 = new BABYLON.Color4(0.7, 0.65, 0.5, 0.1);
    dust.colorDead = new BABYLON.Color4(0, 0, 0, 0);
    dust.minSize = 0.03;
    dust.maxSize = 0.08;
    dust.minLifeTime = 6;
    dust.maxLifeTime = 12;
    dust.emitRate = 30;
    dust.blendMode = BABYLON.ParticleSystem.BLENDMODE_ADD;
    dust.direction1 = new BABYLON.Vector3(-0.05, 0.08, -0.05);
    dust.direction2 = new BABYLON.Vector3(0.05, 0.15, 0.05);
    dust.minEmitPower = 0.02;
    dust.maxEmitPower = 0.05;
    dust.start();

    return {
      ground: ground,
      shadowGen: shadowGen,
      glow: glow,
      fogTex: fogObj,
      gridTex: gridTex,
      hemi: hemi,
      dir: dir,
    };
  };

  return Env;
})();