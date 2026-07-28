// VTT configuration — BoxIt aesthetic: carta, inchiostro, ceralacca, ottone
window.VTT = window.VTT || {};
VTT.Config = {
  grid: {
    cellSize: 2,
    cells: 16,
  },
  // BoxIt palette
  colors: {
    hero:    "#8b4a3e",   // wax red-brown
    goblin:  "#4a6b3a",   // wax moss-green
    orc:     "#5c3a2e",   // wax dark-umber
    wizard:  "#6b4a7a",   // wax purple
    archer:  "#9a7838",   // wax gold-amber
    select:  "#3a2a1e",   // ink selection
  },
  // token presets — wax seal colors
  presets: [
    { type: "hero",   name: "Aldric",   color: "#8b4a3e" },
    { type: "wizard", name: "Mira",     color: "#6b4a7a" },
    { type: "archer", name: "Soren",    color: "#9a7838" },
    { type: "goblin", name: "Snik",     color: "#4a6b3a" },
    { type: "orc",    name: "Grommash", color: "#5c3a2e" },
    { type: "goblin", name: "Grak",     color: "#4a6b3a" },
  ],
  // BoxIt material constants
  paper: {
    base:   "#e8d8b8",   // parchment cream
    dark:   "#c8b890",   // aged edge
    ink:    "#2a1e14",   // ink brown-black
    inkLight: "#6a5a4a", // faded ink
    brass:  "#9a8038",   // brass gold
    brassD: "#6a5018",   // dark brass
    wax:    "#8b4a3e",   // wax red
  },
};