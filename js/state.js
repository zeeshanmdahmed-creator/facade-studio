/**
 * state.js — Project State, Floor Bands, Undo/Redo, Autosave & JSON Save/Load
 * Every placed element stores its preset `type`, `generator`, and parametric `params`
 * so users can live-edit panes, glass tint, chajja, grille, stone frame, and swatches.
 */
(function (global) {
  const FS = (global.FacadeStudio = global.FacadeStudio || {});
  const STORAGE_KEY = "facade_studio_500_project_v1";

  let listeners = [];
  let undoStack = [];
  let redoStack = [];
  let autosaveTimer = null;

  function createDefaultBuilding() {
    return {
      title: "Modern Residence Elevation",
      plotWidth: 360,       // 30' 0"
      floors: 3,            // G+2 (3 floors)
      floorHeight: 120,     // 10' 0"
      plinthHeight: 30,     // 2' 6"
      parapetHeight: 42,    // 3' 6"
      slabThickness: 6,     // 0' 6"
      wallFinishId: "wf-smooth-white",
      plinthFinishId: "wf-ashlar-stone",
      parapetFinishId: "wf-warm-cream"
    };
  }

  function buildElementFromPreset(type, x, y, overrides) {
    const def = FS.Elements.getDefinition(type);
    const el = {
      id: "el_" + Date.now() + "_" + Math.floor(Math.random() * 100000),
      type: def.type,
      generator: def.generator,
      label: def.tagPrefix + "1",
      x,
      y,
      w: def.w,
      h: def.h,
      depth: 0,
      swatchId: def.defaultSwatch,
      accentColor: def.defaultAccent,
      opacity: 100,
      flipH: false,
      params: Object.assign({}, def.params || {})
    };
    if (overrides) {
      if (overrides.params) {
        el.params = Object.assign(el.params, overrides.params);
        const rest = Object.assign({}, overrides);
        delete rest.params;
        Object.assign(el, rest);
      } else {
        Object.assign(el, overrides);
      }
    }
    return el;
  }

  function createSampleElements() {
    let idx = 1;
    const mk = (type, x, y, w, h, label) => {
      const def = FS.Elements.getDefinition(type);
      return buildElementFromPreset(type, x, y, {
        id: `sample_${idx++}`,
        w: w || def.w,
        h: h || def.h,
        label: label || `${def.tagPrefix}${idx}`
      });
    };

    return [
      // Feature cladding bands
      mk("clad_v_7", 18, 30, 54, 360, "CLD1"),       // Natural Teak Wood vertical band
      mk("clad_v_18", 276, 30, 66, 240, "CLD2"),     // Rustic Stacked Stone

      // Ground Floor (plinth at 30")
      mk("gate_3", 222, 30, 108, 96, "GD1"),         // Garage Sectional Teak
      mk("door_1_1", 114, 30, 60, 90, "MD1"),        // Main Door Double Walnut
      mk("ext_7_0", 108, 0, 72, 30, "STP1"),         // Entrance Steps
      mk("win_sp_6_1", 36, 54, 18, 72, "SLW1"),      // Slit Window Black Alum
      mk("ext_2_0", 102, 84, 8, 16, "WL1"),          // Wall Light
      mk("ext_2_0", 178, 84, 8, 16, "WL2"),

      // First Floor (floor at 150")
      mk("door_7_3", 102, 150, 96, 84, "SD1"),       // Sliding Patio Door
      mk("balc_0_1", 90, 150, 126, 42, "GBAL1"),     // Glass Railing Balcony
      mk("win_sld_0_1", 246, 186, 66, 54, "SW1"),    // 2-Track Sliding Window
      mk("win_sp_6_1", 36, 174, 18, 72, "SLW2"),
      mk("rail_4_3", 216, 150, 24, 114, "JL1"),      // Terracotta Geometric Jaali

      // Second Floor (floor at 270")
      mk("win_sp_2_0", 120, 270, 72, 84, "FW1"),     // French Window UPVC
      mk("balc_1_0", 90, 270, 126, 42, "SBAL1"),     // 1' Solid Wall + Glass Balcony
      mk("win_mod_0_1", 246, 306, 66, 54, "W1"),     // Sliding Window + Chajja
      mk("win_sp_6_1", 36, 294, 18, 72, "SLW3"),

      // Terrace / Roof (terrace at 390", parapet top at 432")
      mk("roof_6_0", 234, 432, 96, 90, "MUM1"),      // Staircase Mumty
      mk("roof_7_1", 252, 522, 54, 60, "OHT1"),      // Overhead Water Tank
      mk("roof_9_4", 54, 432, 132, 84, "TPG1"),      // Terrace Pergola
      mk("roof_10_5", 72, 516, 72, 30, "SOL1"),      // Solar Panel Array

      // Context & Scale
      mk("ext_9_0", -96, 0, 84, 138, "TR1"),         // Shade Tree
      mk("ext_16_0", 200, 0, 22, 68, "FIG1")         // Human Scale Figure
    ];
  }

  const state = {
    building: createDefaultBuilding(),
    elements: [],
    selectedId: null,
    selectedIds: [],
    snapInches: 3,
    edgeSnap: true,
    showDims: true,
    panMode: false,
    refImage: {
      dataUrl: null,
      x: 0,
      y: 0,
      w: 360,
      h: 432,
      opacity: 45,
      visible: true,
      editMode: false
    }
  };

  let clipboard = [];

  function getSelectedIds() {
    const ids = (state.selectedIds || []).filter((id) => state.elements.some((e) => e.id === id));
    if (ids.length === 0 && state.selectedId && state.elements.some((e) => e.id === state.selectedId)) return [state.selectedId];
    return ids;
  }

  function setSelection(ids) {
    state.selectedIds = Array.from(new Set(ids || []));
    state.selectedId = state.selectedIds.length ? state.selectedIds[state.selectedIds.length - 1] : null;
  }

  function toggleSelection(id) {
    const ids = getSelectedIds();
    const idx = ids.indexOf(id);
    if (idx >= 0) ids.splice(idx, 1);
    else ids.push(id);
    setSelection(ids);
    return getSelectedIds();
  }

  function getSelectedElements() {
    const ids = new Set(getSelectedIds());
    return state.elements.filter((e) => ids.has(e.id));
  }

  function copySelected() {
    const els = getSelectedElements();
    if (!els.length) return 0;
    clipboard = JSON.parse(JSON.stringify(els));
    return clipboard.length;
  }

  function pasteClipboard() {
    if (!clipboard.length) return [];
    pushUndo();
    const pasted = clipboard.map((src) => {
      const copy = JSON.parse(JSON.stringify(src));
      copy.id = "el_" + Date.now() + "_" + Math.floor(Math.random() * 100000);
      copy.x += 12;
      copy.y += 12;
      state.elements.push(copy);
      return copy;
    });
    setSelection(pasted.map((e) => e.id));
    notify("paste");
    scheduleAutosave();
    return pasted;
  }

  function nudgeSelected(dx, dy) {
    const els = getSelectedElements();
    if (!els.length) return false;
    pushUndo();
    for (const el of els) { el.x += dx; el.y += dy; }
    notify("nudge");
    scheduleAutosave();
    return true;
  }

  function getFloorBands() {
    const b = state.building;
    const bands = [];
    const names = ["Ground Floor", "First Floor", "Second Floor", "Third Floor", "Fourth Floor", "Fifth Floor"];
    const shorts = ["GF", "1F", "2F", "3F", "4F", "5F"];
    for (let i = 0; i < b.floors; i++) {
      const bottomY = b.plinthHeight + i * b.floorHeight;
      const topY = bottomY + b.floorHeight;
      bands.push({ index: i, name: names[i] || `Floor ${i}`, shortName: shorts[i] || `${i}F`, bottomY, topY, height: b.floorHeight });
    }
    return bands;
  }

  function getBuildingMetrics() {
    const b = state.building;
    const terraceY = b.plinthHeight + b.floors * b.floorHeight;
    const parapetTopY = terraceY + b.parapetHeight;
    return {
      plotWidth: b.plotWidth,
      plinthY: b.plinthHeight,
      terraceY,
      parapetTopY,
      totalHeight: parapetTopY,
      grossAreaSqFt: FS.Units.sqInToSqFt(b.plotWidth * parapetTopY)
    };
  }

  function snapshot() {
    return JSON.stringify({ building: state.building, elements: state.elements, refImage: state.refImage });
  }

  function pushUndo() {
    undoStack.push(snapshot());
    if (undoStack.length > 60) undoStack.shift();
    redoStack = [];
  }

  function undo() {
    if (undoStack.length === 0) return false;
    redoStack.push(snapshot());
    const prev = JSON.parse(undoStack.pop());
    state.building = prev.building;
    state.elements = prev.elements;
    state.refImage = prev.refImage || state.refImage;
    setSelection(getSelectedIds());
    notify("undo");
    scheduleAutosave();
    return true;
  }

  function redo() {
    if (redoStack.length === 0) return false;
    undoStack.push(snapshot());
    const next = JSON.parse(redoStack.pop());
    state.building = next.building;
    state.elements = next.elements;
    state.refImage = next.refImage || state.refImage;
    setSelection(getSelectedIds());
    notify("redo");
    scheduleAutosave();
    return true;
  }

  function addElement(type, x, y) {
    pushUndo();
    const def = FS.Elements.getDefinition(type);
    const countOfType = state.elements.filter((e) => e.generator === def.generator).length + 1;
    const el = buildElementFromPreset(
      type,
      FS.Units.snapValue(x, state.snapInches),
      FS.Units.snapValue(y, state.snapInches),
      { label: `${def.tagPrefix}${countOfType}` }
    );
    state.elements.push(el);
    setSelection([el.id]);
    notify("add");
    scheduleAutosave();
    return el;
  }

  function getSelectedElement() {
    return state.elements.find((e) => e.id === state.selectedId) || null;
  }

  function updateElement(id, patch, recordHistory) {
    const el = state.elements.find((e) => e.id === id);
    if (!el) return;
    if (recordHistory) pushUndo();
    if (patch.params) {
      el.params = Object.assign({}, el.params || {}, patch.params);
      const rest = Object.assign({}, patch);
      delete rest.params;
      Object.assign(el, rest);
    } else {
      Object.assign(el, patch);
    }
    notify("update");
    scheduleAutosave();
  }

  function deleteSelected() {
    const ids = new Set(getSelectedIds());
    if (!ids.size) return false;
    pushUndo();
    state.elements = state.elements.filter((e) => !ids.has(e.id));
    setSelection([]);
    notify("delete");
    scheduleAutosave();
    return true;
  }

  function duplicateSelected() {
    const els = getSelectedElements();
    if (!els.length) return null;
    pushUndo();
    const copies = els.map((el) => {
      const copy = JSON.parse(JSON.stringify(el));
      copy.id = "el_" + Date.now() + "_" + Math.floor(Math.random() * 100000);
      copy.x += 12;
      copy.label = copy.label + "_copy";
      state.elements.push(copy);
      return copy;
    });
    setSelection(copies.map((e) => e.id));
    notify("duplicate");
    scheduleAutosave();
    return copies[copies.length - 1];
  }

  function reorderSelected(direction) {
    if (!state.selectedId) return;
    const idx = state.elements.findIndex((e) => e.id === state.selectedId);
    if (idx < 0) return;
    pushUndo();
    const [item] = state.elements.splice(idx, 1);
    if (direction === "forward") state.elements.splice(Math.min(state.elements.length, idx + 1), 0, item);
    else if (direction === "backward") state.elements.splice(Math.max(0, idx - 1), 0, item);
    else if (direction === "front") state.elements.push(item);
    else if (direction === "back") state.elements.unshift(item);
    notify("reorder");
    scheduleAutosave();
  }

  function quickVerticalSnap(mode, floorIndex) {
    const el = getSelectedElement();
    if (!el) return false;
    const bands = getFloorBands();
    if (!bands.length) return false;

    let band = bands[floorIndex];
    if (!band) {
      const midY = el.y + el.h / 2;
      band = bands.reduce((best, curr) =>
        Math.abs((curr.bottomY + curr.topY) / 2 - midY) < Math.abs((best.bottomY + best.topY) / 2 - midY) ? curr : best
      , bands[0]);
    }

    pushUndo();
    if (mode === "floor") el.y = band.bottomY;
    else if (mode === "sill") el.y = band.bottomY + 36;
    else if (mode === "lintel") el.y = band.bottomY + 84 - el.h;
    else if (mode === "top") el.y = band.topY - el.h;
    else if (mode === "full") { el.y = band.bottomY; el.h = band.height; }
    else if (mode === "center") el.y = Math.round(band.bottomY + (band.height - el.h) / 2);

    notify("vsnap");
    scheduleAutosave();
    return band;
  }

  function updateBuilding(patch) {
    pushUndo();
    Object.assign(state.building, patch);
    notify("building");
    scheduleAutosave();
  }

  function loadSampleProject() {
    pushUndo();
    state.building = createDefaultBuilding();
    state.elements = createSampleElements();
    setSelection([]);
    notify("sample");
    scheduleAutosave();
  }

  function clearElements() {
    pushUndo();
    state.elements = [];
    setSelection([]);
    notify("clear");
    scheduleAutosave();
  }

  function loadTemplate(buildingPatch, elementSpecs) {
    pushUndo();
    state.building = Object.assign(createDefaultBuilding(), buildingPatch || {});
    state.elements = (elementSpecs || []).map((spec) => {
      const overrides = Object.assign({}, spec);
      delete overrides.type;
      return buildElementFromPreset(spec.type, spec.x || 0, spec.y || 0, overrides);
    });
    setSelection([]);
    notify("template");
    scheduleAutosave();
    return state.elements.length;
  }

  function exportProjectJson() {
    return JSON.stringify({
      app: "Facade Studio",
      version: 2,
      savedAt: new Date().toISOString(),
      building: state.building,
      elements: state.elements,
      refImage: state.refImage
    }, null, 2);
  }

  function importProjectJson(jsonString) {
    const data = JSON.parse(jsonString);
    if (!data || !data.building || !Array.isArray(data.elements)) {
      throw new Error("Invalid Facade Studio JSON file.");
    }
    pushUndo();
    state.building = Object.assign(createDefaultBuilding(), data.building);
    state.elements = data.elements;
    if (data.refImage) state.refImage = Object.assign({}, state.refImage, data.refImage);
    setSelection([]);
    notify("import");
    scheduleAutosave();
  }

  function scheduleAutosave() {
    const statusEl = document.getElementById("autosaveStatus");
    if (statusEl) statusEl.textContent = "Saving…";
    clearTimeout(autosaveTimer);
    autosaveTimer = setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, exportProjectJson());
        if (statusEl) statusEl.textContent = "Saved locally";
      } catch (err) {
        if (statusEl) statusEl.textContent = "Storage full";
      }
    }, 350);
  }

  function loadFromLocalStorage() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const data = JSON.parse(raw);
        if (data && data.building && Array.isArray(data.elements)) {
          state.building = Object.assign(createDefaultBuilding(), data.building);
          state.elements = data.elements;
          if (data.refImage) state.refImage = Object.assign({}, state.refImage, data.refImage);
          return true;
        }
      }
    } catch (e) { /* fall back to sample */ }
    state.elements = createSampleElements();
    return false;
  }

  function subscribe(fn) { listeners.push(fn); }
  function notify(reason) { for (const fn of listeners) fn(state, reason); }

  FS.State = {
    state, getFloorBands, getBuildingMetrics, pushUndo, undo, redo,
    addElement, getSelectedElement, getSelectedElements, getSelectedIds,
    setSelection, toggleSelection, copySelected, pasteClipboard, nudgeSelected,
    updateElement, deleteSelected,
    duplicateSelected, reorderSelected, quickVerticalSnap, updateBuilding,
    loadSampleProject, loadTemplate, clearElements, exportProjectJson, importProjectJson,
    loadFromLocalStorage, scheduleAutosave, subscribe, notify
  };
})(window);
