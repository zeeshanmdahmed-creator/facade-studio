/**
 * exporters.js — PNG, True Vector SVG, AutoCAD R12 DXF (Inches), and Print-Ready A3/A4 Sheet
 * Supports all 500+ parametric presets cleanly with CAD sub-geometry (panes, arches, circles, roofs, columns).
 */
(function (global) {
  const FS = (global.FacadeStudio = global.FacadeStudio || {});

  function triggerDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 200);
  }

  function buildStandaloneSvg(options) {
    const opts = Object.assign({ lightMode: false, showDims: true, showPositions: false, includeBg: true }, options);
    const b = FS.State.state.building;
    const metrics = FS.State.getBuildingMetrics();

    let minX = -90, maxX = b.plotWidth + 115, minY = -50, maxY = metrics.parapetTopY + 50;
    for (const el of FS.State.state.elements) {
      minX = Math.min(minX, el.x - 24);
      maxX = Math.max(maxX, el.x + el.w + 24);
      minY = Math.min(minY, el.y - 44);
      maxY = Math.max(maxY, el.y + el.h + 24);
    }

    const vbX = minX, vbY = -maxY, vbW = maxX - minX, vbH = maxY - minY;
    let wallEls = "", openingEls = "", otherEls = "";

    for (const el of FS.State.state.elements) {
      const def = FS.Elements.getDefinition(el.type);
      const svgY = -(el.y + el.h);
      const flip = el.flipH ? `translate(${el.w}, 0) scale(-1, 1)` : "";
      const node = `<g id="${el.label}" transform="translate(${el.x}, ${svgY})" opacity="${(el.opacity || 100) / 100}"><g transform="${flip}">${FS.Generators.renderElementSvg(el)}</g></g>`;
      if (def.dxfLayer === "OPENINGS") openingEls += node;
      else if (def.dxfLayer === "WALL") wallEls += node;
      else otherEls += node;
    }

    const bgColor = opts.lightMode ? "#FFFFFF" : "#0A0A0A";
    return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vbX} ${vbY} ${vbW} ${vbH}" width="${Math.round(vbW * 2)}" height="${Math.round(vbH * 2)}">
  <defs>${FS.Materials.buildSvgDefsMarkup()}</defs>
  ${opts.includeBg ? `<rect x="${vbX}" y="${vbY}" width="${vbW}" height="${vbH}" fill="${bgColor}"/>` : ""}
  <g id="WALL">${FS.Canvas.renderBuildingMarkup(opts.lightMode)}${wallEls}</g>
  <g id="OPENINGS">${openingEls}</g>
  <g id="ELEMENTS">${otherEls}</g>
  <g id="TEXT">${opts.showDims ? FS.Canvas.renderDimensionsMarkup(opts.lightMode, opts.showPositions) : ""}</g>
