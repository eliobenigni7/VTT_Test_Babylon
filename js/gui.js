// gui.js — Babylon GUI sidebar: token roster, dice button, fog controls, selection info
VTT.Gui = (function () {
  var Gui = {};
  var ui;

  Gui.create = function (scene, cfg, envHandles) {
    var advancedTexture = BABYLON.GUI.AdvancedDynamicTexture.CreateFullscreenUI("UI", true, scene);

    // ---- Main panel (right sidebar) ----
    var panel = new BABYLON.GUI.StackPanel();
    panel.width = "240px";
    panel.height = "100%";
    panel.paddingRight = "12px";
    panel.paddingTop = "12px";
    panel.paddingBottom = "12px";
    panel.horizontalAlignment = BABYLON.GUI.Control.HORIZONTAL_ALIGNMENT_RIGHT;
    panel.verticalAlignment = BABYLON.GUI.Control.VERTICAL_ALIGNMENT_TOP;
    panel.background = "rgba(10,9,14,0.72)";
    panel.color = "#cdbf8e";
    panel.isPointerBlocker = true;
    advancedTexture.addControl(panel);

    // Title
    var title = new BABYLON.GUI.TextBlock();
    title.text = "⚔  VTT  ⚔";
    title.height = "42px";
    title.fontSize = 22;
    title.color = "#e8c873";
    title.fontStyle = "bold";
    title.paddingTop = "8px";
    title.paddingBottom = "8px";
    panel.addControl(title);

    // Subtitle
    var subtitle = new BABYLON.GUI.TextBlock();
    subtitle.text = "BabylonJS Tabletop";
    subtitle.height = "20px";
    subtitle.fontSize = 11;
    subtitle.color = "#8a7f5a";
    subtitle.paddingBottom = "10px";
    panel.addControl(subtitle);

    Gui._addSeparator(panel);

    // ---- Selected token info ----
    var selLabel = new BABYLON.GUI.TextBlock();
    selLabel.text = "— No token selected —";
    selLabel.id = "selLabel";
    selLabel.height = "56px";
    selLabel.fontSize = 13;
    selLabel.color = "#b8a86a";
    selLabel.textWrapping = true;
    selLabel.paddingLeft = "8px";
    selLabel.paddingRight = "8px";
    selLabel.paddingBottom = "8px";
    panel.addControl(selLabel);

    Gui._addSeparator(panel);

    // ---- Dice section ----
    var diceHeader = new BABYLON.GUI.TextBlock();
    diceHeader.text = "DICE";
    diceHeader.height = "22px";
    diceHeader.fontSize = 11;
    diceHeader.color = "#6f6a52";
    diceHeader.paddingLeft = "10px";
    panel.addControl(diceHeader);

    var diceBtn = BABYLON.GUI.Button.CreateSimpleButton("diceBtn", "Roll d20");
    diceBtn.width = "200px";
    diceBtn.height = "44px";
    diceBtn.color = "#0a0a0f";
    diceBtn.background = "#c4a04a";
    diceBtn.fontSize = 16;
    diceBtn.fontStyle = "bold";
    diceBtn.paddingTop = "6px";
    diceBtn.paddingBottom = "10px";
    diceBtn.cornerRadius = 4;
    diceBtn.onPointerClickObservable.add(function () {
      VTT.Dice.rollD20(scene, cfg, envHandles, function (result) {
        Gui.flash("Rolled: " + result + "!");
      });
    });
    panel.addControl(diceBtn);

    Gui._addSeparator(panel);

    // ---- Fog of war controls ----
    var fogHeader = new BABYLON.GUI.TextBlock();
    fogHeader.text = "FOG OF WAR";
    fogHeader.height = "22px";
    fogHeader.fontSize = 11;
    fogHeader.color = "#6f6a52";
    fogHeader.paddingLeft = "10px";
    panel.addControl(fogHeader);

    var revealAllBtn = BABYLON.GUI.Button.CreateSimpleButton("revealAll", "Reveal All");
    revealAllBtn.width = "200px";
    revealAllBtn.height = "34px";
    revealAllBtn.color = "#cdbf8e";
    revealAllBtn.background = "#2a251a";
    revealAllBtn.fontSize = 13;
    revealAllBtn.paddingTop = "4px";
    revealAllBtn.cornerRadius = 4;
    revealAllBtn.onPointerClickObservable.add(function () {
      envHandles.fogTex.revealAll();
    });
    panel.addControl(revealAllBtn);

    var hideAllBtn = BABYLON.GUI.Button.CreateSimpleButton("hideAll", "Hide All");
    hideAllBtn.width = "200px";
    hideAllBtn.height = "34px";
    hideAllBtn.color = "#cdbf8e";
    hideAllBtn.background = "#2a251a";
    hideAllBtn.fontSize = 13;
    hideAllBtn.paddingTop = "4px";
    hideAllBtn.paddingBottom = "6px";
    hideAllBtn.cornerRadius = 4;
    hideAllBtn.onPointerClickObservable.add(function () {
      envHandles.fogTex.hideAll();
    });
    panel.addControl(hideAllBtn);

    Gui._addSeparator(panel);

    // ---- Token roster ----
    var rosterHeader = new BABYLON.GUI.TextBlock();
    rosterHeader.text = "TOKENS";
    rosterHeader.height = "22px";
    rosterHeader.fontSize = 11;
    rosterHeader.color = "#6f6a52";
    rosterHeader.paddingLeft = "10px";
    panel.addControl(rosterHeader);

    cfg.presets.forEach(function (preset) {
      var row = new BABYLON.GUI.StackPanel();
      row.isVertical = false;
      row.height = "36px";
      row.width = "210px";
      row.paddingBottom = "4px";

      var swatch = new BABYLON.GUI.Rectangle();
      swatch.width = "20px";
      swatch.height = "20px";
      swatch.background = preset.color;
      swatch.cornerRadius = 10;
      swatch.marginLeft = "6px";
      swatch.marginRight = "8px";
      swatch.thickness = 0;
      row.addControl(swatch);

      var label = new BABYLON.GUI.TextBlock();
      label.text = preset.name;
      label.width = "120px";
      label.height = "28px";
      label.fontSize = 13;
      label.color = "#cdbf8e";
      label.textHorizontalAlignment = BABYLON.GUI.Control.HORIZONTAL_ALIGNMENT_LEFT;
      label.paddingTop = "4px";
      row.addControl(label);

      var addBtn = BABYLON.GUI.Button.CreateSimpleButton("add_" + preset.name, "+");
      addBtn.width = "30px";
      addBtn.height = "28px";
      addBtn.color = "#0a0a0f";
      addBtn.background = "#5a8a3a";
      addBtn.fontSize = 16;
      addBtn.fontStyle = "bold";
      addBtn.cornerRadius = 4;
      addBtn.onPointerClickObservable.add(function () {
        // Find first empty cell near center
        var cell = cfg.grid.cellSize;
        var n = cfg.grid.cells;
        var placed = false;
        for (var r = 0; r < n && !placed; r++) {
          for (var c = 0; c < n && !placed; c++) {
            var occupied = VTT.Token.getList().some(function (t) {
              return t.gx === c && t.gy === r;
            });
            if (!occupied) {
              VTT.Token.create(scene, cfg, preset, c, r, envHandles);
              placed = true;
            }
          }
        }
      });
      row.addControl(addBtn);

      panel.addControl(row);
    });

    Gui._addSeparator(panel);

    // ---- Camera reset ----
    var resetBtn = BABYLON.GUI.Button.CreateSimpleButton("resetCam", "Reset Camera");
    resetBtn.width = "200px";
    resetBtn.height = "34px";
    resetBtn.color = "#cdbf8e";
    resetBtn.background = "#2a251a";
    resetBtn.fontSize = 13;
    resetBtn.cornerRadius = 4;
    resetBtn.onPointerClickObservable.add(function () {
      var cam = scene.activeCamera;
      BABYLON.Animation.CreateAndStartAnimation(
        "camReset", cam, "radius", 60, 30,
        cam.radius, cfg.grid.cellSize * cfg.grid.cells * 1.1,
        BABYLON.Animation.ANIMATIONLOOPMODE_CONSTANT, new BABYLON.CubicEase()
      );
      BABYLON.Animation.CreateAndStartAnimation(
        "camResetAlpha", cam, "alpha", 60, 30,
        cam.alpha, -Math.PI / 2.2,
        BABYLON.Animation.ANIMATIONLOOPMODE_CONSTANT, new BABYLON.CubicEase()
      );
      BABYLON.Animation.CreateAndStartAnimation(
        "camResetBeta", cam, "beta", 60, 30,
        cam.beta, Math.PI / 3.5,
        BABYLON.Animation.ANIMATIONLOOPMODE_CONSTANT, new BABYLON.CubicEase()
      );
    });
    panel.addControl(resetBtn);

    // Delete selected
    var delBtn = BABYLON.GUI.Button.CreateSimpleButton("delSel", "Delete Selected");
    delBtn.width = "200px";
    delBtn.height = "34px";
    delBtn.color = "#e8c873";
    delBtn.background = "#5a1a1a";
    delBtn.fontSize = 13;
    delBtn.paddingTop = "6px";
    delBtn.cornerRadius = 4;
    delBtn.onPointerClickObservable.add(function () {
      var sel = VTT.Token.getSelected();
      if (sel) VTT.Token.remove(sel);
    });
    panel.addControl(delBtn);

    ui = { advancedTexture: advancedTexture, panel: panel, selLabel: selLabel };
    return ui;
  };

  // Called when token selection changes
  Gui.onTokenSelected = function (token) {
    if (!ui) return;
    if (!token) {
      ui.selLabel.text = "— No token selected —";
      ui.selLabel.color = "#8a7f5a";
    } else {
      ui.selLabel.text = "▶ " + token.preset.name + "  (" + token.preset.type + ")\n" +
        "Cell (" + token.gx + ", " + token.gy + ")";
      ui.selLabel.color = "#ffd24a";
    }
  };

  // Flash a temporary message
  Gui.flash = function (msg) {
    if (!ui) return;
    var toast = new BABYLON.GUI.TextBlock();
    toast.text = msg;
    toast.width = "260px";
    toast.height = "40px";
    toast.fontSize = 15;
    toast.color = "#ffd24a";
    toast.background = "rgba(20,15,8,0.85)";
    toast.paddingTop = "8px";
    toast.horizontalAlignment = BABYLON.GUI.Control.HORIZONTAL_ALIGNMENT_CENTER;
    toast.verticalAlignment = BABYLON.GUI.Control.VERTICAL_ALIGNMENT_TOP;
    toast.top = "20px";
    ui.advancedTexture.addControl(toast);
    setTimeout(function () {
      BABYLON.Animation.CreateAndStartAnimation(
        "toastFade", toast, "alpha", 60, 30,
        1, 0, BABYLON.Animation.ANIMATIONLOOPMODE_CONSTANT, new BABYLON.CubicEase()
      );
      setTimeout(function () { ui.advancedTexture.removeControl(toast); }, 600);
    }, 1200);
  };

  Gui._addSeparator = function (panel) {
    var sep = new BABYLON.GUI.Rectangle();
    sep.height = "1px";
    sep.width = "210px";
    sep.background = "#3a3520";
    sep.thickness = 0;
    sep.marginTop = "6px";
    sep.marginBottom = "8px";
    panel.addControl(sep);
  };

  return Gui;
})();