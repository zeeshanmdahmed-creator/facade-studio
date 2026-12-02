/**
 * app.js — Main UI Controller for Facade Studio (500+ Parametric Presets)
 * Handles fast paginated browsing + instant search of 500+ presets,
 * parametric property editing (panes, glass tint, chajja, stone frame, grille),
 * 28 material swatches, 18 wall finishes, building setup, BOQ, and all exports.
 */
(function (global) {
  const FS = (global.FacadeStudio = global.FacadeStudio || {});

  let activeCategory = "All";
  let searchQuery = "";
  let filteredPresets = [];
  let renderedCount = 0;
  const BATCH_SIZE = 48; // renders 48 SVG cards at a time so 500+ items stay instant on tablets
  let toastTimer = null;

  function showToast(msg) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add("hidden"), 2200);
  }

  /* ========================================================================
     1. LEFT PANEL: 500+ ELEMENT LIBRARY WITH SEARCH, CATEGORIES & BATCH LOAD
     ======================================================================== */
  function renderCategoryPills() {
    const counts = FS.Elements.getCategoryCounts();
    const wrap = document.getElementById("libCategories");
    wrap.innerHTML = FS.Elements.CATEGORIES.map((cat) => {
      const short = cat === "Railings, Grilles & Screens" ? "Railings & Screens" : cat;
      return `<button class="cat-pill ${cat === activeCategory ? "active" : ""}" data-cat="${cat}">${short} (${counts[cat] || 0})</button>`;
    }).join("");

    wrap.querySelectorAll(".cat-pill").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeCategory = btn.getAttribute("data-cat");
        renderCategoryPills();
        resetLibraryGrid();
      });
    });
  }

  function buildCardHtml(def) {
    const previewEl = {
      type: def.type,
      generator: def.generator,
      w: def.w,
      h: def.h,
      swatchId: def.defaultSwatch,
      accentColor: def.defaultAccent,
      params: def.params
    };
    const pad = Math.max(def.w, def.h) * 0.08;
    const sizeLabel = `${FS.Units.formatFeetInches(def.w, true)}×${FS.Units.formatFeetInches(def.h, true)}`;
    return `
      <div class="lib-card" draggable="true" data-type="${def.type}" title="Drag onto canvas or tap to place ${def.name}">
        <div class="lib-thumb">
          <svg viewBox="${-pad} ${-pad} ${def.w + pad * 2} ${def.h + pad * 2}" preserveAspectRatio="xMidYMid meet">
            ${FS.Generators.renderElementSvg(previewEl)}
          </svg>
        </div>
        <div class="lib-card-name">${def.name}</div>
        <div class="lib-card-size">${sizeLabel}</div>
      </div>
    `;
  }

  function bindCardInteractions(container) {
    container.querySelectorAll(".lib-card:not([data-bound])").forEach((card) => {
      card.setAttribute("data-bound", "1");
      const type = card.getAttribute("data-type");

      card.addEventListener("dragstart", (e) => {
        e.dataTransfer.setData("text/plain", type);
        e.dataTransfer.effectAllowed = "copy";
      });

      card.addEventListener("click", () => {
        const def = FS.Elements.getDefinition(type);
        const b = FS.State.state.building;
        const x = Math.max(0, (b.plotWidth - def.w) / 2);
        const y = def.category === "Windows" ? b.plinthHeight + 36 : b.plinthHeight;
        FS.State.addElement(type, x, y);
        showToast(`Placed ${def.name}`);
      });
    });
  }

  function appendLibraryBatch() {
    const grid = document.getElementById("libGrid");
    const oldBtn = grid.querySelector(".lib-load-more");
    if (oldBtn) oldBtn.remove();

    const slice = filteredPresets.slice(renderedCount, renderedCount + BATCH_SIZE);
    if (slice.length > 0) {
      grid.insertAdjacentHTML("beforeend", slice.map(buildCardHtml).join(""));
      renderedCount += slice.length;
      bindCardInteractions(grid);
    }

    const remaining = filteredPresets.length - renderedCount;
    if (remaining > 0) {
      const btn = document.createElement("button");
      btn.className = "lib-load-more";
      btn.textContent = `Load more (${remaining} remaining)`;
      btn.addEventListener("click", appendLibraryBatch);
      grid.appendChild(btn);
    }

    document.getElementById("libTip").textContent =
      `Showing ${renderedCount} of ${filteredPresets.length} presets • Drag or tap to place`;
  }

  function resetLibraryGrid() {
    const q = searchQuery.trim().toLowerCase();
    const tokens = q ? q.split(/\s+/) : [];

    filteredPresets = FS.Elements.LIBRARY.filter((item) => {
      const catOk = activeCategory === "All" || item.category === activeCategory;
      if (!catOk) return false;
      if (tokens.length === 0) return true;
      const hay = `${item.name} ${item.category} ${item.generator} ${item.params.subType || ""}`.toLowerCase();
      return tokens.every((tk) => hay.includes(tk));
    });

    document.getElementById("libCount").textContent = filteredPresets.length;
    const grid = document.getElementById("libGrid");
    grid.innerHTML = "";
    grid.scrollTop = 0;
    renderedCount = 0;
    appendLibraryBatch();
  }

  /* ========================================================================
     2. RIGHT PANEL: PROPERTIES, PARAMETRIC OPTIONS, BUILDING & BOQ
     ======================================================================== */
  function initRightTabs() {
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
        document.querySelectorAll(".tab-content").forEach((c) => c.classList.remove("active"));
        btn.classList.add("active");
        document.getElementById(btn.getAttribute("data-tab")).classList.add("active");
        if (btn.getAttribute("data-tab") === "tabBoq") FS.Boq.renderBoqPanel();
      });
    });
  }

  function renderMaterialSwatches(selectedSwatchId) {
    const grid = document.getElementById("propSwatchGrid");
    grid.innerHTML = FS.Materials.MATERIAL_SWATCHES.map(
      (sw) => `<button class="swatch-btn ${sw.id === selectedSwatchId ? "active" : ""}" data-swatch="${sw.id}" title="${sw.name}" style="background:${sw.color};"></button>`
    ).join("");

    grid.querySelectorAll(".swatch-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const el = FS.State.getSelectedElement();
        if (el) FS.State.updateElement(el.id, { swatchId: btn.getAttribute("data-swatch") }, true);
      });
    });
  }

  function renderWallFinishOptions() {
    const b = FS.State.state.building;
    const grid = document.getElementById("wallFinishGrid");
    grid.innerHTML = FS.Materials.WALL_FINISHES.map(
      (wf) => `<button class="finish-card ${wf.id === b.wallFinishId ? "active" : ""}" data-wf="${wf.id}"><span class="finish-dot" style="background:${wf.color}"></span><span>${wf.name}</span></button>`
    ).join("");

    grid.querySelectorAll(".finish-card").forEach((btn) => {
      btn.addEventListener("click", () => FS.State.updateBuilding({ wallFinishId: btn.getAttribute("data-wf") }));
    });

    const optsHtml = FS.Materials.WALL_FINISHES.map((wf) => `<option value="${wf.id}">${wf.name}</option>`).join("");
    const plinthSel = document.getElementById("plinthFinishSelect");
    const parapetSel = document.getElementById("parapetFinishSelect");
    if (plinthSel.options.length === 0) {
      plinthSel.innerHTML = optsHtml;
      parapetSel.innerHTML = optsHtml;
    }
    plinthSel.value = b.plinthFinishId;
    parapetSel.value = b.parapetFinishId;
  }

  function syncPropertiesPanel() {
    const el = FS.State.getSelectedElement();
    const empty = document.getElementById("noSelectionState");
    const form = document.getElementById("propsForm");

    if (!el) {
      empty.classList.remove("hidden");
      form.classList.add("hidden");
      return;
    }
    empty.classList.add("hidden");
    form.classList.remove("hidden");

    const def = FS.Elements.getDefinition(el.type);
    const p = el.params || {};
    document.getElementById("propElName").textContent = def.name;
    document.getElementById("propElCategory").textContent = def.category;
    document.getElementById("propLabel").value = el.label || "";
    document.getElementById("propW").value = FS.Units.formatFeetInches(el.w);
    document.getElementById("propH").value = FS.Units.formatFeetInches(el.h);
    document.getElementById("propX").value = FS.Units.formatFeetInches(el.x);
    document.getElementById("propY").value = FS.Units.formatFeetInches(el.y);
    document.getElementById("propAccentColor").value = el.accentColor || "#2C323B";
    document.getElementById("propOpacity").value = el.opacity ?? 100;

    // Parametric controls
    document.getElementById("propPanes").value = p.panes || 2;
    document.getElementById("propGlassTint").value = p.glassTint || "clear";
    document.getElementById("propHasChajja").checked = !!p.hasChajja;
    document.getElementById("propHasStoneFrame").checked = !!p.hasStoneFrame;
    document.getElementById("propHasGrille").checked = !!p.hasGrille;
    document.getElementById("propWindowExtras").classList.toggle("hidden", el.generator !== "window");

    // Floor snap target dropdown
    const bands = FS.State.getFloorBands();
    const floorSel = document.getElementById("snapFloorTarget");
    const prevVal = floorSel.value;
    floorSel.innerHTML =
      `<option value="auto">Nearest Floor Band (Auto)</option>` +
      bands.map((b) => `<option value="${b.index}">${b.name} (${FS.Units.formatFeetInches(b.bottomY, true)}–${FS.Units.formatFeetInches(b.topY, true)})</option>`).join("");
    if (prevVal && Array.from(floorSel.options).some((o) => o.value === prevVal)) floorSel.value = prevVal;

    renderMaterialSwatches(el.swatchId);
  }

  function syncBuildingPanel() {
    const b = FS.State.state.building;
    const metrics = FS.State.getBuildingMetrics();
    document.getElementById("bldgTitle").value = b.title;
    document.getElementById("bldgWidth").value = FS.Units.formatFeetInches(b.plotWidth);
    document.getElementById("bldgFloors").value = String(b.floors);
    document.getElementById("bldgFloorHeight").value = FS.Units.formatFeetInches(b.floorHeight);
    document.getElementById("bldgPlinthHeight").value = FS.Units.formatFeetInches(b.plinthHeight);
    document.getElementById("bldgParapetHeight").value = FS.Units.formatFeetInches(b.parapetHeight);
    document.getElementById("bldgSlabThick").value = FS.Units.formatFeetInches(b.slabThickness || 6);
    document.getElementById("bldgSummaryBox").textContent =
      `Total Ht: ${FS.Units.formatFeetInches(metrics.totalHeight)}  |  Gross Area: ${metrics.grossAreaSqFt} sq.ft`;
    renderWallFinishOptions();
  }

  /* ========================================================================
     3. BIND ALL CONTROLS
     ======================================================================== */
  function bindEvents() {
    // Search + Infinite Scroll in Left Library
    document.getElementById("libSearch").addEventListener("input", (e) => {
      searchQuery = e.target.value;
      resetLibraryGrid();
    });
    document.getElementById("libGrid").addEventListener("scroll", (e) => {
      const el = e.currentTarget;
      if (renderedCount < filteredPresets.length && el.scrollTop + el.clientHeight >= el.scrollHeight - 120) {
        appendLibraryBatch();
      }
    });

    // Toolbar actions
    document.getElementById("btnUndo").addEventListener("click", () => { if (FS.State.undo()) showToast("Undone"); });
    document.getElementById("btnRedo").addEventListener("click", () => { if (FS.State.redo()) showToast("Redone"); });
    document.getElementById("btnDuplicate").addEventListener("click", () => { if (FS.State.duplicateSelected()) showToast("Duplicated"); });
    document.getElementById("btnDelete").addEventListener("click", () => { if (FS.State.deleteSelected()) showToast("Deleted"); });
    document.getElementById("btnBringFwd").addEventListener("click", () => FS.State.reorderSelected("forward"));
    document.getElementById("btnSendBwd").addEventListener("click", () => FS.State.reorderSelected("backward"));

    document.getElementById("snapSelect").addEventListener("change", (e) => {
      FS.State.state.snapInches = parseInt(e.target.value, 10) || 0;
      FS.Canvas.renderAll();
    });
    document.getElementById("btnEdgeSnap").addEventListener("click", (e) => {
      FS.State.state.edgeSnap = !FS.State.state.edgeSnap;
      e.currentTarget.classList.toggle("active", FS.State.state.edgeSnap);
    });
    document.getElementById("btnQuickFloorSnap").addEventListener("click", () => {
      const el = FS.State.getSelectedElement();
      if (!el) { showToast("Select an element first"); return; }
      const mode = el.generator === "window" ? "sill" : "floor";
      const band = FS.State.quickVerticalSnap(mode);
      if (band) showToast(`Snapped to ${band.name}`);
    });
    document.getElementById("btnToggleDims").addEventListener("click", (e) => {
      FS.State.state.showDims = !FS.State.state.showDims;
      e.currentTarget.classList.toggle("active", FS.State.state.showDims);
      FS.Canvas.renderAll();
    });

    document.getElementById("btnPanMode").addEventListener("click", (e) => {
      FS.State.state.panMode = !FS.State.state.panMode;
      e.currentTarget.classList.toggle("active", FS.State.state.panMode);
      document.getElementById("elevationSvg").classList.toggle("pan-mode", FS.State.state.panMode);
    });
    document.getElementById("btnZoomIn").addEventListener("click", () => FS.Canvas.setZoom(FS.Canvas.view.zoom * 1.2));
    document.getElementById("btnZoomOut").addEventListener("click", () => FS.Canvas.setZoom(FS.Canvas.view.zoom / 1.2));
    document.getElementById("btnZoomFit").addEventListener("click", () => FS.Canvas.fitToView());

    // Reference Image Pin
    const inputRef = document.getElementById("inputRefImage");
    document.getElementById("btnRefImg").addEventListener("click", () => inputRef.click());
    inputRef.addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const metrics = FS.State.getBuildingMetrics();
        FS.State.state.refImage = { dataUrl: reader.result, x: 0, y: 0, w: metrics.plotWidth, h: metrics.parapetTopY, opacity: 45, visible: true, editMode: true };
        FS.Canvas.renderAll();
        FS.State.scheduleAutosave();
        showToast("Reference image pinned — drag or resize corners");
      };
      reader.readAsDataURL(file);
      inputRef.value = "";
    });
    document.getElementById("refOpacity").addEventListener("input", (e) => { FS.State.state.refImage.opacity = parseInt(e.target.value, 10) || 45; FS.Canvas.renderAll(); });
    document.getElementById("btnRefEdit").addEventListener("click", () => { FS.State.state.refImage.editMode = !FS.State.state.refImage.editMode; FS.Canvas.renderAll(); });
    document.getElementById("btnRefToggle").addEventListener("click", () => { FS.State.state.refImage.visible = !FS.State.state.refImage.visible; FS.Canvas.renderAll(); });
    document.getElementById("btnRefRemove").addEventListener("click", () => { FS.State.state.refImage.dataUrl = null; FS.Canvas.renderAll(); FS.State.scheduleAutosave(); });

    // Save / Load JSON
    document.getElementById("btnSaveJson").addEventListener("click", () => {
      FS.Exporters.triggerDownload(new Blob([FS.State.exportProjectJson()], { type: "application/json" }), "facade-studio-project.json");
      showToast("Project saved as JSON");
    });
    const inputLoad = document.getElementById("inputLoadJson");
    document.getElementById("btnLoadJson").addEventListener("click", () => inputLoad.click());
    inputLoad.addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try { FS.State.importProjectJson(reader.result); FS.Canvas.fitToView(); showToast("Project loaded"); }
        catch (err) { showToast("Invalid JSON: " + err.message); }
      };
      reader.readAsText(file);
      inputLoad.value = "";
    });

    // Exports
    const exportMenu = document.getElementById("exportMenu");
    document.getElementById("btnExportMenu").addEventListener("click", (e) => { e.stopPropagation(); exportMenu.classList.toggle("open"); });
    document.addEventListener("click", () => exportMenu.classList.remove("open"));
    document.getElementById("expPng").addEventListener("click", () => { FS.Exporters.exportPng(); showToast("Exporting PNG…"); });
    document.getElementById("expSvg").addEventListener("click", () => { FS.Exporters.exportSvg(); showToast("Vector SVG downloaded"); });
    document.getElementById("expDxf").addEventListener("click", () => { FS.Exporters.exportDxf(); showToast("AutoCAD R12 DXF downloaded"); });
    document.getElementById("expPrint").addEventListener("click", () => FS.Exporters.openPrintModal());
    document.getElementById("expCsv").addEventListener("click", () => { FS.Boq.exportBoqCsv(); showToast("BOQ CSV downloaded"); });
    document.getElementById("btnBoqCsv").addEventListener("click", () => { FS.Boq.exportBoqCsv(); showToast("BOQ CSV downloaded"); });

    // Print Modal
    document.getElementById("btnClosePrint").addEventListener("click", () => FS.Exporters.closePrintModal());
    document.getElementById("btnDoPrint").addEventListener("click", () => window.print());
    ["printSheetSize", "printShowDims", "printShowPos", "printShowSchedule"].forEach((id) => {
      document.getElementById(id).addEventListener("change", () => FS.Exporters.renderPrintSheet());
    });

    // Properties Panel Inputs
    document.getElementById("propLabel").addEventListener("change", (e) => {
      const el = FS.State.getSelectedElement();
      if (el) FS.State.updateElement(el.id, { label: e.target.value.trim() || el.label }, true);
    });
    const bindDim = (id, field, minVal) => {
      document.getElementById(id).addEventListener("change", (e) => {
        const el = FS.State.getSelectedElement();
        if (!el) return;
        let val = FS.Units.parseFeetInches(e.target.value, el[field]);
        if (minVal !== undefined) val = Math.max(minVal, val);
        FS.State.updateElement(el.id, { [field]: val }, true);
      });
    };
    bindDim("propW", "w", 6);
    bindDim("propH", "h", 6);
    bindDim("propX", "x");
    bindDim("propY", "y");

    // Parametric Option Controls
    document.getElementById("propPanes").addEventListener("change", (e) => {
      const el = FS.State.getSelectedElement();
      if (el) FS.State.updateElement(el.id, { params: { panes: Math.max(1, Math.min(8, parseInt(e.target.value, 10) || 1)) } }, true);
    });
    document.getElementById("propGlassTint").addEventListener("change", (e) => {
      const el = FS.State.getSelectedElement();
      if (el) FS.State.updateElement(el.id, { params: { glassTint: e.target.value } }, true);
    });
    ["propHasChajja", "propHasStoneFrame", "propHasGrille"].forEach((id) => {
      const key = id.replace("prop", "");
      const paramKey = key.charAt(0).toLowerCase() + key.slice(1);
      document.getElementById(id).addEventListener("change", (e) => {
        const el = FS.State.getSelectedElement();
        if (el) FS.State.updateElement(el.id, { params: { [paramKey]: e.target.checked } }, true);
      });
    });

    document.getElementById("propAccentColor").addEventListener("input", (e) => {
      const el = FS.State.getSelectedElement();
      if (el) FS.State.updateElement(el.id, { accentColor: e.target.value }, false);
    });
    document.getElementById("propOpacity").addEventListener("change", (e) => {
      const el = FS.State.getSelectedElement();
      if (el) FS.State.updateElement(el.id, { opacity: Math.max(10, Math.min(100, parseInt(e.target.value, 10) || 100)) }, true);
    });

    // Quick Vertical Snap
    document.querySelectorAll("[data-vsnap]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = document.getElementById("snapFloorTarget").value;
        const band = FS.State.quickVerticalSnap(btn.getAttribute("data-vsnap"), target === "auto" ? undefined : parseInt(target, 10));
        if (band) showToast(`Snapped to ${band.name}`);
      });
    });

    document.getElementById("propFlipH").addEventListener("click", () => { const el = FS.State.getSelectedElement(); if (el) FS.State.updateElement(el.id, { flipH: !el.flipH }, true); });
    document.getElementById("propDuplicate").addEventListener("click", () => FS.State.duplicateSelected());
    document.getElementById("propBringFront").addEventListener("click", () => FS.State.reorderSelected("front"));
    document.getElementById("propSendBack").addEventListener("click", () => FS.State.reorderSelected("back"));
    document.getElementById("propDelete").addEventListener("click", () => FS.State.deleteSelected());
    document.getElementById("btnLoadSample").addEventListener("click", () => { FS.State.loadSampleProject(); FS.Canvas.fitToView(); showToast("Sample G+2 house loaded"); });
    document.getElementById("btnClearCanvas").addEventListener("click", () => { if (confirm("Clear all elements?")) FS.State.clearElements(); });

    // Building Setup
    document.getElementById("bldgTitle").addEventListener("change", (e) => FS.State.updateBuilding({ title: e.target.value.trim() || "Residence Elevation" }));
    document.getElementById("bldgWidth").addEventListener("change", (e) => FS.State.updateBuilding({ plotWidth: Math.max(120, Math.min(2400, FS.Units.parseFeetInches(e.target.value, 360))) }));
    document.getElementById("bldgFloors").addEventListener("change", (e) => { FS.State.updateBuilding({ floors: parseInt(e.target.value, 10) || 3 }); FS.Canvas.fitToView(); });
    document.getElementById("bldgFloorHeight").addEventListener("change", (e) => FS.State.updateBuilding({ floorHeight: Math.max(84, Math.min(240, FS.Units.parseFeetInches(e.target.value, 120))) }));
    document.getElementById("bldgPlinthHeight").addEventListener("change", (e) => FS.State.updateBuilding({ plinthHeight: Math.max(0, Math.min(120, FS.Units.parseFeetInches(e.target.value, 30))) }));
    document.getElementById("bldgParapetHeight").addEventListener("change", (e) => FS.State.updateBuilding({ parapetHeight: Math.max(0, Math.min(120, FS.Units.parseFeetInches(e.target.value, 42))) }));
    document.getElementById("bldgSlabThick").addEventListener("change", (e) => FS.State.updateBuilding({ slabThickness: Math.max(3, Math.min(24, FS.Units.parseFeetInches(e.target.value, 6))) }));
    document.getElementById("plinthFinishSelect").addEventListener("change", (e) => FS.State.updateBuilding({ plinthFinishId: e.target.value }));
    document.getElementById("parapetFinishSelect").addEventListener("change", (e) => FS.State.updateBuilding({ parapetFinishId: e.target.value }));

    // Keyboard Shortcuts
    window.addEventListener("keydown", (e) => {
      if (["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName)) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); e.shiftKey ? FS.State.redo() : FS.State.undo(); }
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") { e.preventDefault(); FS.State.redo(); }
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "d") { e.preventDefault(); FS.State.duplicateSelected(); }
      else if (e.key === "Delete" || e.key === "Backspace") { if (FS.State.getSelectedElement()) { e.preventDefault(); FS.State.deleteSelected(); } }
      else if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) {
        const el = FS.State.getSelectedElement();
        if (!el) return;
        e.preventDefault();
        const step = e.shiftKey ? 12 : Math.max(1, FS.State.state.snapInches || 1);
        const dx = e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0;
        const dy = e.key === "ArrowDown" ? -step : e.key === "ArrowUp" ? step : 0;
        FS.State.updateElement(el.id, { x: el.x + dx, y: el.y + dy }, true);
      }
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    FS.State.loadFromLocalStorage();
    renderCategoryPills();
    resetLibraryGrid();
    initRightTabs();
    bindEvents();
    FS.Canvas.init();

    FS.State.subscribe(() => {
      FS.Canvas.renderAll();
      syncPropertiesPanel();
      syncBuildingPanel();
      FS.Boq.renderBoqPanel();
    });

    syncPropertiesPanel();
    syncBuildingPanel();
    FS.Boq.renderBoqPanel();
  });
})(window);
