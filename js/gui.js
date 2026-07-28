// gui.js — BoxIt: paper sidebar, ink serif text, brass sharp-corner buttons, wax seal swatches
VTT.Gui = (function () {
  var Gui = {};
  var ui;

  Gui.create = function (scene, cfg, envHandles) {
    var advancedTexture = BABYLON.GUI.AdvancedDynamicTexture.CreateFullscreenUI("UI", true, scene);
    var P = cfg.paper;

    // ---- Main panel (right sidebar — parchment) ----
    var panel = new BABYLON.GUI.StackPanel();
    panel.width = "250px";
    panel.height = "100%";
    panel.paddingRight = "12px";
    panel.paddingTop = "12px";
    panel.paddingBottom = "12px";
    panel.horizontalAlignment = BABYLON.GUI.Control.HORIZONTAL_ALIGNMENT_RIGHT;
    panel.verticalAlignment = BABYLON.GUI.Control.VERTICAL_ALIGNMENT_TOP;
    panel.background = "rgba(232,216,184,0.92)";
    panel.color = P.ink;
    panel.isPointerBlocker = true;
    advancedTexture.addControl(panel);

    // Title — serif, ink
    var title = new BABYLON.GUI.TextBlock();
    title.text = "VTT";
    title.height = "36px";
    title.fontSize = 24;
    title.color = P.ink;
    title.fontFamily = "Georgia, 'Times New Roman', serif";
    title.fontStyle = "bold";
    title.paddingTop = "10px";
    panel.addControl(title);

    var subtitle = new BABYLON.GUI.TextBlock();
    subtitle.text = "Tabletop · BoxIt";
    subtitle.height = "18px";
    subtitle.fontSize = 12;
    subtitle.color = P.inkLight;
    subtitle.fontFamily = "Georgia, serif";
    subtitle.paddingBottom = "10px";
    panel.addControl(subtitle);

    Gui._addSeparator(panel, P);

    // ---- Selected token info ----
    var selLabel = new BABYLON.GUI.TextBlock();
    selLabel.text = "— No token selected —";
    selLabel.id = "selLabel";
    selLabel.height = "50px";
    selLabel.fontSize = 13;
    selLabel.color = P.inkLight;
    selLabel.fontFamily = "Georgia, serif";
    selLabel.textWrapping = true;
    selLabel.paddingLeft = "10px";
    selLabel.paddingRight = "10px";
    selLabel.paddingBottom = "8px";
    panel.addControl(selLabel);

    Gui._addSeparator(panel, P);

    // ---- Dice section ----
    Gui._addHeader(panel, "DICE", P);
    var diceBtn = Gui._brassButton("diceBtn", "Roll d20", P);
    diceBtn.onPointerClickObservable.add(function () {
      VTT.Dice.rollD20(scene, cfg, envHandles, function (result) {
        Gui.flash("Rolled: " + result, P);
      });
    });
    panel.addControl(diceBtn);

    Gui._addSeparator(panel, P);

    // ---- Fog of war ----
    Gui._addHeader(panel, "FOG OF WAR", P);
    var revealAllBtn = Gui._inkButton("revealAll", "Reveal All", P);
    revealAllBtn.onPointerClickObservable.add(function () {
      envHandles.fogTex.revealAll();
    });
    panel.addControl(revealAllBtn);

    var hideAllBtn = Gui._inkButton("hideAll", "Hide All", P);
    hideAllBtn.onPointerClickObservable.add(function () {
      envHandles.fogTex.hideAll();
    });
    panel.addControl(hideAllBtn);

    Gui._addSeparator(panel, P);

    // ---- Token roster ----
    Gui._addHeader(panel, "TOKENS", P);
    cfg.presets.forEach(function (preset) {
      var row = new BABYLON.GUI.StackPanel();
      row.isVertical = false;
      row.height = "34px";
      row.width = "220px";
      row.paddingBottom = "4px";

      // Wax seal swatch (circle)
      var swatch = new BABYLON.GUI.Ellipse();
      swatch.width = "22px";
      swatch.height = "22px";
      swatch.background = preset.color;
      swatch.color = P.ink;
      swatch.thickness = 1.5;
      swatch.marginLeft = "8px";
      swatch.marginRight = "10px";
      row.addControl(swatch);

      var label = new BABYLON.GUI.TextBlock();
      label.text = preset.name;
      label.width = "120px";
      label.height = "28px";
      label.fontSize = 14;
      label.color = P.ink;
      label.fontFamily = "Georgia, serif";
      label.textHorizontalAlignment = BABYLON.GUI.Control.HORIZONTAL_ALIGNMENT_LEFT;
      label.paddingTop = "3px";
      row.addControl(label);

      var addBtn = Gui._brassButton("add_" + preset.name, "+", P, "30px", "28px", 14);
      addBtn.onPointerClickObservable.add(function () {
        var cell = cfg.grid.cellSize;
        var n = cfg.grid.cells;
        var placed = false;
        for (var r = 0; r < n && !placed; r++) {
          for (var c = 0; c < n && !placed; c++) {
            var occupied = VTT.Token.getList().some(function (t) { return t.gx === c && t.gy === r; });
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

    Gui._addSeparator(panel, P);

    // ---- Camera + delete ----
    var resetBtn = Gui._inkButton("resetCam", "Reset Camera", P);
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

    var delBtn = Gui._inkButton("delSel", "Delete Selected", P);
    delBtn.background = "rgba(120,60,50,0.85)";
    delBtn.color = "#f0e0c8";
    delBtn.onPointerClickObservable.add(function () {
      var sel = VTT.Token.getSelected();
      if (sel) VTT.Token.remove(sel);
    });
    panel.addControl(delBtn);

    ui = { advancedTexture: advancedTexture, panel: panel, selLabel: selLabel };
    return ui;
  };

  Gui.onTokenSelected = function (token) {
    if (!ui) return;
    if (!token) {
      ui.selLabel.text = "— No token selected —";
      ui.selLabel.color = "#6a5a4a";
    } else {
      ui.selLabel.text = "▶ " + token.preset.name + "  (" + token.preset.type + ")\n" +
        "Cell (" + token.gx + ", " + token.gy + ")";
      ui.selLabel.color = "#3a2a1e";
    }
  };

  Gui.flash = function (msg, P) {
    if (!ui) return;
    var toast = new BABYLON.GUI.TextBlock();
    toast.text = msg;
    toast.width = "260px";
    toast.height = "38px";
    toast.fontSize = 16;
    toast.color = P ? P.ink : "#3a2a1e";
    toast.fontFamily = "Georgia, serif";
    toast.background = "rgba(232,216,184,0.94)";
    toast.paddingTop = "8px";
    toast.horizontalAlignment = BABYLON.GUI.Control.HORIZONTAL_ALIGNMENT_CENTER;
    toast.verticalAlignment = BABYLON.GUI.Control.VERTICAL_ALIGNMENT_TOP;
    toast.top = "20px";
    ui.advancedTexture.addControl(toast);
    setTimeout(function () {
      BABYLON.Animation.CreateAndStartAnimation(
        "toastFade", toast, "alpha", 60, 25,
        1, 0, BABYLON.Animation.ANIMATIONLOOPMODE_CONSTANT, new BABYLON.CubicEase()
      );
      setTimeout(function () { ui.advancedTexture.removeControl(toast); }, 550);
    }, 1000);
  };

  // ---- Helpers ----
  Gui._addSeparator = function (panel, P) {
    var sep = new BABYLON.GUI.Rectangle();
    sep.height = "1px";
    sep.width = "220px";
    sep.background = "rgba(58,42,28,0.25)";
    sep.thickness = 0;
    sep.marginTop = "6px";
    sep.marginBottom = "8px";
    panel.addControl(sep);
  };

  Gui._addHeader = function (panel, text, P) {
    var h = new BABYLON.GUI.TextBlock();
    h.text = text;
    h.height = "20px";
    h.fontSize = 10;
    h.color = P.inkLight;
    h.fontFamily = "Georgia, serif";
    h.paddingLeft = "10px";
    h.paddingBottom = "4px";
    panel.addControl(h);
  };

  // Brass button — sharp corners, gold fill, dark ink text
  Gui._brassButton = function (name, text, P, w, h, fs) {
    var btn = BABYLON.GUI.Button.CreateSimpleButton(name, text);
    btn.width = w || "210px";
    btn.height = h || "38px";
    btn.color = "#3a2a1e";
    btn.background = P.brass;
    btn.fontSize = fs || 15;
    btn.fontFamily = "Georgia, serif";
    btn.fontStyle = "bold";
    btn.cornerRadius = 0; // sharp corners
    btn.paddingTop = "4px";
    btn.paddingBottom = "4px";
    return btn;
  };

  // Ink button — transparent with ink border, serif text
  Gui._inkButton = function (name, text, P) {
    var btn = BABYLON.GUI.Button.CreateSimpleButton(name, text);
    btn.width = "210px";
    btn.height = "34px";
    btn.color = P.ink;
    btn.background = "rgba(58,42,28,0.05)";
    btn.fontSize = 14;
    btn.fontFamily = "Georgia, serif";
    btn.cornerRadius = 0;
    btn.thickness = 1.5;
    btn.paddingTop = "3px";
    btn.paddingBottom = "3px";
    return btn;
  };

  return Gui;
})();