</svg>`;
  }

  function exportSvg() {
    const svgStr = buildStandaloneSvg({ lightMode: false, showDims: FS.State.state.showDims });
    triggerDownload(new Blob([svgStr], { type: "image/svg+xml;charset=utf-8" }), "facade-studio-elevation.svg");
  }

  function exportPng() {
    const svgStr = buildStandaloneSvg({ lightMode: false, showDims: FS.State.state.showDims });
    const img = new Image();
    const url = URL.createObjectURL(new Blob([svgStr], { type: "image/svg+xml;charset=utf-8" }));
    img.onload = () => {
      const canvas = document.createElement("canvas");
      const scale = Math.min(2, 2400 / Math.max(img.width, img.height, 1));
      canvas.width = Math.max(800, Math.round(img.width * scale));
      canvas.height = Math.max(600, Math.round(img.height * scale));
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#0A0A0A";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      canvas.toBlob((blob) => { if (blob) triggerDownload(blob, "facade-studio-elevation.png"); }, "image/png");
    };
    img.src = url;
  }

  /**
   * AutoCAD R12 DXF (AC1009) in INCHES with layers WALL, OPENINGS, ELEMENTS, TEXT.
   */
  function buildDxfString() {
    const b = FS.State.state.building;
    const bands = FS.State.getFloorBands();
    const metrics = FS.State.getBuildingMetrics();
    const out = [];
    const push = (code, val) => { out.push(String(code), String(val)); };

    const addLine = (layer, x1, y1, x2, y2) => {
      push(0, "LINE"); push(8, layer);
      push(10, x1.toFixed(3)); push(20, y1.toFixed(3)); push(30, "0.0");
      push(11, x2.toFixed(3)); push(21, y2.toFixed(3)); push(31, "0.0");
    };
    const addRect = (layer, x, y, w, h) => {
      addLine(layer, x, y, x + w, y);
      addLine(layer, x + w, y, x + w, y + h);
      addLine(layer, x + w, y + h, x, y + h);
      addLine(layer, x, y + h, x, y);
    };
    const addCircle = (layer, cx, cy, r) => {
      push(0, "CIRCLE"); push(8, layer);
      push(10, cx.toFixed(3)); push(20, cy.toFixed(3)); push(30, "0.0"); push(40, r.toFixed(3));
    };
    const addArc = (layer, cx, cy, r, startDeg, endDeg) => {
      push(0, "ARC"); push(8, layer);
      push(10, cx.toFixed(3)); push(20, cy.toFixed(3)); push(30, "0.0");
      push(40, r.toFixed(3)); push(50, startDeg.toFixed(2)); push(51, endDeg.toFixed(2));
    };
    const addText = (layer, x, y, height, text) => {
      push(0, "TEXT"); push(8, layer);
      push(10, x.toFixed(3)); push(20, y.toFixed(3)); push(30, "0.0");
      push(40, height.toFixed(2)); push(1, String(text));
    };

    // HEADER
    push(0, "SECTION"); push(2, "HEADER");
    push(9, "$ACADVER"); push(1, "AC1009");
    push(9, "$INSUNITS"); push(70, 1);
    push(0, "ENDSEC");

    // TABLES -> LAYER
    push(0, "SECTION"); push(2, "TABLES");
    push(0, "TABLE"); push(2, "LAYER"); push(70, 4);
    [
      { name: "WALL", color: 7 },
      { name: "OPENINGS", color: 3 },
      { name: "ELEMENTS", color: 5 },
      { name: "TEXT", color: 2 }
    ].forEach((lyr) => {
      push(0, "LAYER"); push(2, lyr.name); push(70, 0); push(62, lyr.color); push(6, "CONTINUOUS");
    });
    push(0, "ENDTAB"); push(0, "ENDSEC");

    // ENTITIES
    push(0, "SECTION"); push(2, "ENTITIES");
    addLine("WALL", -120, 0, b.plotWidth + 120, 0);
    addText("TEXT", -115, 4, 8, "GL 0'-0\"");
    if (b.plinthHeight > 0) addRect("WALL", 0, 0, b.plotWidth, b.plinthHeight);
    for (const band of bands) {
      addRect("WALL", 0, band.bottomY, b.plotWidth, band.height);
      addText("TEXT", b.plotWidth + 18, band.bottomY, 8, `${band.shortName} +${FS.Units.formatFeetInches(band.bottomY, true)}`);
    }
    if (b.parapetHeight > 0) addRect("WALL", 0, metrics.terraceY, b.plotWidth, b.parapetHeight);
    addText("TEXT", b.plotWidth + 18, metrics.terraceY, 8, `TERRACE +${FS.Units.formatFeetInches(metrics.terraceY, true)}`);
    addText("TEXT", b.plotWidth + 18, metrics.parapetTopY, 8, `PARAPET TOP +${FS.Units.formatFeetInches(metrics.parapetTopY, true)}`);
    addText("TEXT", 0, -24, 10, `${b.title} | WIDTH: ${FS.Units.formatFeetInches(b.plotWidth)} | TOTAL HT: ${FS.Units.formatFeetInches(metrics.parapetTopY)}`);

    for (const el of FS.State.state.elements) {
      const def = FS.Elements.getDefinition(el.type);
      const layer = def.dxfLayer || "ELEMENTS";
      const { x, y, w, h } = el;
      const p = el.params || {};
      const sub = p.subType || "";
      const panes = Math.max(1, p.panes || 1);
      const f = Math.min(3, w * 0.08, h * 0.08);

      if (sub === "round" || sub === "oval") {
        const r = Math.min(w, h) / 2;
        addCircle(layer, x + w / 2, y + h / 2, r);
        addCircle(layer, x + w / 2, y + h / 2, Math.max(1, r - f));
      } else if (sub === "arched" || sub === "archSemi") {
        const r = w / 2;
        const springH = Math.max(0, h - r);
        addLine(layer, x, y, x + w, y);
        addLine(layer, x, y, x, y + springH);
        addLine(layer, x + w, y, x + w, y + springH);
        addArc(layer, x + r, y + springH, r, 0, 180);
      } else if (sub === "slopingTile" || sub === "slopingMetal") {
        addLine(layer, x, y, x + w, y);
        addLine(layer, x, y, x + w * 0.1, y + h);
        addLine(layer, x + w * 0.1, y + h, x + w * 0.9, y + h);
        addLine(layer, x + w * 0.9, y + h, x + w, y);
      } else if (sub === "slopingGable") {
        addLine(layer, x, y, x + w, y);
        addLine(layer, x, y, x + w / 2, y + h);
        addLine(layer, x + w / 2, y + h, x + w, y);
      } else {
        addRect(layer, x, y, w, h);
        if (el.generator === "window" || el.generator === "door") {
          addRect(layer, x + f, y + f, Math.max(1, w - 2 * f), Math.max(1, h - 2 * f));
          for (let i = 1; i < panes; i++) {
            const mx = x + f + ((w - 2 * f) * i) / panes;
            addLine(layer, mx, y + f, mx, y + h - f);
          }
        } else if (el.generator === "balcony" || el.generator === "railing") {
          addLine(layer, x, y + h - 3, x + w, y + h - 3);
          const step = Math.max(8, w / Math.max(4, panes * 2));
          for (let bx = x + step; bx < x + w - 1; bx += step) {
            addLine(layer, bx, y, bx, y + h - 3);
          }
        }
      }
      addText("TEXT", x + 2, y + h + 3, 6, `${el.label} (${FS.Units.formatFeetInches(w, true)}x${FS.Units.formatFeetInches(h, true)})`);
    }

    push(0, "ENDSEC");
    push(0, "EOF");
    return out.join("\r\n") + "\r\n";
  }

  function exportDxf() {
    const dxf = buildDxfString();
    triggerDownload(new Blob([dxf], { type: "application/dxf" }), "facade-studio-elevation-R12.dxf");
  }

  function computePrintScale(size) {
    // Nominal scale: drawing width (inches) vs printable sheet width (mm)
    const b = FS.State.state.building;
    const metrics = FS.State.getBuildingMetrics();
    let minX = -90, maxX = b.plotWidth + 115;
    for (const el of FS.State.state.elements) {
      minX = Math.min(minX, el.x - 24);
      maxX = Math.max(maxX, el.x + el.w + 24);
    }
    const drawingWidthMm = (maxX - minX) * 25.4;
    const printableMm = size === "A3" ? 390 : 270; // landscape, inside frame
    const ratio = Math.max(10, Math.round(drawingWidthMm / printableMm / 5) * 5);
    return `1:${ratio}`;
  }

  function northArrowSvg() {
    return `
      <svg width="34" height="34" viewBox="0 0 34 34" xmlns="http://www.w3.org/2000/svg">
        <circle cx="17" cy="17" r="15" fill="none" stroke="#111" stroke-width="1.2"/>
        <polygon points="17,4 21,20 17,16 13,20" fill="#111"/>
        <text x="17" y="30" text-anchor="middle" font-size="8" font-weight="700" fill="#111" font-family="sans-serif">N</text>
      </svg>`;
  }

  function renderPrintSheet() {
    const sheetEl = document.getElementById("printSheetContent");
    const size = document.getElementById("printSheetSize").value;
    const showDims = document.getElementById("printShowDims").checked;
    const showPos = document.getElementById("printShowPos").checked;
    const showSchedule = document.getElementById("printShowSchedule").checked;

    sheetEl.className = `print-sheet ${size === "A3" ? "sheet-a3" : "sheet-a4"}`;
    const b = FS.State.state.building;
    const metrics = FS.State.getBuildingMetrics();
    const svgMarkup = buildStandaloneSvg({ lightMode: true, showDims, showPositions: showPos, includeBg: true });

    const scheduleRows = FS.State.state.elements.map((el) => {
      const def = FS.Elements.getDefinition(el.type);
      return `<tr><td><strong>${el.label}</strong></td><td>${def.name}</td><td>${FS.Units.formatFeetInches(el.w, true)} × ${FS.Units.formatFeetInches(el.h, true)}</td><td>X: ${FS.Units.formatFeetInches(el.x, true)}</td><td>Y: ${FS.Units.formatFeetInches(el.y, true)}</td></tr>`;
    }).join("");

    const boq = FS.Boq.computeBoq();
    const scaleInput = document.getElementById("printScale");
    const scaleText = (scaleInput && scaleInput.value.trim()) || computePrintScale(size);
    if (scaleInput && !scaleInput.value.trim()) scaleInput.value = scaleText;
    const drawnByInput = document.getElementById("printDrawnBy");
    const drawnBy = (drawnByInput && drawnByInput.value.trim()) || "Facade Studio";
    const projectInput = document.getElementById("printProjectName");
    if (projectInput && document.activeElement !== projectInput) projectInput.value = b.title;

    sheetEl.innerHTML = `
      <div class="ps-frame">
        <div class="ps-drawing-area">${svgMarkup}</div>
        <div class="ps-bottom-grid" style="${showSchedule ? "" : "grid-template-columns: 1fr;"}">
          ${showSchedule ? `
            <div class="ps-schedule">
              <div style="font-weight:700;font-size:11px;margin-bottom:4px;">ELEMENT SCHEDULE &amp; POSITION DISTANCES (FROM LEFT PLOT EDGE &amp; GL)</div>
              <table>
                <thead><tr><th>Tag</th><th>Element</th><th>Size (W×H)</th><th>Dist X</th><th>Elev Y (GL)</th></tr></thead>
                <tbody>${scheduleRows || '<tr><td colspan="5">No elements placed</td></tr>'}</tbody>
              </table>
            </div>` : ""}
          <div class="ps-titleblock">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
              <h4 style="flex:1;">${b.title}</h4>
              <div style="text-align:center;">${northArrowSvg()}</div>
            </div>
            <div class="ps-tb-row"><span>Drawing:</span><strong>FRONT ELEVATION</strong></div>
            <div class="ps-tb-row"><span>Sheet Size:</span><strong>${size} Landscape</strong></div>
            <div class="ps-tb-row"><span>Scale:</span><strong>${scaleText} (NTS)</strong></div>
            <div class="ps-tb-row"><span>Plot Width:</span><strong>${FS.Units.formatFeetInches(b.plotWidth)}</strong></div>
            <div class="ps-tb-row"><span>Storeys:</span><strong>G+${b.floors - 1} (${b.floors} Floors)</strong></div>
            <div class="ps-tb-row"><span>Total Height:</span><strong>${FS.Units.formatFeetInches(metrics.parapetTopY)}</strong></div>
            <div class="ps-tb-row"><span>Date:</span><span>${new Date().toLocaleDateString()}</span></div>
            <div class="ps-tb-row"><span>Drawn By:</span><span>${drawnBy}</span></div>
            <div class="ps-tb-row"><span>Prepared in:</span><span>Facade Studio</span></div>
            <div style="border-top:2px solid #111;margin-top:6px;padding-top:5px;">
              <div style="font-weight:700;font-size:10.5px;margin-bottom:3px;">ESTIMATE SUMMARY (INDICATIVE)</div>
              <div class="ps-tb-row"><span>Finishes:</span><span>${FS.Boq.formatRs(boq.finishesTotal)}</span></div>
              <div class="ps-tb-row"><span>Elements (${boq.totalElements}):</span><span>${FS.Boq.formatRs(boq.elementsTotal)}</span></div>
              <div class="ps-tb-row" style="border-bottom:none;"><span><strong>Grand Total:</strong></span><strong>${FS.Boq.formatRs(boq.grandTotal)}</strong></div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function openPrintModal() {
    document.getElementById("printModal").classList.remove("hidden");
    renderPrintSheet();
  }
  function closePrintModal() {
    document.getElementById("printModal").classList.add("hidden");
  }

  FS.Exporters = { triggerDownload, buildStandaloneSvg, buildDxfString, exportSvg, exportPng, exportDxf, openPrintModal, closePrintModal, renderPrintSheet };
})(window);
