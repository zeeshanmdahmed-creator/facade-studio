/**
 * materials.js — 18 Wall Finishes, 28 Material Swatches & Glass Tints
 * Generates crisp offline SVG <pattern> and <linearGradient> definitions.
 */
(function (global) {
  const FS = (global.FacadeStudio = global.FacadeStudio || {});

  // 18 Architectural Wall Finishes
  const WALL_FINISHES = [
    { id: "wf-smooth-white", name: "Smooth White Plaster", color: "#F2EFE9", pattern: "none" },
    { id: "wf-warm-cream", name: "Warm Cream Stucco", color: "#E8DFC8", pattern: "stucco" },
    { id: "wf-sand-beige", name: "Sandstone Beige", color: "#D6C5A9", pattern: "stucco" },
    { id: "wf-light-grey", name: "Architectural Grey", color: "#CFD4D8", pattern: "none" },
    { id: "wf-slate-grey", name: "Slate Charcoal Paint", color: "#4A5158", pattern: "none" },
    { id: "wf-terracotta", name: "Terracotta Plaster", color: "#C47557", pattern: "stucco" },
    { id: "wf-sage-olive", name: "Sage Olive Exterior", color: "#9AA692", pattern: "none" },
    { id: "wf-exposed-concrete", name: "Exposed Concrete", color: "#9E9E98", pattern: "concrete" },
    { id: "wf-red-brick", name: "Exposed Red Brick", color: "#A44B3A", pattern: "brick" },
    { id: "wf-wirecut-brick", name: "Wirecut Buff Brick", color: "#C5986D", pattern: "brick" },
    { id: "wf-ashlar-stone", name: "Ashlar Stone Cladding", color: "#8B857B", pattern: "stone" },
    { id: "wf-dholpur-stone", name: "Dholpur Pink Stone", color: "#C89B8B", pattern: "stone" },
    { id: "wf-travertine", name: "Travertine Tile", color: "#DFD3BE", pattern: "tile" },
    { id: "wf-marble-white", name: "White Marble Cladding", color: "#EBEAE6", pattern: "marble" },
    { id: "wf-granite-dark", name: "Flamed Black Granite", color: "#34383E", pattern: "concrete" },
    { id: "wf-teak-slats", name: "Teak Wood Slats", color: "#9C6639", pattern: "wood" },
    { id: "wf-groove-plaster", name: "Grooved Band Plaster", color: "#DFDDD7", pattern: "groove" },
    { id: "wf-acp-metallic", name: "Brushed ACP Cladding", color: "#76828E", pattern: "acp" }
  ];

  // 28 Material Swatches (selectable for any placed element)
  const MATERIAL_SWATCHES = [
    { id: "sw-pure-white", name: "Pure White", color: "#F4F4F2", pattern: "none" },
    { id: "sw-ivory", name: "Ivory Cream", color: "#EAE0CC", pattern: "none" },
    { id: "sw-sandstone", name: "Golden Sandstone", color: "#D6BC8D", pattern: "stone" },
    { id: "sw-warm-taupe", name: "Warm Taupe", color: "#BCAE9E", pattern: "stucco" },
    { id: "sw-cool-grey", name: "Cool Cement Grey", color: "#A5ADB5", pattern: "concrete" },
    { id: "sw-graphite", name: "Graphite Matte", color: "#3B4046", pattern: "none" },
    { id: "sw-obsidian", name: "Matte Black Metal", color: "#1E2227", pattern: "none" },
    { id: "sw-teak", name: "Natural Teak Wood", color: "#9D6336", pattern: "wood" },
    { id: "sw-walnut", name: "Dark Walnut Wood", color: "#5C3A24", pattern: "wood" },
    { id: "sw-oak", name: "Honey Oak Wood", color: "#C89763", pattern: "wood" },
    { id: "sw-cedar", name: "Red Cedar Wood", color: "#A65734", pattern: "wood" },
    { id: "sw-red-brick", name: "Classic Red Brick", color: "#A34836", pattern: "brick" },
    { id: "sw-exposed-brick", name: "Rustic Exposed Brick", color: "#8E4332", pattern: "brick" },
    { id: "sw-painted-brick", name: "White Painted Brick", color: "#E6E2DA", pattern: "brick" },
    { id: "sw-grey-brick", name: "Charcoal Brick", color: "#56595E", pattern: "brick" },
    { id: "sw-limestone", name: "Cream Limestone", color: "#D7CCB8", pattern: "stone" },
    { id: "sw-marble", name: "Carrara Marble", color: "#ECEBE7", pattern: "marble" },
    { id: "sw-slate-stone", name: "Dark Slate Stone", color: "#5D6268", pattern: "stone" },
    { id: "sw-stacked-stone", name: "Rustic Stacked Stone", color: "#8E7E6C", pattern: "stone" },
    { id: "sw-granite-black", name: "Black Granite", color: "#2A2D32", pattern: "concrete" },
    { id: "sw-ceramic-tile", name: "Ceramic Grid Tile", color: "#D4D8DC", pattern: "tile" },
    { id: "sw-terracotta-tile", name: "Terracotta Roof Tile", color: "#B85838", pattern: "roof-tile" },
    { id: "sw-metal-roof", name: "Standing Seam Metal", color: "#4D5A68", pattern: "metal-rib" },
    { id: "sw-acp-silver", name: "Silver Metallic ACP", color: "#B5BFC9", pattern: "acp" },
    { id: "sw-acp-copper", name: "Copper Bronze ACP", color: "#9E6A4C", pattern: "acp" },
    { id: "sw-acp-champagne", name: "Champagne Gold ACP", color: "#C9B38C", pattern: "acp" },
    { id: "sw-ss-steel", name: "Brushed Stainless Steel", color: "#C5CDD4", pattern: "none" },
    { id: "sw-terracotta-jaali", name: "Terracotta Jaali", color: "#C46D4E", pattern: "jaali" }
  ];

  // Glass Tint Gradients (referenced by parametric generators)
  const GLASS_TINTS = {
    clear: "url(#grad-glass-clear)",
    blue: "url(#grad-glass-blue)",
    bronze: "url(#grad-glass-bronze)",
    green: "url(#grad-glass-green)",
    dark: "url(#grad-glass-dark)",
    frosted: "url(#grad-glass-frosted)"
  };

  function getWallFinish(id) {
    return WALL_FINISHES.find((f) => f.id === id) || WALL_FINISHES[0];
  }

  function getSwatch(id) {
    return MATERIAL_SWATCHES.find((s) => s.id === id) || MATERIAL_SWATCHES[0];
  }

  function getFillUrl(item) {
    if (!item) return "#EAE0CC";
    if (!item.pattern || item.pattern === "none") return item.color;
    return `url(#pat-${item.id})`;
  }

  function getGlassFill(tintKey) {
    return GLASS_TINTS[tintKey] || GLASS_TINTS.clear;
  }

  function buildSvgDefsMarkup() {
    const allItems = [...WALL_FINISHES, ...MATERIAL_SWATCHES];
    let defs = `
      <pattern id="pat-earth-hatch" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <line x1="0" y1="0" x2="0" y2="12" stroke="#5A5248" stroke-width="1.2" />
      </pattern>

      <!-- 6 Architectural Glass Tint Gradients -->
      <linearGradient id="grad-glass-clear" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#D4EEFF" stop-opacity="0.92" />
        <stop offset="50%" stop-color="#87BEE0" stop-opacity="0.88" />
        <stop offset="100%" stop-color="#5386A8" stop-opacity="0.94" />
      </linearGradient>
      <linearGradient id="grad-glass-blue" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#76A9D4" stop-opacity="0.94" />
        <stop offset="50%" stop-color="#3E6E99" stop-opacity="0.92" />
        <stop offset="100%" stop-color="#224466" stop-opacity="0.96" />
      </linearGradient>
      <linearGradient id="grad-glass-bronze" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#BFA181" stop-opacity="0.92" />
        <stop offset="50%" stop-color="#7D6248" stop-opacity="0.92" />
        <stop offset="100%" stop-color="#4A3828" stop-opacity="0.95" />
      </linearGradient>
      <linearGradient id="grad-glass-green" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#9BD1C0" stop-opacity="0.92" />
        <stop offset="50%" stop-color="#589483" stop-opacity="0.92" />
        <stop offset="100%" stop-color="#2F5E51" stop-opacity="0.95" />
      </linearGradient>
      <linearGradient id="grad-glass-dark" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#566370" stop-opacity="0.95" />
        <stop offset="50%" stop-color="#2E3640" stop-opacity="0.95" />
        <stop offset="100%" stop-color="#171C22" stop-opacity="0.98" />
      </linearGradient>
      <linearGradient id="grad-glass-frosted" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#EBF3F7" stop-opacity="0.94" />
        <stop offset="100%" stop-color="#C8D6DF" stop-opacity="0.94" />
      </linearGradient>

      <!-- Solar Cell & Jaali Patterns -->
      <pattern id="pat-solar" width="12" height="12" patternUnits="userSpaceOnUse">
        <rect width="12" height="12" fill="#1C3154" />
        <path d="M12 0 L0 0 0 12" fill="none" stroke="#6B93C9" stroke-width="0.6" />
      </pattern>
      <pattern id="pat-jaali-geo" width="12" height="12" patternUnits="userSpaceOnUse">
        <rect width="12" height="12" fill="rgba(20,20,20,0.45)" />
        <polygon points="6,1 11,6 6,11 1,6" fill="none" stroke="rgba(255,255,255,0.6)" stroke-width="1.2"/>
        <circle cx="6" cy="6" r="1.4" fill="rgba(255,255,255,0.4)"/>
      </pattern>
      <pattern id="pat-jaali-floral" width="16" height="16" patternUnits="userSpaceOnUse">
        <rect width="16" height="16" fill="rgba(20,20,20,0.42)" />
        <circle cx="8" cy="8" r="5" fill="none" stroke="rgba(255,255,255,0.55)" stroke-width="1"/>
        <circle cx="0" cy="0" r="5" fill="none" stroke="rgba(255,255,255,0.45)" stroke-width="0.9"/>
        <circle cx="16" cy="16" r="5" fill="none" stroke="rgba(255,255,255,0.45)" stroke-width="0.9"/>
        <circle cx="16" cy="0" r="5" fill="none" stroke="rgba(255,255,255,0.45)" stroke-width="0.9"/>
        <circle cx="0" cy="16" r="5" fill="none" stroke="rgba(255,255,255,0.45)" stroke-width="0.9"/>
      </pattern>
    `;

    for (const item of allItems) {
      if (!item.pattern || item.pattern === "none") continue;
      const pid = `pat-${item.id}`;
      const c = item.color;

      if (item.pattern === "brick") {
        defs += `<pattern id="${pid}" width="20" height="10" patternUnits="userSpaceOnUse"><rect width="20" height="10" fill="${c}" /><path d="M0 5 H20 M10 0 V5 M0 5 V10 M20 5 V10" stroke="rgba(255,255,255,0.28)" stroke-width="0.8" fill="none"/><path d="M0 10 H20" stroke="rgba(0,0,0,0.22)" stroke-width="0.6" fill="none"/></pattern>`;
      } else if (item.pattern === "stone") {
        defs += `<pattern id="${pid}" width="28" height="16" patternUnits="userSpaceOnUse"><rect width="28" height="16" fill="${c}" /><rect x="0" y="0" width="16" height="8" fill="rgba(255,255,255,0.06)" stroke="rgba(0,0,0,0.25)" stroke-width="0.7"/><rect x="16" y="0" width="12" height="8" fill="rgba(0,0,0,0.06)" stroke="rgba(0,0,0,0.25)" stroke-width="0.7"/><rect x="0" y="8" width="10" height="8" fill="rgba(0,0,0,0.08)" stroke="rgba(0,0,0,0.25)" stroke-width="0.7"/><rect x="10" y="8" width="18" height="8" fill="rgba(255,255,255,0.04)" stroke="rgba(0,0,0,0.25)" stroke-width="0.7"/></pattern>`;
      } else if (item.pattern === "marble") {
        defs += `<pattern id="${pid}" width="32" height="32" patternUnits="userSpaceOnUse"><rect width="32" height="32" fill="${c}" /><path d="M0 8 Q12 14 20 6 T32 16" fill="none" stroke="rgba(120,120,120,0.22)" stroke-width="1"/><path d="M4 28 Q16 20 28 26" fill="none" stroke="rgba(140,140,140,0.16)" stroke-width="0.8"/><path d="M32 0 H0 V32" fill="none" stroke="rgba(0,0,0,0.12)" stroke-width="0.6"/></pattern>`;
      } else if (item.pattern === "wood") {
        defs += `<pattern id="${pid}" width="10" height="24" patternUnits="userSpaceOnUse"><rect width="10" height="24" fill="${c}" /><line x1="0" y1="0" x2="0" y2="24" stroke="rgba(0,0,0,0.28)" stroke-width="1"/><line x1="5" y1="0" x2="5" y2="24" stroke="rgba(255,255,255,0.09)" stroke-width="0.7"/></pattern>`;
      } else if (item.pattern === "tile") {
        defs += `<pattern id="${pid}" width="16" height="16" patternUnits="userSpaceOnUse"><rect width="16" height="16" fill="${c}" /><path d="M16 0 H0 V16" fill="none" stroke="rgba(0,0,0,0.2)" stroke-width="0.7"/></pattern>`;
      } else if (item.pattern === "acp") {
        defs += `<pattern id="${pid}" width="24" height="16" patternUnits="userSpaceOnUse"><rect width="24" height="16" fill="${c}" /><rect x="1" y="1" width="22" height="14" fill="rgba(255,255,255,0.06)" stroke="rgba(0,0,0,0.35)" stroke-width="0.9"/></pattern>`;
      } else if (item.pattern === "stucco") {
        defs += `<pattern id="${pid}" width="14" height="14" patternUnits="userSpaceOnUse"><rect width="14" height="14" fill="${c}" /><circle cx="3" cy="4" r="0.6" fill="rgba(0,0,0,0.12)" /><circle cx="10" cy="9" r="0.6" fill="rgba(0,0,0,0.1)" /><circle cx="7" cy="2" r="0.5" fill="rgba(255,255,255,0.16)" /></pattern>`;
      } else if (item.pattern === "concrete") {
        defs += `<pattern id="${pid}" width="28" height="20" patternUnits="userSpaceOnUse"><rect width="28" height="20" fill="${c}" /><path d="M28 0 H0 V20" fill="none" stroke="rgba(0,0,0,0.18)" stroke-width="0.7"/><circle cx="5" cy="5" r="0.8" fill="rgba(0,0,0,0.22)" /><circle cx="23" cy="5" r="0.8" fill="rgba(0,0,0,0.22)" /><circle cx="5" cy="15" r="0.8" fill="rgba(0,0,0,0.22)" /><circle cx="23" cy="15" r="0.8" fill="rgba(0,0,0,0.22)" /></pattern>`;
      } else if (item.pattern === "groove") {
        defs += `<pattern id="${pid}" width="20" height="8" patternUnits="userSpaceOnUse"><rect width="20" height="8" fill="${c}" /><line x1="0" y1="7" x2="20" y2="7" stroke="rgba(0,0,0,0.25)" stroke-width="1"/><line x1="0" y1="6" x2="20" y2="6" stroke="rgba(255,255,255,0.35)" stroke-width="0.6"/></pattern>`;
      } else if (item.pattern === "roof-tile") {
        defs += `<pattern id="${pid}" width="12" height="10" patternUnits="userSpaceOnUse"><rect width="12" height="10" fill="${c}" /><path d="M0 10 Q6 4 12 10" fill="none" stroke="rgba(0,0,0,0.32)" stroke-width="1"/></pattern>`;
      } else if (item.pattern === "metal-rib") {
        defs += `<pattern id="${pid}" width="10" height="16" patternUnits="userSpaceOnUse"><rect width="10" height="16" fill="${c}" /><line x1="2" y1="0" x2="2" y2="16" stroke="rgba(255,255,255,0.22)" stroke-width="1"/><line x1="3.5" y1="0" x2="3.5" y2="16" stroke="rgba(0,0,0,0.35)" stroke-width="1"/></pattern>`;
      } else if (item.pattern === "jaali") {
        defs += `<pattern id="${pid}" width="12" height="12" patternUnits="userSpaceOnUse"><rect width="12" height="12" fill="${c}" /><polygon points="6,1 11,6 6,11 1,6" fill="rgba(20,20,20,0.55)" stroke="rgba(255,255,255,0.18)" stroke-width="0.5"/></pattern>`;
      }
    }
    return defs;
  }

  FS.Materials = {
    WALL_FINISHES,
    MATERIAL_SWATCHES,
    getWallFinish,
    getSwatch,
    getFillUrl,
    getGlassFill,
    buildSvgDefsMarkup
  };
})(window);
