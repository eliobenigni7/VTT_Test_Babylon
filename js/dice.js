// dice.js — 3D rolling dice with realistic tumbling animation
VTT.Dice = (function () {
  var Dice = {};

  // Roll a d20 (or dN) — creates a temporary icosahedron that tumbles and lands showing a result.
  Dice.rollD20 = function (scene, cfg, envHandles, onResult) {
    var cell = cfg.grid.cellSize;
    var n = cfg.grid.cells;
    var halfMap = (cell * n) / 2;

    var die = BABYLON.MeshBuilder.CreatePolyhedron("dice", {
      type: 3, // icosahedron (d20)
      size: cell * 0.45,
    }, scene);
    // Start near center, slightly above ground
    die.position.set(0, cell * 1.5, 0);
    if (envHandles && envHandles.shadowGen) {
      envHandles.shadowGen.addShadowCaster(die);
    }

    var mat = new BABYLON.StandardMaterial("diceMat", scene);
    mat.diffuseColor = new BABYLON.Color3(0.92, 0.88, 0.78);
    mat.specularColor = new BABYLON.Color3(0.8, 0.75, 0.6);
    mat.specularPower = 128;
    mat.emissiveColor = new BABYLON.Color3(0.05, 0.05, 0.04);
    die.material = mat;

    // Roll animation: random rotation + bounce + settle
    var frames = 90;
    var startRot = die.rotation.clone();
    var endRot = new BABYLON.Vector3(
      Math.PI * (4 + Math.random() * 4),
      Math.PI * (4 + Math.random() * 4),
      Math.PI * (4 + Math.random() * 4)
    );
    var startPos = die.position.clone();
    // Land on a random cell near center
    var landX = (Math.random() - 0.5) * cell * 4;
    var landZ = (Math.random() - 0.5) * cell * 4;
    var endPos = new BABYLON.Vector3(landX, cell * 0.45, landZ);

    // Bounce arc (Y goes up then down)
    var yAnim = BABYLON.Animation.CreateAndStartAnimation(
      "diceY", die, "position.y", 60, frames,
      startPos.y, endPos.y,
      BABYLON.Animation.ANIMATIONLOOPMODE_CONSTANT,
      {
        easeInCore: function (gradient) {
          // parabolic bounce: -4g^2 + 4g
          return -4 * gradient * gradient + 4 * gradient;
        },
      }
    );

    var xAnim = BABYLON.Animation.CreateAndStartAnimation(
      "diceX", die, "position.x", 60, frames,
      startPos.x, endPos.x, BABYLON.Animation.ANIMATIONLOOPMODE_CONSTANT, new BABYLON.QuadraticEase()
    );
    var zAnim = BABYLON.Animation.CreateAndStartAnimation(
      "diceZ", die, "position.z", 60, frames,
      startPos.z, endPos.z, BABYLON.Animation.ANIMATIONLOOPMODE_CONSTANT, new BABYLON.QuadraticEase()
    );

    var rxAnim = BABYLON.Animation.CreateAndStartAnimation(
      "diceRX", die, "rotation.x", 60, frames,
      startRot.x, endRot.x, BABYLON.Animation.ANIMATIONLOOPMODE_CONSTANT, new BABYLON.QuadraticEase()
    );
    var ryAnim = BABYLON.Animation.CreateAndStartAnimation(
      "diceRY", die, "rotation.y", 60, frames,
      startRot.y, endRot.y, BABYLON.Animation.ANIMATIONLOOPMODE_CONSTANT, new BABYLON.QuadraticEase()
    );
    var rzAnim = BABYLON.Animation.CreateAndStartAnimation(
      "diceRZ", die, "rotation.z", 60, frames,
      startRot.z, endRot.z, BABYLON.Animation.ANIMATIONLOOPMODE_CONSTANT, new BABYLON.QuadraticEase()
    );

    // When animation finishes, show result and fade out
    setTimeout(function () {
      var result = 1 + Math.floor(Math.random() * 20);
      if (onResult) onResult(result);

      // Spawn floating result text billboard
      Dice._spawnResultBillboard(scene, cfg, die.position.clone(), result);

      // Fade + scale down, then dispose
      var fadeFrames = 40;
      var scaleAnim = BABYLON.Animation.CreateAndStartAnimation(
        "diceFadeScale", die, "scaling", 60, fadeFrames,
        new BABYLON.Vector3(1, 1, 1), new BABYLON.Vector3(0.01, 0.01, 0.01),
        BABYLON.Animation.ANIMATIONLOOPMODE_CONSTANT, new BABYLON.CubicEase()
      );
      // Fade material
      mat.alpha = 1;
      var alphaAnim = BABYLON.Animation.CreateAndStartAnimation(
        "diceFadeAlpha", mat, "alpha", 60, fadeFrames,
        1, 0, BABYLON.Animation.ANIMATIONLOOPMODE_CONSTANT, new BABYLON.CubicEase()
      );
      setTimeout(function () {
        die.dispose();
        mat.dispose();
      }, 700);
    }, (frames / 60) * 1000 + 100);
  };

  // Floating result number above the dice, rises and fades
  Dice._spawnResultBillboard = function (scene, cfg, pos, result) {
    var cell = cfg.grid.cellSize;
    var plane = BABYLON.MeshBuilder.CreatePlane("diceResult", {
      width: cell * 1.2, height: cell * 1.2,
    }, scene);
    plane.position = pos.add(new BABYLON.Vector3(0, cell * 0.8, 0));
    plane.billboardMode = BABYLON.Mesh.BILLBOARDMODE_ALL;

    var texSize = 256;
    var tex = new BABYLON.DynamicTexture("diceResultTex", texSize, scene, false);
    var ctx = tex.getContext();
    ctx.clearRect(0, 0, texSize, texSize);
    // Background circle
    var cx = texSize / 2, cy = texSize / 2;
    var grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, texSize * 0.45);
    grad.addColorStop(0, "rgba(40,30,15,0.85)");
    grad.addColorStop(1, "rgba(20,15,8,0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, texSize * 0.45, 0, Math.PI * 2);
    ctx.fill();
    // Number
    ctx.fillStyle = "#ffd24a";
    ctx.font = "bold 120px Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(result), cx, cy);
    // Border
    ctx.strokeStyle = "#8a6d2f";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, texSize * 0.42, 0, Math.PI * 2);
    ctx.stroke();
    tex.hasAlpha = true;
    tex.update();

    var mat = new BABYLON.StandardMaterial("diceResultMat", scene);
    mat.diffuseTexture = tex;
    mat.emissiveTexture = tex;
    mat.opacityTexture = tex;
    mat.useAlphaFromDiffuseTexture = true;
    mat.backFaceCulling = false;
    mat.transparencyMode = BABYLON.Material.MATERIAL_ALPHABLEND;
    plane.material = mat;

    // Rise + fade animation
    var frames = 80;
    BABYLON.Animation.CreateAndStartAnimation(
      "resultRise", plane, "position.y", 60, frames,
      plane.position.y, plane.position.y + cell * 2.5,
      BABYLON.Animation.ANIMATIONLOOPMODE_CONSTANT, new BABYLON.SineEase()
    );
    mat.alpha = 1;
    BABYLON.Animation.CreateAndStartAnimation(
      "resultFade", mat, "alpha", 60, frames,
      1, 0, BABYLON.Animation.ANIMATIONLOOPMODE_CONSTANT, new BABYLON.CubicEase()
    );
    setTimeout(function () {
      plane.dispose();
      mat.dispose();
      tex.dispose();
    }, (frames / 60) * 1000 + 200);
  };

  return Dice;
})();