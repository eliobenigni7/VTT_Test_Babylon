// dice.js — BoxIt: ivory/bone dice with ink numbers. NO glow, no bloom.
VTT.Dice = (function () {
  var Dice = {};

  Dice.rollD20 = function (scene, cfg, envHandles, onResult) {
    var cell = cfg.grid.cellSize;

    var die = BABYLON.MeshBuilder.CreatePolyhedron("dice", {
      type: 3, size: cell * 0.45,
    }, scene);
    die.position.set(0, cell * 1.5, 0);
    if (envHandles && envHandles.shadowGen) {
      envHandles.shadowGen.addShadowCaster(die);
    }

    // Ivory/bone material — warm off-white, low gloss
    var mat = new BABYLON.StandardMaterial("diceMat", scene);
    mat.diffuseColor = BABYLON.Color3.FromHexString("#f0e8d4");
    mat.specularColor = BABYLON.Color3.FromHexString("#c8b890");
    mat.specularPower = 24;
    mat.emissiveColor = BABYLON.Color3.FromHexString("#d8c8a8").scale(0.05);
    die.material = mat;

    // Roll animation
    var frames = 80;
    var startRot = die.rotation.clone();
    var endRot = new BABYLON.Vector3(
      Math.PI * (4 + Math.random() * 4),
      Math.PI * (4 + Math.random() * 4),
      Math.PI * (4 + Math.random() * 4)
    );
    var startPos = die.position.clone();
    var landX = (Math.random() - 0.5) * cell * 4;
    var landZ = (Math.random() - 0.5) * cell * 4;
    var endPos = new BABYLON.Vector3(landX, cell * 0.45, landZ);

    BABYLON.Animation.CreateAndStartAnimation(
      "diceY", die, "position.y", 60, frames,
      startPos.y, endPos.y, BABYLON.Animation.ANIMATIONLOOPMODE_CONSTANT,
      { easeInCore: function (g) { return -4 * g * g + 4 * g; } }
    );
    BABYLON.Animation.CreateAndStartAnimation(
      "diceX", die, "position.x", 60, frames,
      startPos.x, endPos.x, BABYLON.Animation.ANIMATIONLOOPMODE_CONSTANT, new BABYLON.QuadraticEase()
    );
    BABYLON.Animation.CreateAndStartAnimation(
      "diceZ", die, "position.z", 60, frames,
      startPos.z, endPos.z, BABYLON.Animation.ANIMATIONLOOPMODE_CONSTANT, new BABYLON.QuadraticEase()
    );
    BABYLON.Animation.CreateAndStartAnimation(
      "diceRX", die, "rotation.x", 60, frames,
      startRot.x, endRot.x, BABYLON.Animation.ANIMATIONLOOPMODE_CONSTANT, new BABYLON.QuadraticEase()
    );
    BABYLON.Animation.CreateAndStartAnimation(
      "diceRY", die, "rotation.y", 60, frames,
      startRot.y, endRot.y, BABYLON.Animation.ANIMATIONLOOPMODE_CONSTANT, new BABYLON.QuadraticEase()
    );
    BABYLON.Animation.CreateAndStartAnimation(
      "diceRZ", die, "rotation.z", 60, frames,
      startRot.z, endRot.z, BABYLON.Animation.ANIMATIONLOOPMODE_CONSTANT, new BABYLON.QuadraticEase()
    );

    setTimeout(function () {
      var result = 1 + Math.floor(Math.random() * 20);
      if (onResult) onResult(result);
      Dice._spawnResultBillboard(scene, cfg, die.position.clone(), result);

      var fadeFrames = 35;
      BABYLON.Animation.CreateAndStartAnimation(
        "diceFadeScale", die, "scaling", 60, fadeFrames,
        new BABYLON.Vector3(1, 1, 1), new BABYLON.Vector3(0.01, 0.01, 0.01),
        BABYLON.Animation.ANIMATIONLOOPMODE_CONSTANT, new BABYLON.CubicEase()
      );
      mat.alpha = 1;
      BABYLON.Animation.CreateAndStartAnimation(
        "diceFadeAlpha", mat, "alpha", 60, fadeFrames,
        1, 0, BABYLON.Animation.ANIMATIONLOOPMODE_CONSTANT, new BABYLON.CubicEase()
      );
      setTimeout(function () { die.dispose(); mat.dispose(); }, 650);
    }, (frames / 60) * 1000 + 100);
  };

  // Floating result: wax seal style stamp with ink number
  Dice._spawnResultBillboard = function (scene, cfg, pos, result) {
    var cell = cfg.grid.cellSize;
    var plane = BABYLON.MeshBuilder.CreatePlane("diceResult", {
      width: cell * 1.3, height: cell * 1.3,
    }, scene);
    plane.position = pos.add(new BABYLON.Vector3(0, cell * 0.8, 0));
    plane.billboardMode = BABYLON.Mesh.BILLBOARDMODE_ALL;

    var texSize = 256;
    var tex = new BABYLON.DynamicTexture("diceResultTex", texSize, scene, false);
    var ctx = tex.getContext();
    ctx.clearRect(0, 0, texSize, texSize);
    var cx = texSize / 2, cy = texSize / 2;

    // Wax seal background circle
    ctx.fillStyle = "rgba(120,70,55,0.82)";
    ctx.beginPath();
    ctx.arc(cx, cy, texSize * 0.42, 0, Math.PI * 2);
    ctx.fill();
    // Inner darker ring
    ctx.strokeStyle = "rgba(80,45,35,0.6)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, texSize * 0.36, 0, Math.PI * 2);
    ctx.stroke();
    // Number in ink
    ctx.fillStyle = "#f0e0c8";
    ctx.font = "bold 110px Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(result), cx, cy);

    tex.hasAlpha = true;
    tex.update();

    var mat = new BABYLON.StandardMaterial("diceResultMat", scene);
    mat.diffuseTexture = tex;
    mat.diffuseTexture.hasAlpha = true;
    mat.useAlphaFromDiffuseTexture = true;
    mat.emissiveColor = new BABYLON.Color3(0.1, 0.06, 0.04);
    mat.specularColor = new BABYLON.Color3(0, 0, 0);
    mat.backFaceCulling = false;
    mat.transparencyMode = BABYLON.Material.MATERIAL_ALPHABLEND;
    plane.material = mat;

    var frames = 70;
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
      plane.dispose(); mat.dispose(); tex.dispose();
    }, (frames / 60) * 1000 + 200);
  };

  return Dice;
})();