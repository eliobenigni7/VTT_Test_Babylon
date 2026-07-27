// VTT configuration — pure data, no Babylon deps so it loads before anything.
window.VTT = window.VTT || {};
VTT.Config = {
  grid: {
    cellSize: 2,    // world units per grid cell
    cells: 16,      // 16x16 battle map
  },
  // team / token colors as hex (converted to Color3 where needed)
  colors: {
    hero:    "#46a0ff",
    goblin:  "#4dd44d",
    orc:     "#e03b3b",
    wizard:  "#b347e0",
    archer:  "#ffb024",
    select:  "#ffd24a",
  },
  // token presets shown in the sidebar
  presets: [
    { type: "hero",   name: "Aldric",   color: "#46a0ff" },
    { type: "wizard", name: "Mira",     color: "#b347e0" },
    { type: "archer", name: "Soren",    color: "#ffb024" },
    { type: "goblin", name: "Snik",     color: "#4dd44d" },
    { type: "orc",    name: "Grommash", color: "#e03b3b" },
    { type: "goblin", name: "Grak",     color: "#4dd44d" },
  ],
  envUrl: "https://cdn.babylonjs.com/assets/environments/environment.spec.env",
};