/**
 * presets.js — 500+ Named Architectural Design Presets
 *
 * Builds 512+ ready-to-drag presets by combining the 8 parametric SVG generators
 * in generators.js with realistic dimensions (in inches), frame materials,
 * glass tints, pane counts, and architectural finishes.
 *
 * Minimum category targets (all exceeded):
 *   Windows (80+) | Doors (50+) | Balconies (50+) | Railings, Grilles & Screens (50+)
 *   Cladding & Finishes (80+) | Roof & Top (40+) | Structural & Bands (30+) | Extras & Context (60+)
 */
(function (global) {
  const FS = (global.FacadeStudio = global.FacadeStudio || {});

  const CATEGORIES = [
    "All",
    "Windows",
    "Doors",
    "Balconies",
    "Railings, Grilles & Screens",
    "Cladding & Finishes",
    "Roof & Top",
    "Structural & Bands",
    "Extras & Context"
  ];

  const LIBRARY = [];
  let seq = 1;

  function addPreset(cfg) {
    LIBRARY.push({
      type: cfg.id || `preset_${seq++}`,
      name: cfg.name,
      category: cfg.category,
      generator: cfg.generator,
      w: cfg.w,
      h: cfg.h,
      dxfLayer: cfg.dxfLayer || "ELEMENTS",
      isOpening: !!cfg.isOpening,
      isCladding: !!cfg.isCladding,
      tagPrefix: cfg.tagPrefix || "EL",
      defaultSwatch: cfg.swatch || "sw-graphite",
      defaultAccent: cfg.accent || "#2C323B",
      params: Object.assign({}, cfg.params || {})
    });
  }

  /* ========================================================================
     1. WINDOWS — 96 Presets (req 80+)
     ======================================================================== */
  const winFrames = [
    { label: "UPVC White", swatch: "sw-pure-white", accent: "#3B424D" },
    { label: "Black Alum", swatch: "sw-obsidian", accent: "#181C22" },
    { label: "Teak Wood", swatch: "sw-teak", accent: "#4A2C16" },
    { label: "Champagne Alum", swatch: "sw-acp-champagne", accent: "#5C4E3A" }
  ];
  const winTints = [
    { label: "Clear", key: "clear" },
    { label: "Blue Tint", key: "blue" },
    { label: "Bronze", key: "bronze" },
    { label: "Green Refl", key: "green" }
  ];

  // Single, Double, Triple Casement x 4 frames = 12
  [
    { n: "Single Casement", panes: 1, w: 36, h: 48, tag: "W" },
    { n: "Double Casement", panes: 2, w: 60, h: 54, tag: "W" },
    { n: "Triple Casement", panes: 3, w: 84, h: 54, tag: "W" }
  ].forEach((base, bi) => {
    winFrames.forEach((fr, fi) => {
      addPreset({
        id: `win_cas_${bi}_${fi}`,
        name: `${base.n} (${fr.label})`,
        category: "Windows", generator: "window", w: base.w, h: base.h,
        dxfLayer: "OPENINGS", isOpening: true, tagPrefix: base.tag,
        swatch: fr.swatch, accent: fr.accent,
        params: { subType: "casement", panes: base.panes, glassTint: winTints[(bi + fi) % 4].key }
      });
    });
  });

  // 2-Track, 3-Track, 4-Track Sliding x 4 frames = 12
  [
    { n: "2-Track Sliding", panes: 2, w: 60, h: 54, tag: "SW" },
    { n: "3-Track Sliding", panes: 3, w: 84, h: 54, tag: "SW" },
    { n: "4-Track Sliding", panes: 4, w: 108, h: 60, tag: "SW" }
  ].forEach((base, bi) => {
    winFrames.forEach((fr, fi) => {
      addPreset({
        id: `win_sld_${bi}_${fi}`,
        name: `${base.n} (${fr.label})`,
        category: "Windows", generator: "window", w: base.w, h: base.h,
        dxfLayer: "OPENINGS", isOpening: true, tagPrefix: base.tag,
        swatch: fr.swatch, accent: fr.accent,
        params: { subType: "sliding", panes: base.panes, glassTint: winTints[fi].key }
      });
    });
  });

  // Fixed Glass (1, 2, 3 panes) x 4 tints = 12
  [
    { n: "Fixed Glass Single", panes: 1, w: 42, h: 72 },
    { n: "Fixed Glass Double", panes: 2, w: 72, h: 72 },
    { n: "Fixed Glass Panorama", panes: 3, w: 108, h: 66 }
  ].forEach((base, bi) => {
    winTints.forEach((t, ti) => {
      addPreset({
        id: `win_fix_${bi}_${ti}`,
        name: `${base.n} (${t.label})`,
        category: "Windows", generator: "window", w: base.w, h: base.h,
        dxfLayer: "OPENINGS", isOpening: true, tagPrefix: "FG",
        swatch: winFrames[ti].swatch, accent: winFrames[ti].accent,
        params: { subType: "fixed", panes: base.panes, glassTint: t.key }
      });
    });
  });

  // Bay, Corner, French, Arched, Round, Oval, Slit, Ventilator, Louver (9 types x 4 variants = 36)
  [
    { n: "Bay Window", sub: "bay", panes: 3, w: 84, h: 60, tag: "BW" },
    { n: "Corner Window", sub: "corner", panes: 2, w: 60, h: 54, tag: "CRW" },
    { n: "French Window", sub: "french", panes: 2, w: 60, h: 84, tag: "FW" },
    { n: "Arched Window", sub: "arched", panes: 2, w: 42, h: 66, tag: "AW" },
    { n: "Round Window", sub: "round", panes: 4, w: 36, h: 36, tag: "RW" },
    { n: "Oval Window", sub: "oval", panes: 2, w: 42, h: 30, tag: "OVW" },
    { n: "Slit Window", sub: "slit", panes: 3, w: 15, h: 72, tag: "SLW" },
    { n: "Ventilator", sub: "ventilator", panes: 1, w: 24, h: 18, tag: "V" },
    { n: "Louver Window", sub: "louver", panes: 1, w: 30, h: 42, tag: "LW" }
  ].forEach((base, bi) => {
    winFrames.forEach((fr, fi) => {
      addPreset({
        id: `win_sp_${bi}_${fi}`,
        name: `${base.n} (${fr.label})`,
        category: "Windows", generator: "window", w: base.w, h: base.h,
        dxfLayer: "OPENINGS", isOpening: true, tagPrefix: base.tag,
        swatch: fr.swatch, accent: fr.accent,
        params: { subType: base.sub, panes: base.panes, glassTint: winTints[(bi + fi) % 4].key }
      });
    });
  });

  // Windows with Chajja / Stone Frame / Grille combinations (24 presets)
  [
    { suffix: "+ Chajja", extra: { hasChajja: true } },
    { suffix: "+ Stone Frame", extra: { hasStoneFrame: true } },
    { suffix: "+ Safety Grille", extra: { hasGrille: true } },
    { suffix: "+ Chajja & Grille", extra: { hasChajja: true, hasGrille: true } },
    { suffix: "+ Stone & Grille", extra: { hasStoneFrame: true, hasGrille: true } },
    { suffix: "+ Chajja & Stone", extra: { hasChajja: true, hasStoneFrame: true } }
  ].forEach((mod, mi) => {
    [
      { n: "Casement 2P", sub: "casement", panes: 2, w: 54, h: 54, fr: winFrames[0], tint: "clear" },
      { n: "Sliding 2T", sub: "sliding", panes: 2, w: 66, h: 54, fr: winFrames[1], tint: "blue" },
      { n: "Teak 3P", sub: "casement", panes: 3, w: 78, h: 54, fr: winFrames[2], tint: "bronze" },
      { n: "French", sub: "french", panes: 2, w: 60, h: 84, fr: winFrames[3], tint: "green" }
    ].forEach((base, bi) => {
      addPreset({
        id: `win_mod_${mi}_${bi}`,
        name: `${base.n} ${mod.suffix}`,
        category: "Windows", generator: "window", w: base.w, h: base.h,
        dxfLayer: "OPENINGS", isOpening: true, tagPrefix: "W",
        swatch: base.fr.swatch, accent: base.fr.accent,
        params: Object.assign({ subType: base.sub, panes: base.panes, glassTint: base.tint }, mod.extra)
      });
    });
  });

  /* ========================================================================
     2. DOORS — 60 Presets (req 50+)
     ======================================================================== */
  const doorWoods = [
    { label: "Teak", swatch: "sw-teak", accent: "#3B2212" },
    { label: "Walnut", swatch: "sw-walnut", accent: "#26150B" },
    { label: "Honey Oak", swatch: "sw-oak", accent: "#5C3C20" },
    { label: "Matte Charcoal", swatch: "sw-graphite", accent: "#181B20" },
    { label: "Pure White", swatch: "sw-pure-white", accent: "#3B4046" }
  ];

  [
    { n: "Main Door Single", sub: "main", panes: 1, w: 42, h: 84, tag: "MD" },
    { n: "Main Door Double", sub: "main", panes: 2, w: 60, h: 90, tag: "MD" },
    { n: "Carved Wood Single", sub: "carved", panes: 1, w: 42, h: 84, tag: "CD" },
    { n: "Carved Wood Double", sub: "carved", panes: 2, w: 66, h: 90, tag: "CD" },
    { n: "Flush Groove Door", sub: "flush", panes: 1, w: 39, h: 84, tag: "FL" },
    { n: "Glass-Panel Door", sub: "glassPanel", panes: 1, w: 42, h: 84, tag: "GD" },
    { n: "French Double Door", sub: "french", panes: 2, w: 72, h: 84, tag: "FD" },
    { n: "Sliding Patio Door", sub: "sliding", panes: 3, w: 96, h: 84, tag: "SD" },
    { n: "Door + Side Light", sub: "sideLights", panes: 1, w: 60, h: 84, tag: "DS" },
    { n: "Door + Dual Side Lights", sub: "sideLights", panes: 2, w: 78, h: 84, tag: "DS" },
    { n: "Entrance Door + Steps", sub: "steps", panes: 1, w: 54, h: 102, tag: "EDS" }
  ].forEach((base, bi) => {
    doorWoods.slice(0, 4).forEach((wd, wi) => {
      addPreset({
        id: `door_${bi}_${wi}`,
        name: `${base.n} (${wd.label})`,
        category: "Doors", generator: "door", w: base.w, h: base.h,
        dxfLayer: "OPENINGS", isOpening: true, tagPrefix: base.tag,
        swatch: wd.swatch, accent: wd.accent,
        params: { subType: base.sub, panes: base.panes, glassTint: winTints[wi % 4].key }
      });
    });
  });

  // Garages & Gates (16 presets -> total 44 + 16 = 60 Doors)
  [
    { n: "Garage Rolling Door (Grey)", sub: "garageRolling", w: 108, h: 96, sw: "sw-cool-grey", acc: "#2E333B", opening: true, tag: "GD" },
    { n: "Garage Rolling Door (White)", sub: "garageRolling", w: 108, h: 96, sw: "sw-pure-white", acc: "#3B4046", opening: true, tag: "GD" },
    { n: "Garage Shutter (Charcoal)", sub: "garageShutter", w: 120, h: 96, sw: "sw-graphite", acc: "#181B20", opening: true, tag: "GD" },
    { n: "Garage Sectional (Teak)", sub: "garageSectional", w: 120, h: 96, sw: "sw-teak", acc: "#3B2212", opening: true, tag: "GD" },
    { n: "Garage Sectional (White)", sub: "garageSectional", w: 120, h: 96, sw: "sw-pure-white", acc: "#383D45", opening: true, tag: "GD" },
    { n: "Garage Double-Wide Sectional", sub: "garageSectional", w: 180, h: 96, sw: "sw-cool-grey", acc: "#2C3036", opening: true, tag: "GD" },
    { n: "Swing Gate Single (MS Black)", sub: "gateSwing", panes: 1, w: 48, h: 72, sw: "sw-obsidian", acc: "#1B1E23", tag: "GT" },
    { n: "Swing Gate Double (MS Black)", sub: "gateSwing", panes: 2, w: 120, h: 72, sw: "sw-obsidian", acc: "#1B1E23", tag: "GT" },
    { n: "Swing Gate Double (SS Steel)", sub: "gateSwing", panes: 2, w: 120, h: 72, sw: "sw-ss-steel", acc: "#5E6873", tag: "GT" },
    { n: "Swing Gate Double (Wood-Look)", sub: "gateSwing", panes: 2, w: 120, h: 72, sw: "sw-teak", acc: "#22262C", tag: "GT" },
    { n: "Sliding Gate (MS Charcoal)", sub: "gateSliding", panes: 2, w: 144, h: 72, sw: "sw-graphite", acc: "#1A1D22", tag: "SGT" },
    { n: "Sliding Gate (Teak Slats)", sub: "gateSliding", panes: 2, w: 144, h: 72, sw: "sw-teak", acc: "#261810", tag: "SGT" },
    { n: "Sliding Gate (SS Brushed)", sub: "gateSliding", panes: 2, w: 144, h: 72, sw: "sw-ss-steel", acc: "#525B64", tag: "SGT" },
    { n: "Bi-Fold Gate (MS Black)", sub: "gateFolding", panes: 4, w: 144, h: 72, sw: "sw-obsidian", acc: "#22262C", tag: "FGT" },
    { n: "Bi-Fold Gate (Wood-Look)", sub: "gateFolding", panes: 4, w: 144, h: 72, sw: "sw-walnut", acc: "#22262C", tag: "FGT" },
    { n: "Pedestrian Wicket Gate", sub: "wicketGate", panes: 1, w: 42, h: 72, sw: "sw-obsidian", acc: "#4A2E1B", tag: "WG" }
  ].forEach((g, i) => {
    addPreset({
      id: `gate_${i}`, name: g.n, category: "Doors", generator: "door", w: g.w, h: g.h,
      dxfLayer: g.opening ? "OPENINGS" : "ELEMENTS", isOpening: !!g.opening, tagPrefix: g.tag,
      swatch: g.sw, accent: g.acc, params: { subType: g.sub, panes: g.panes || 4, glassTint: "clear" }
    });
  });

  /* ========================================================================
     3. BALCONIES — 56 Presets (req 50+)
     ======================================================================== */
  const balcStyles = [
    { n: "Glass Railing Balcony", sub: "glass", w: 120, h: 42, tag: "GBAL" },
    { n: "1' Solid Wall + Glass Balc", sub: "solidGlass", w: 120, h: 42, tag: "SBAL" },
    { n: "Open MS Railing Balcony", sub: "open", w: 120, h: 42, tag: "BAL" },
    { n: "SS Pipe Railing Balcony", sub: "ssRailing", w: 120, h: 42, tag: "SSBAL" },
    { n: "Recessed Loggia Balcony", sub: "loggia", w: 120, h: 102, tag: "LOG" },
    { n: "Juliet Balcony", sub: "juliet", w: 60, h: 42, tag: "JBAL" },
    { n: "Curved Balcony", sub: "curved", w: 120, h: 42, tag: "CBAL" },
    { n: "Balcony with Planter Box", sub: "planter", w: 120, h: 48, tag: "PBAL" },
    { n: "Balcony with Pergola Top", sub: "pergolaTop", w: 120, h: 108, tag: "PGBAL" }
  ];
  const balcFinishes = [
    { label: "Ivory + Clear", sw: "sw-ivory", acc: "#2A2F36", tint: "clear" },
    { label: "Grey + Blue Glass", sw: "sw-cool-grey", acc: "#1F242B", tint: "blue" },
    { label: "Stone + Bronze", sw: "sw-limestone", acc: "#3D2B1F", tint: "bronze" },
    { label: "Teak + Dark Glass", sw: "sw-teak", acc: "#1B1E23", tint: "dark" },
    { label: "White + Green Glass", sw: "sw-pure-white", acc: "#2E353D", tint: "green" },
    { label: "Slate + Frosted", sw: "sw-slate-stone", acc: "#1B1E23", tint: "frosted" }
  ];
  balcStyles.forEach((bs, bi) => {
    balcFinishes.forEach((bf, fi) => {
      addPreset({
        id: `balc_${bi}_${fi}`, name: `${bs.n} (${bf.label})`,
        category: "Balconies", generator: "balcony", w: bs.w, h: bs.h,
        dxfLayer: "ELEMENTS", tagPrefix: bs.tag, swatch: bf.sw, accent: bf.acc,
        params: { subType: bs.sub, panes: fi % 2 === 0 ? 3 : 4, glassTint: bf.tint }
      });
    });
  });
  // Add 2 extra wide master balconies -> 54 + 2 = 56
  addPreset({ id: "balc_wide_1", name: "Wide 16' Glass Master Balcony", category: "Balconies", generator: "balcony", w: 192, h: 42, tagPrefix: "GBAL", swatch: "sw-ivory", accent: "#22262C", params: { subType: "glass", panes: 5, glassTint: "blue" } });
  addPreset({ id: "balc_wide_2", name: "Wide 16' 1' Wall + Glass Balcony", category: "Balconies", generator: "balcony", w: 192, h: 42, tagPrefix: "SBAL", swatch: "sw-limestone", accent: "#22262C", params: { subType: "solidGlass", panes: 5, glassTint: "clear" } });

  /* ========================================================================
     4. RAILINGS, GRILLES & SCREENS — 56 Presets (req 50+)
     ======================================================================== */
  const railTypes = [
    { n: "Glass Railing", sub: "glass", w: 96, h: 39, tag: "GR" },
    { n: "SS Horizontal Pipe Railing", sub: "ssPipeH", w: 96, h: 39, tag: "SSR" },
    { n: "SS Vertical Pipe Railing", sub: "ssPipeV", w: 96, h: 39, tag: "SSR" },
    { n: "MS Vertical Bar Grille", sub: "msBars", w: 60, h: 48, tag: "MSG" },
    { n: "Geometric Jaali Screen", sub: "jaaliGeo", w: 48, h: 96, tag: "JL" },
    { n: "Floral Jaali Screen", sub: "jaaliFloral", w: 48, h: 96, tag: "JL" },
    { n: "Louver Privacy Screen", sub: "louverScreen", w: 48, h: 108, tag: "LS" },
    { n: "Sun-Breaker Fins", sub: "sunFins", w: 60, h: 108, tag: "FIN" },
    { n: "Pergola Beam Array", sub: "pergolaBeams", w: 120, h: 18, tag: "PG" }
  ];
  const railVars = [
    { label: "Matte Black", sw: "sw-obsidian", acc: "#14171B", tint: "clear", panes: 4 },
    { label: "Brushed SS", sw: "sw-ss-steel", acc: "#6E7882", tint: "blue", panes: 4 },
    { label: "Teak Wood", sw: "sw-teak", acc: "#3D2414", tint: "bronze", panes: 5 },
    { label: "Terracotta", sw: "sw-terracotta-jaali", acc: "#6E3A28", tint: "clear", panes: 4 },
    { label: "Ivory CNC", sw: "sw-ivory", acc: "#5E584F", tint: "frosted", panes: 6 },
    { label: "Copper Bronze", sw: "sw-acp-copper", acc: "#4A2E1E", tint: "bronze", panes: 5 }
  ];
  railTypes.forEach((rt, ri) => {
    railVars.forEach((rv, vi) => {
      addPreset({
        id: `rail_${ri}_${vi}`, name: `${rt.n} (${rv.label})`,
        category: "Railings, Grilles & Screens", generator: "railing", w: rt.w, h: rt.h,
        dxfLayer: "ELEMENTS", tagPrefix: rt.tag, swatch: rv.sw, accent: rv.acc,
        params: { subType: rt.sub, panes: rv.panes, glassTint: rv.tint }
      });
    });
  });
  // +2 Tall double-height feature screens -> 54 + 2 = 56
  addPreset({ id: "rail_dh_1", name: "Double-Height Jaali Tower (18')", category: "Railings, Grilles & Screens", generator: "railing", w: 48, h: 216, tagPrefix: "JL", swatch: "sw-terracotta-jaali", accent: "#5A2E1E", params: { subType: "jaaliGeo", panes: 4 } });
  addPreset({ id: "rail_dh_2", name: "Double-Height Teak Louver (18')", category: "Railings, Grilles & Screens", generator: "railing", w: 48, h: 216, tagPrefix: "LS", swatch: "sw-teak", accent: "#3B2212", params: { subType: "louverScreen", panes: 5 } });

  /* ========================================================================
     5. CLADDING & FINISHES — 88 Presets (req 80+)
     ======================================================================== */
  // All 28 material swatches as Vertical Cladding Panels (28) + Horizontal Bands (28) = 56
  FS.Materials.MATERIAL_SWATCHES.forEach((sw, i) => {
    addPreset({
      id: `clad_v_${i}`, name: `Cladding Panel — ${sw.name}`,
      category: "Cladding & Finishes", generator: "cladding", w: 60, h: 120,
      dxfLayer: "WALL", isCladding: true, tagPrefix: "CLD",
      swatch: sw.id, accent: "#3E434A", params: { subType: "panel", panes: 2 }
    });
    addPreset({
      id: `clad_h_${i}`, name: `Facade Band — ${sw.name}`,
      category: "Cladding & Finishes", generator: "cladding", w: 144, h: 24,
      dxfLayer: "WALL", isCladding: true, tagPrefix: "BND",
      swatch: sw.id, accent: "#3E434A", params: { subType: "panel", panes: 3 }
    });
  });
  // Groove Bands (8) + Corner Quoins (8) + Compound Wall Finishes (8) + Double-Height Feature Panels (8) = 32 -> Total 88
  const cladAccentSwatches = [
    "sw-ivory", "sw-sandstone", "sw-stacked-stone", "sw-granite-black",
    "sw-marble", "sw-red-brick", "sw-teak", "sw-acp-silver"
  ];
  cladAccentSwatches.forEach((swId, i) => {
    const sw = FS.Materials.getSwatch(swId);
    addPreset({ id: `clad_grv_${i}`, name: `Groove Line Band (${sw.name})`, category: "Cladding & Finishes", generator: "cladding", w: 144, h: 18, dxfLayer: "WALL", isCladding: true, tagPrefix: "GB", swatch: swId, accent: "#4A4640", params: { subType: "grooveBand", panes: 3 } });
    addPreset({ id: `clad_qn_${i}`, name: `Corner Quoins (${sw.name})`, category: "Cladding & Finishes", generator: "cladding", w: 18, h: 120, dxfLayer: "WALL", isCladding: true, tagPrefix: "QN", swatch: swId, accent: "#4A4640", params: { subType: "quoins", panes: 1 } });
    addPreset({ id: `clad_cw_${i}`, name: `Compound Wall Zone (${sw.name})`, category: "Cladding & Finishes", generator: "cladding", w: 180, h: 60, dxfLayer: "WALL", isCladding: true, tagPrefix: "CWZ", swatch: swId, accent: "#2B2F36", params: { subType: "compoundWall", panes: 1 } });
    addPreset({ id: `clad_dh_${i}`, name: `Double-Ht Feature Wall (${sw.name})`, category: "Cladding & Finishes", generator: "cladding", w: 72, h: 240, dxfLayer: "WALL", isCladding: true, tagPrefix: "FW", swatch: swId, accent: "#2B2F36", params: { subType: "panel", panes: 2 } });
  });

  /* ========================================================================
     6. ROOF & TOP — 48 Presets (req 40+)
     ======================================================================== */
  const roofSwatches = ["sw-ivory", "sw-cool-grey", "sw-terracotta-tile", "sw-metal-roof", "sw-walnut", "sw-obsidian"];
  [
    { n: "Flat Parapet Wall", sub: "parapetFlat", w: 144, h: 42, lyr: "WALL", clad: true, tag: "PAR" },
    { n: "Stepped Crown Parapet", sub: "parapetStepped", w: 144, h: 48, lyr: "WALL", clad: true, tag: "PAR" },
    { n: "Parapet + Railing Combo", sub: "parapetRailing", w: 144, h: 42, lyr: "ELEMENTS", tag: "PAR" },
    { n: "Sloping Tile Roof", sub: "slopingTile", w: 168, h: 54, lyr: "ELEMENTS", tag: "ROOF" },
    { n: "Sloping Metal Roof", sub: "slopingMetal", w: 168, h: 48, lyr: "ELEMENTS", tag: "ROOF" },
    { n: "Gable Pitched Roof", sub: "slopingGable", w: 180, h: 60, lyr: "ELEMENTS", tag: "ROOF" },
    { n: "Staircase Mumty Room", sub: "mumty", w: 96, h: 96, lyr: "WALL", clad: true, tag: "MUM" },
    { n: "Overhead Tank (Round)", sub: "tankRound", w: 54, h: 60, lyr: "ELEMENTS", tag: "OHT" },
    { n: "Overhead Tank (Square)", sub: "tankSquare", w: 60, h: 60, lyr: "ELEMENTS", tag: "OHT" },
    { n: "Terrace Pergola Pavilion", sub: "terracePergola", w: 144, h: 96, lyr: "ELEMENTS", tag: "TPG" },
    { n: "Roof Solar Panel Array", sub: "solarPanel", w: 84, h: 36, lyr: "ELEMENTS", tag: "SOL" },
    { n: "Chimney / Vent Stack", sub: "chimney", w: 24, h: 48, lyr: "ELEMENTS", tag: "CHM" }
  ].forEach((r, ri) => {
    const pick = [roofSwatches[ri % 6], roofSwatches[(ri + 1) % 6], roofSwatches[(ri + 2) % 6], roofSwatches[(ri + 4) % 6]];
    pick.forEach((swId, vi) => {
      const sw = FS.Materials.getSwatch(swId);
      addPreset({
        id: `roof_${ri}_${vi}`, name: `${r.n} (${sw.name})`,
        category: "Roof & Top", generator: "roof", w: r.w, h: r.h,
        dxfLayer: r.lyr, isCladding: !!r.clad, tagPrefix: r.tag,
        swatch: swId, accent: "#2C323B", params: { subType: r.sub, glassTint: "clear" }
      });
    });
  });

  /* ========================================================================
     7. STRUCTURAL & BANDS — 40 Presets (req 30+)
     ======================================================================== */
  const structSwatches = ["sw-pure-white", "sw-ivory", "sw-limestone", "sw-cool-grey"];
  [
    { n: "Square Column + Capital", sub: "columnSquare", w: 18, h: 120, tag: "COL" },
    { n: "Round Classical Column", sub: "columnRound", w: 18, h: 120, tag: "COL" },
    { n: "Fluted Feature Column", sub: "columnFluted", w: 24, h: 120, tag: "COL" },
    { n: "Floor Slab Band", sub: "slabBand", w: 360, h: 9, tag: "SLB" },
    { n: "Projected Chajja Slab", sub: "chajjaSlab", w: 72, h: 9, tag: "CHJ" },
    { n: "Lintel Moulding Band", sub: "lintelBand", w: 180, h: 12, tag: "LNT" },
    { n: "Plinth Base Band", sub: "plinthBand", w: 360, h: 30, tag: "PLN" },
    { n: "Stepped Roof Cornice", sub: "cornice", w: 240, h: 15, tag: "CRN" },
    { n: "Semi-Circular Arch", sub: "archSemi", w: 84, h: 42, tag: "ARC" },
    { n: "Pointed Decorative Arch", sub: "archPointed", w: 84, h: 48, tag: "ARC" }
  ].forEach((st, si) => {
    structSwatches.forEach((swId, vi) => {
      const sw = FS.Materials.getSwatch(swId);
      addPreset({
        id: `struct_${si}_${vi}`, name: `${st.n} (${sw.name})`,
        category: "Structural & Bands", generator: "structural", w: st.w, h: st.h,
        dxfLayer: "WALL", isCladding: true, tagPrefix: st.tag,
        swatch: swId, accent: "#5A564F", params: { subType: st.sub }
      });
    });
  });

  /* ========================================================================
     8. EXTRAS & CONTEXT — 68 Presets (req 60+)
     ======================================================================== */
  const extraSpecs = [
    { n: "AC Outdoor Unit (1.5T)", sub: "acUnit", w: 33, h: 24, tag: "AC", vars: ["sw-pure-white", "sw-cool-grey", "sw-ivory", "sw-graphite"] },
    { n: "Exhaust Fan", sub: "exhaustFan", w: 15, h: 15, tag: "EXF", vars: ["sw-pure-white", "sw-cool-grey", "sw-obsidian", "sw-ivory"] },
    { n: "Up-Down Wall Light", sub: "wallLightUpDown", w: 8, h: 16, tag: "WL", vars: ["sw-obsidian", "sw-graphite", "sw-acp-copper", "sw-pure-white"] },
    { n: "Gate Pillar Lantern", sub: "wallLightLantern", w: 10, h: 18, tag: "WL", vars: ["sw-obsidian", "sw-acp-copper", "sw-graphite", "sw-pure-white"] },
    { n: "Linear LED Wall Sconce", sub: "wallLightLinear", w: 6, h: 30, tag: "WL", vars: ["sw-obsidian", "sw-acp-champagne", "sw-ss-steel", "sw-pure-white"] },
    { n: "Name Plate", sub: "namePlate", w: 24, h: 12, tag: "NP", vars: ["sw-granite-black", "sw-teak", "sw-marble", "sw-acp-copper"] },
    { n: "House Number Plate", sub: "houseNumber", w: 12, h: 9, tag: "HN", vars: ["sw-obsidian", "sw-granite-black", "sw-ss-steel", "sw-teak"] },
    { n: "Entrance Steps (4-Step)", sub: "entranceSteps", w: 72, h: 30, tag: "STP", vars: ["sw-limestone", "sw-granite-black", "sw-marble", "sw-cool-grey"] },
    { n: "Compound Wall + Gate", sub: "compoundWallGate", w: 240, h: 72, tag: "CWG", vars: ["sw-warm-taupe", "sw-ivory", "sw-stacked-stone", "sw-red-brick"] },
    { n: "Shade Tree", sub: "treeRound", w: 84, h: 132, tag: "TR", vars: ["sw-teak", "sw-walnut", "sw-oak", "sw-cedar"] },
    { n: "Palm Tree", sub: "treePalm", w: 78, h: 156, tag: "TR", vars: ["sw-teak", "sw-walnut", "sw-oak"] },
    { n: "Cypress Ornamental Tree", sub: "treeCypress", w: 36, h: 120, tag: "TR", vars: ["sw-walnut", "sw-teak", "sw-oak"] },
    { n: "Planter Pot / Shrub", sub: "planterPot", w: 24, h: 36, tag: "PLT", vars: ["sw-terracotta-tile", "sw-cool-grey", "sw-pure-white", "sw-limestone"] },
    { n: "Sedan Car Silhouette", sub: "carSedan", w: 174, h: 58, tag: "CAR", vars: ["sw-graphite", "sw-pure-white", "sw-obsidian", "sw-acp-silver"] },
    { n: "SUV Car Silhouette", sub: "carSuv", w: 186, h: 68, tag: "CAR", vars: ["sw-obsidian", "sw-cool-grey", "sw-pure-white"] },
    { n: "Hatchback Silhouette", sub: "carHatchback", w: 150, h: 58, tag: "CAR", vars: ["sw-acp-silver", "sw-graphite", "sw-acp-copper"] },
    { n: "Human Scale Figure (5'8\")", sub: "humanStand", w: 22, h: 68, tag: "FIG", vars: ["sw-graphite", "sw-obsidian", "sw-cool-grey"] },
    { n: "Street Light Pole", sub: "streetLight", w: 30, h: 180, tag: "STL", vars: ["sw-obsidian", "sw-cool-grey", "sw-graphite"] },
    { n: "Letter Box", sub: "letterBox", w: 12, h: 16, tag: "LBX", vars: ["sw-obsidian", "sw-ss-steel", "sw-red-brick"] },
    { n: "Electric Meter Box", sub: "meterBox", w: 18, h: 24, tag: "MBX", vars: ["sw-cool-grey", "sw-pure-white", "sw-graphite"] }
  ];

  extraSpecs.forEach((ex, ei) => {
    ex.vars.forEach((swId, vi) => {
      const sw = FS.Materials.getSwatch(swId);
      addPreset({
        id: `ext_${ei}_${vi}`, name: `${ex.n} (${sw.name})`,
        category: "Extras & Context", generator: "extra", w: ex.w, h: ex.h,
        dxfLayer: "ELEMENTS", tagPrefix: ex.tag, swatch: swId,
        accent: ex.sub.startsWith("wallLight") ? "#FFD36B" : ex.sub === "namePlate" ? "#E0B46A" : "#22262C",
        params: { subType: ex.sub, panes: 4 }
      });
    });
  });

  function getDefinition(type) {
    return LIBRARY.find((item) => item.type === type) || LIBRARY[0];
  }

  function getCategoryCounts() {
    const counts = {};
    for (const cat of CATEGORIES) counts[cat] = 0;
    for (const item of LIBRARY) {
      counts["All"]++;
      counts[item.category] = (counts[item.category] || 0) + 1;
    }
    return counts;
  }

  FS.Elements = {
    CATEGORIES,
    LIBRARY,
    getDefinition,
    getCategoryCounts,
    renderElementSvg: (el) => FS.Generators.renderElementSvg(el)
  };
})(window);
