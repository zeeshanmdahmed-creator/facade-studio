/**
 * canvas.js — Interactive 2D Elevation Canvas, Rulers, Snapping, Zoom/Pan & Reference Image
 * Coordinates: worldX right from left plot edge (inches), worldY up from Ground Line (inches).
 */
(function (global) {
  const FS = (global.FacadeStudio = global.FacadeStudio || {});
  const BASE_PX_PER_INCH = 1.25;

  const view = { zoom: 1.0, panX: 140, panY: 520 };
  let svgEl, viewportEl, worldGroup;
  let layerGrid, layerRefImage, layerBuilding, layerElements, layerDimensions, layerGuides, layerSelection;
  let rulerTop, rulerLeft;
  let spacePressed = false;
  let dragOp = null;

  function pxPerInch() { return BASE_PX_PER_INCH * view.zoom; }

  function screenToWorld(clientX, clientY) {
    const rect = viewportEl.getBoundingClientRect();
    const scale = pxPerInch();
    return {
      x: (clientX - rect.left - view.panX) / scale,
      y: -(clientY - rect.top - view.panY) / scale
    };
  }

  function init() {
    svgEl = document.getElementById("elevationSvg");
    viewportEl = document.getElementById("canvasViewport");
    worldGroup = document.getElementById("worldGroup");
    layerGrid = document.getElementById("layerGrid");
    layerRefImage = document.getElementById("layerRefImage");
    layerBuilding = document.getElementById("layerBuilding");
    layerElements = document.getElementById("layerElements");
    layerDimensions = document.getElementById("layerDimensions");
    layerGuides = document.getElementById("layerGuides");
    layerSelection = document.getElementById("layerSelection");
    rulerTop = document.getElementById("rulerTop");
    rulerLeft = document.getElementById("rulerLeft");

    document.getElementById("svgDefs").innerHTML = FS.Materials.buildSvgDefsMarkup();
    bindPointerEvents();
    bindDropEvents();
    window.addEventListener("resize", () => renderRulers());
    fitToView();
  }

  function fitToView() {
    if (!viewportEl) return;
    const rect = viewportEl.getBoundingClientRect();
    if (rect.width < 50 || rect.height < 50) return;

    const metrics = FS.State.getBuildingMetrics();
    const targetW = metrics.plotWidth + 140;
    const targetH = metrics.totalHeight + 140;
    const zoomX = (rect.width * 0.86) / (targetW * BASE_PX_PER_INCH);
    const zoomY = (rect.height * 0.82) / (targetH * BASE_PX_PER_INCH);
    view.zoom = Math.max(0.5, Math.min(4.0, Math.min(zoomX, zoomY)));

    const scale = pxPerInch();
    view.panX = (rect.width - metrics.plotWidth * scale) / 2;
    view.panY = rect.height - 62;
    updateTransform();
    renderAll();
  }

  function setZoom(newZoom, pivotClientX, pivotClientY) {
    const clamped = Math.max(0.5, Math.min(4.0, newZoom));
    const rect = viewportEl.getBoundingClientRect();
    const px = pivotClientX !== undefined ? pivotClientX : rect.left + rect.width / 2;
    const py = pivotClientY !== undefined ? pivotClientY : rect.top + rect.height / 2;
    const before = screenToWorld(px, py);
    view.zoom = clamped;
    const scale = pxPerInch();
    view.panX = (px - rect.left) - before.x * scale;
    view.panY = (py - rect.top) + before.y * scale;
    updateTransform();
    renderGrid();
    renderSelection();
  }

  function updateTransform() {
    const scale = pxPerInch();
    worldGroup.setAttribute("transform", `translate(${view.panX}, ${view.panY}) scale(${scale})`);
    const zRead = document.getElementById("zoomReadout");
    if (zRead) zRead.textContent = Math.round(view.zoom * 100) + "%";
    renderRulers();
    updateStatusBar();
  }

  function renderRulers() {
    if (!rulerTop || !rulerLeft || !viewportEl) return;
    const rect = viewportEl.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const scale = pxPerInch();
    const labelStep = view.zoom < 0.7 ? 5 : view.zoom < 1.3 ? 2 : 1;

    // Top ruler
    rulerTop.width = Math.max(1, Math.floor(rect.width * dpr));
    rulerTop.height = Math.floor(26 * dpr);
    const ctxT = rulerTop.getContext("2d");
    ctxT.scale(dpr, dpr);
    ctxT.fillStyle = "#141414";
    ctxT.fillRect(0, 0, rect.width, 26);
    ctxT.font = "10px ui-monospace, monospace";
    const startFtX = Math.floor(-view.panX / (scale * 12)) - 1;
    const endFtX = Math.ceil((rect.width - view.panX) / (scale * 12)) + 1;
    for (let ft = startFtX; ft <= endFtX; ft++) {
      const sx = view.panX + ft * 12 * scale;
      const isMajor = ft % 5 === 0;
      ctxT.beginPath();
      ctxT.moveTo(sx, isMajor ? 8 : 16);
      ctxT.lineTo(sx, 26);
      ctxT.strokeStyle = ft === 0 ? "#FF7A00" : isMajor ? "#666666" : "#333333";
      ctxT.stroke();
      if (ft % labelStep === 0) {
        ctxT.fillStyle = ft === 0 ? "#FF7A00" : "#A8A29E";
        ctxT.fillText(`${ft}'`, sx + 3, 12);
      }
    }

    // Left ruler
    rulerLeft.width = Math.floor(26 * dpr);
    rulerLeft.height = Math.max(1, Math.floor(rect.height * dpr));
    const ctxL = rulerLeft.getContext("2d");
    ctxL.scale(dpr, dpr);
    ctxL.fillStyle = "#141414";
    ctxL.fillRect(0, 0, 26, rect.height);
    ctxL.font = "9px ui-monospace, monospace";
    const minFtY = Math.floor((view.panY - rect.height) / (scale * 12)) - 1;
    const maxFtY = Math.ceil(view.panY / (scale * 12)) + 1;
    for (let ft = minFtY; ft <= maxFtY; ft++) {
      const sy = view.panY - ft * 12 * scale;
      const isMajor = ft % 5 === 0;
      ctxL.beginPath();
      ctxL.moveTo(isMajor ? 8 : 16, sy);
      ctxL.lineTo(26, sy);
      ctxL.strokeStyle = ft === 0 ? "#FF7A00" : isMajor ? "#666666" : "#333333";
      ctxL.stroke();
      if (ft % labelStep === 0) {
        ctxL.save();
        ctxL.translate(10, sy - 2);
        ctxL.rotate(-Math.PI / 2);
        ctxL.fillStyle = ft === 0 ? "#FF7A00" : "#A8A29E";
        ctxL.fillText(`${ft}'`, 0, 0);
        ctxL.restore();
      }
    }
  }

  function renderGrid() {
    const metrics = FS.State.getBuildingMetrics();
    const minX = -240, maxX = metrics.plotWidth + 240;
    const minY = -60, maxY = metrics.totalHeight + 240;
    const inv = 1 / pxPerInch();
    let minor = "", major = "", fiveFt = "";
    const snap = FS.State.state.snapInches;

    if (snap > 0 && snap < 12 && view.zoom >= 1.2) {
      for (let x = minX; x <= maxX; x += snap) if (x % 12 !== 0) minor += `M${x},${-maxY} V${-minY}`;
      for (let y = minY; y <= maxY; y += snap) if (y % 12 !== 0) minor += `M${minX},${-y} H${maxX}`;
    }
    for (let x = minX; x <= maxX; x += 12) {
      if (x % 60 === 0) fiveFt += `M${x},${-maxY} V${-minY}`;
      else major += `M${x},${-maxY} V${-minY}`;
    }
    for (let y = minY; y <= maxY; y += 12) {
      if (y % 60 === 0) fiveFt += `M${minX},${-y} H${maxX}`;
      else major += `M${minX},${-y} H${maxX}`;
    }
    layerGrid.innerHTML = `
      ${minor ? `<path d="${minor}" stroke="#161616" stroke-width="${0.7 * inv}" fill="none"/>` : ""}
      <path d="${major}" stroke="#1C1C1C" stroke-width="${0.8 * inv}" fill="none"/>
      <path d="${fiveFt}" stroke="#272727" stroke-width="${1.0 * inv}" fill="none"/>
    `;
  }

  function renderRefImage() {
    const ref = FS.State.state.refImage;
    const bar = document.getElementById("refImageBar");
    if (!ref.dataUrl) {
      layerRefImage.innerHTML = "";
      if (bar) bar.classList.add("hidden");
      return;
    }
    if (bar) {
      bar.classList.remove("hidden");
      document.getElementById("refOpacity").value = ref.opacity;
      document.getElementById("btnRefEdit").classList.toggle("active", ref.editMode);
      document.getElementById("btnRefToggle").textContent = ref.visible ? "Hide" : "Show";
    }
    if (!ref.visible) { layerRefImage.innerHTML = ""; return; }

    const svgY = -(ref.y + ref.h);
    const inv = 1 / pxPerInch();
    let handles = "";
    if (ref.editMode) {
      const hs = 9 * inv;
      const corners = [
        { dir: "nw", cx: ref.x, cy: svgY },
        { dir: "ne", cx: ref.x + ref.w, cy: svgY },
        { dir: "sw", cx: ref.x, cy: svgY + ref.h },
        { dir: "se", cx: ref.x + ref.w, cy: svgY + ref.h }
      ];
      handles = `
        <rect x="${ref.x}" y="${svgY}" width="${ref.w}" height="${ref.h}" fill="none" stroke="#38BDF8" stroke-width="${1.8 * inv}" stroke-dasharray="${5 * inv},${3 * inv}" pointer-events="none"/>
        ${corners.map((c) => `<rect class="ref-handle" data-ref-handle="${c.dir}" x="${c.cx - hs / 2}" y="${c.cy - hs / 2}" width="${hs}" height="${hs}" fill="#38BDF8" stroke="#0A0A0A" stroke-width="${inv}" style="cursor:${c.dir}-resize"/>`).join("")}
      `;
    }
    layerRefImage.innerHTML = `
      <image href="${ref.dataUrl}" x="${ref.x}" y="${svgY}" width="${ref.w}" height="${ref.h}"
             opacity="${ref.opacity / 100}" preserveAspectRatio="none"
             class="${ref.editMode ? "ref-draggable" : ""}"
             style="cursor:${ref.editMode ? "move" : "default"}; pointer-events:${ref.editMode ? "all" : "none"}" />
      ${handles}
    `;
  }

  function renderBuildingMarkup(forPrintLightMode) {
    const b = FS.State.state.building;
    const bands = FS.State.getFloorBands();
    const metrics = FS.State.getBuildingMetrics();
    const wallFill = FS.Materials.getFillUrl(FS.Materials.getWallFinish(b.wallFinishId));
    const plinthFill = FS.Materials.getFillUrl(FS.Materials.getWallFinish(b.plinthFinishId));
    const parapetFill = FS.Materials.getFillUrl(FS.Materials.getWallFinish(b.parapetFinishId));
    const labelColor = forPrintLightMode ? "#222222" : "#A8A29E";
    const accentColor = forPrintLightMode ? "#111111" : "#FF7A00";

    let svg = "";
    if (b.plinthHeight > 0) {
      svg += `<rect x="0" y="${-b.plinthHeight}" width="${b.plotWidth}" height="${b.plinthHeight}" fill="${plinthFill}" stroke="#1E1E1E" stroke-width="1.2"/>`;
    }
    for (const band of bands) {
      const topSvgY = -band.topY;
      svg += `<rect x="0" y="${topSvgY}" width="${b.plotWidth}" height="${band.height}" fill="${wallFill}" stroke="#1E1E1E" stroke-width="1.2"/>`;
      svg += `<rect x="-2" y="${topSvgY}" width="${b.plotWidth + 4}" height="${Math.max(2, b.slabThickness || 6)}" fill="rgba(160,160,160,0.35)" stroke="#333" stroke-width="0.7"/>`;
      svg += `
        <line x1="${b.plotWidth + 6}" y1="${-band.bottomY}" x2="${b.plotWidth + 32}" y2="${-band.bottomY}" stroke="${labelColor}" stroke-width="0.9" stroke-dasharray="3,2"/>
        <text x="${b.plotWidth + 35}" y="${-band.bottomY + 3}" fill="${labelColor}" font-size="9" font-family="ui-monospace, monospace">${band.shortName} +${FS.Units.formatFeetInches(band.bottomY, true)}</text>
      `;
    }
    if (b.parapetHeight > 0) {
      svg += `<rect x="0" y="${-metrics.parapetTopY}" width="${b.plotWidth}" height="${b.parapetHeight}" fill="${parapetFill}" stroke="#1E1E1E" stroke-width="1.2"/>`;
      svg += `<rect x="-2.5" y="${-metrics.parapetTopY - 2.5}" width="${b.plotWidth + 5}" height="3" fill="#6B6862" stroke="#111" stroke-width="0.8"/>`;
    }
    svg += `
      <line x1="${b.plotWidth + 6}" y1="${-metrics.terraceY}" x2="${b.plotWidth + 32}" y2="${-metrics.terraceY}" stroke="${labelColor}" stroke-width="0.9" stroke-dasharray="3,2"/>
      <text x="${b.plotWidth + 35}" y="${-metrics.terraceY + 3}" fill="${labelColor}" font-size="9" font-family="ui-monospace, monospace">TERR +${FS.Units.formatFeetInches(metrics.terraceY, true)}</text>
      <line x1="${b.plotWidth + 6}" y1="${-metrics.parapetTopY}" x2="${b.plotWidth + 32}" y2="${-metrics.parapetTopY}" stroke="${accentColor}" stroke-width="0.9" stroke-dasharray="3,2"/>
      <text x="${b.plotWidth + 35}" y="${-metrics.parapetTopY + 3}" fill="${accentColor}" font-size="9" font-family="ui-monospace, monospace" font-weight="600">TOP +${FS.Units.formatFeetInches(metrics.parapetTopY, true)}</text>
      <rect x="-120" y="0" width="${b.plotWidth + 240}" height="18" fill="url(#pat-earth-hatch)" opacity="0.55"/>
      <line x1="-130" y1="0" x2="${b.plotWidth + 130}" y2="0" stroke="${accentColor}" stroke-width="2.2"/>
      <polygon points="-128,0 -120,-7 -112,0" fill="${accentColor}"/>
      <text x="-108" y="-4" fill="${accentColor}" font-size="9.5" font-family="ui-monospace, monospace" font-weight="700">±0'-0" GL</text>
    `;
    return svg;
  }

  function renderBuilding() { layerBuilding.innerHTML = renderBuildingMarkup(false); }

  function renderElements() {
    let html = "";
    for (const el of FS.State.state.elements) {
      const svgY = -(el.y + el.h);
      const flip = el.flipH ? `translate(${el.w}, 0) scale(-1, 1)` : "";
      html += `<g class="el-node" data-id="${el.id}" transform="translate(${el.x}, ${svgY})" opacity="${(el.opacity || 100) / 100}" style="cursor:move"><g transform="${flip}">${FS.Generators.renderElementSvg(el)}</g></g>`;
    }
    layerElements.innerHTML = html;
  }

  function dimTick(x, y, stroke) {
    // 45-degree architectural tick mark centred on (x, y)
    return `<line x1="${x - 3}" y1="${y + 3}" x2="${x + 3}" y2="${y - 3}" stroke="${stroke}" stroke-width="1.1"/>`;
  }

  function renderDimensionsMarkup(forPrintLightMode, includePositionDistances) {
    const b = FS.State.state.building;
    const metrics = FS.State.getBuildingMetrics();
    const bands = FS.State.getFloorBands();
    const stroke = forPrintLightMode ? "#222222" : "#FF7A00";
    const textFill = forPrintLightMode ? "#111111" : "#FF9B42";

    let svg = `
      <line x1="0" y1="6" x2="0" y2="35" stroke="${stroke}" stroke-width="0.8"/>
      <line x1="${b.plotWidth}" y1="6" x2="${b.plotWidth}" y2="35" stroke="${stroke}" stroke-width="0.8"/>
      <line x1="0" y1="30" x2="${b.plotWidth}" y2="30" stroke="${stroke}" stroke-width="1"/>
      ${dimTick(0, 30, stroke)}${dimTick(b.plotWidth, 30, stroke)}
      <text x="${b.plotWidth / 2}" y="27" text-anchor="middle" fill="${textFill}" font-size="10.5" font-family="ui-monospace, monospace" font-weight="700">PLOT WIDTH: ${FS.Units.formatFeetInches(b.plotWidth)}</text>
      <line x1="-6" y1="0" x2="-61" y2="0" stroke="${stroke}" stroke-width="0.8"/>
      <line x1="-6" y1="${-metrics.parapetTopY}" x2="-61" y2="${-metrics.parapetTopY}" stroke="${stroke}" stroke-width="0.8"/>
      <line x1="-56" y1="0" x2="-56" y2="${-metrics.parapetTopY}" stroke="${stroke}" stroke-width="1"/>
      ${dimTick(-56, 0, stroke)}${dimTick(-56, -metrics.parapetTopY, stroke)}
      <text x="-60" y="${-metrics.parapetTopY / 2}" text-anchor="middle" fill="${textFill}" font-size="10" font-family="ui-monospace, monospace" font-weight="700" transform="rotate(-90 -60 ${-metrics.parapetTopY / 2})">TOTAL HT ${FS.Units.formatFeetInches(metrics.parapetTopY)}</text>
    `;

    const segments = [];
    if (b.plinthHeight > 0) segments.push({ y1: 0, y2: b.plinthHeight, label: FS.Units.formatFeetInches(b.plinthHeight, true) });
    for (const band of bands) segments.push({ y1: band.bottomY, y2: band.topY, label: FS.Units.formatFeetInches(band.height, true) });
    if (b.parapetHeight > 0) segments.push({ y1: metrics.terraceY, y2: metrics.parapetTopY, label: FS.Units.formatFeetInches(b.parapetHeight, true) });

    for (const seg of segments) {
      const midY = -((seg.y1 + seg.y2) / 2);
      svg += `
        <line x1="-4" y1="${-seg.y1}" x2="-32" y2="${-seg.y1}" stroke="${stroke}" stroke-width="0.7" opacity="0.75"/>
        <line x1="-4" y1="${-seg.y2}" x2="-32" y2="${-seg.y2}" stroke="${stroke}" stroke-width="0.7" opacity="0.75"/>
        <line x1="-28" y1="${-seg.y1}" x2="-28" y2="${-seg.y2}" stroke="${stroke}" stroke-width="0.9"/>
        ${dimTick(-28, -seg.y1, stroke)}${dimTick(-28, -seg.y2, stroke)}
        <text x="-31" y="${midY + 3}" text-anchor="end" fill="${textFill}" font-size="8.5" font-family="ui-monospace, monospace">${seg.label}</text>
      `;
    }

    if (includePositionDistances) {
      for (const el of FS.State.state.elements) {
        const cx = el.x + el.w / 2, cy = -(el.y + el.h / 2);
        svg += `
          <rect x="${cx - 26}" y="${cy - 8}" width="52" height="16" rx="2" fill="rgba(255,255,255,0.88)" stroke="#333" stroke-width="0.6"/>
          <text x="${cx}" y="${cy - 0.5}" text-anchor="middle" fill="#111" font-size="6.5" font-family="ui-monospace, monospace" font-weight="700">${el.label}</text>
          <text x="${cx}" y="${cy + 6}" text-anchor="middle" fill="#444" font-size="5.5" font-family="ui-monospace, monospace">X:${FS.Units.formatFeetInches(el.x, true)} Y:${FS.Units.formatFeetInches(el.y, true)}</text>
        `;
      }
    }
    return svg;
  }

  function renderDimensions() {
    layerDimensions.innerHTML = FS.State.state.showDims ? renderDimensionsMarkup(false, false) : "";
  }

  function renderSelection() {
    const selected = FS.State.getSelectedElements();
    const el = FS.State.getSelectedElement();
    const summary = document.getElementById("selectionSummary");
    if (!el || selected.length === 0) {
      layerSelection.innerHTML = "";
      if (summary) summary.textContent = "No selection";
      return;
    }
    const def = FS.Elements.getDefinition(el.type);
    if (summary) {
      summary.textContent = selected.length > 1
        ? `${selected.length} elements selected (primary: ${def.name} ${el.label})`
        : `${def.name} (${el.label}) — ${FS.Units.formatFeetInches(el.w)} × ${FS.Units.formatFeetInches(el.h)} @ X:${FS.Units.formatFeetInches(el.x)}, Y:${FS.Units.formatFeetInches(el.y)}`;
    }

    const inv = 1 / pxPerInch();
    let html = "";

    // Outline every selected element
    for (const s of selected) {
      const sY = -(s.y + s.h);
      const isPrimary = s.id === el.id;
      html += `<rect x="${s.x}" y="${sY}" width="${s.w}" height="${s.h}" fill="rgba(255, 122, 0, ${isPrimary ? 0.08 : 0.05})" stroke="#FF7A00" stroke-width="${(isPrimary ? 1.8 : 1.2) * inv}" ${isPrimary ? "" : `stroke-dasharray="${5 * inv},${3 * inv}"`} pointer-events="none"/>`;
    }

    if (selected.length > 1) {
      // Group bounding box + count label
      const minX = Math.min(...selected.map((s) => s.x));
      const maxX = Math.max(...selected.map((s) => s.x + s.w));
      const minY = Math.min(...selected.map((s) => s.y));
      const maxY = Math.max(...selected.map((s) => s.y + s.h));
      const gY = -maxY;
      const labelText = `${selected.length} selected — ${FS.Units.formatFeetInches(maxX - minX, true)} × ${FS.Units.formatFeetInches(maxY - minY, true)}`;
      const badgeW = Math.max(54, labelText.length * 6.5) * inv;
      const badgeH = 17 * inv;
      html += `
        <rect x="${minX}" y="${gY}" width="${maxX - minX}" height="${maxY - minY}" fill="none" stroke="#FF7A00" stroke-width="${1.4 * inv}" stroke-dasharray="${7 * inv},${4 * inv}" pointer-events="none"/>
        <rect x="${(minX + maxX) / 2 - badgeW / 2}" y="${gY - badgeH - 5 * inv}" width="${badgeW}" height="${badgeH}" rx="${3 * inv}" fill="#1A1A1A" stroke="#FF7A00" stroke-width="${inv}" pointer-events="none"/>
        <text x="${(minX + maxX) / 2}" y="${gY - 9 * inv}" text-anchor="middle" fill="#FFFFFF" font-size="${10.5 * inv}" font-family="ui-monospace, monospace" pointer-events="none">${labelText}</text>
      `;
      layerSelection.innerHTML = html;
      return;
    }

    // Single selection: resize handles + size badge + dimension lines
    const svgY = -(el.y + el.h);
    const hs = 11 * inv;
    const corners = [
      { dir: "nw", cx: el.x, cy: svgY },
      { dir: "ne", cx: el.x + el.w, cy: svgY },
      { dir: "sw", cx: el.x, cy: svgY + el.h },
      { dir: "se", cx: el.x + el.w, cy: svgY + el.h }
    ];
    const labelText = `${FS.Units.formatFeetInches(el.w, true)} × ${FS.Units.formatFeetInches(el.h, true)}`;
    const badgeW = Math.max(54, labelText.length * 6.5) * inv;
    const badgeH = 17 * inv;

    let dims = "";
    if (FS.State.state.showDims) {
      const dimOff = 14 * inv;
      const tick = (tx, ty) => `<line x1="${tx - 2.5 * inv}" y1="${ty + 2.5 * inv}" x2="${tx + 2.5 * inv}" y2="${ty - 2.5 * inv}" stroke="#FF7A00" stroke-width="${inv}"/>`;
      dims = `
        <line x1="${el.x}" y1="${svgY - dimOff}" x2="${el.x + el.w}" y2="${svgY - dimOff}" stroke="#FF7A00" stroke-width="${inv}" pointer-events="none"/>
        ${tick(el.x, svgY - dimOff)}${tick(el.x + el.w, svgY - dimOff)}
        <line x1="${el.x + el.w + dimOff}" y1="${svgY}" x2="${el.x + el.w + dimOff}" y2="${svgY + el.h}" stroke="#FF7A00" stroke-width="${inv}" pointer-events="none"/>
        ${tick(el.x + el.w + dimOff, svgY)}${tick(el.x + el.w + dimOff, svgY + el.h)}
      `;
    }

    html += `
      ${dims}
      <rect x="${el.x + el.w / 2 - badgeW / 2}" y="${svgY - badgeH - 5 * inv}" width="${badgeW}" height="${badgeH}" rx="${3 * inv}" fill="#1A1A1A" stroke="#FF7A00" stroke-width="${inv}" pointer-events="none"/>
      <text x="${el.x + el.w / 2}" y="${svgY - 9 * inv}" text-anchor="middle" fill="#FFFFFF" font-size="${10.5 * inv}" font-family="ui-monospace, monospace" pointer-events="none">${labelText}</text>
      ${corners.map((c) => `<rect class="resize-handle" data-handle="${c.dir}" x="${c.cx - hs / 2}" y="${c.cy - hs / 2}" width="${hs}" height="${hs}" rx="${1.5 * inv}" fill="#FF7A00" stroke="#0A0A0A" stroke-width="${1.2 * inv}" style="cursor:${c.dir}-resize"/>`).join("")}
    `;
    layerSelection.innerHTML = html;
  }

  function updateStatusBar() {
    const zoomEl = document.getElementById("statusZoom");
    if (zoomEl) zoomEl.textContent = `Zoom ${Math.round(view.zoom * 100)}%`;
    const snapEl = document.getElementById("statusSnap");
    if (snapEl) {
      const s = FS.State.state.snapInches;
      snapEl.textContent = s > 0 ? `Snap ${s >= 12 ? "1'" : s + '"'}` : "Snap Off";
    }
    const countEl = document.getElementById("statusCount");
    if (countEl) countEl.textContent = `${FS.State.state.elements.length} elements`;
  }

  function applySmartSnap(x, y, w, h, ignoreId) {
    const snap = FS.State.state.snapInches;
    let nx = FS.Units.snapValue(x, snap);
    let ny = FS.Units.snapValue(y, snap);
    const guides = [];
    if (!FS.State.state.edgeSnap) { layerGuides.innerHTML = ""; return { x: nx, y: ny }; }
    const ignoreSet = new Set(Array.isArray(ignoreId) ? ignoreId : ignoreId ? [ignoreId] : []);

    const tol = Math.max(3, 7 / pxPerInch());
    const targetXs = [0, FS.State.state.building.plotWidth, FS.State.state.building.plotWidth / 2];
    const targetYs = [0, FS.State.state.building.plinthHeight];
    for (const band of FS.State.getFloorBands()) targetYs.push(band.bottomY, band.topY, band.bottomY + 36, band.bottomY + 84);
    for (const other of FS.State.state.elements) {
      if (ignoreSet.has(other.id)) continue;
      targetXs.push(other.x, other.x + other.w, other.x + other.w / 2);
      targetYs.push(other.y, other.y + other.h, other.y + other.h / 2);
    }

    let bestDx = tol + 1, sx = null, gx = null, gxCentre = false;
    for (const off of [0, w, w / 2]) {
      for (const tx of targetXs) {
        const d = Math.abs(x + off - tx);
        if (d < bestDx) { bestDx = d; sx = tx - off; gx = tx; gxCentre = off === w / 2; }
      }
    }
    if (sx !== null) { nx = sx; guides.push({ type: "v", pos: gx, centre: gxCentre }); }

    let bestDy = tol + 1, sy = null, gy = null, gyCentre = false;
    for (const off of [0, h, h / 2]) {
      for (const ty of targetYs) {
        const d = Math.abs(y + off - ty);
        if (d < bestDy) { bestDy = d; sy = ty - off; gy = ty; gyCentre = off === h / 2; }
      }
    }
    if (sy !== null) { ny = sy; guides.push({ type: "h", pos: gy, centre: gyCentre }); }

    const inv = 1 / pxPerInch();
    layerGuides.innerHTML = guides.map((g) => {
      const color = g.centre ? "#E879F9" : "#FF7A00"; // magenta = centre alignment, orange = edge alignment
      return g.type === "v"
        ? `<line x1="${g.pos}" y1="-1500" x2="${g.pos}" y2="300" stroke="${color}" stroke-width="${inv}" stroke-dasharray="${4 * inv},${3 * inv}" opacity="0.9"/>`
        : `<line x1="-600" y1="${-g.pos}" x2="1800" y2="${-g.pos}" stroke="${color}" stroke-width="${inv}" stroke-dasharray="${4 * inv},${3 * inv}" opacity="0.9"/>`;
    }).join("");
    return { x: nx, y: ny };
  }

  function bindPointerEvents() {
    window.addEventListener("keydown", (e) => {
      if (e.code === "Space" && document.activeElement.tagName !== "INPUT") {
        spacePressed = true;
        svgEl.classList.add("pan-mode");
      }
    });
    window.addEventListener("keyup", (e) => {
      if (e.code === "Space") {
        spacePressed = false;
        if (!FS.State.state.panMode) svgEl.classList.remove("pan-mode");
      }
    });

    viewportEl.addEventListener("wheel", (e) => {
      e.preventDefault();
      setZoom(view.zoom * (e.deltaY < 0 ? 1.12 : 0.89), e.clientX, e.clientY);
    }, { passive: false });

    svgEl.addEventListener("pointerdown", (e) => {
      svgEl.setPointerCapture(e.pointerId);
      const world = screenToWorld(e.clientX, e.clientY);

      if (spacePressed || e.button === 1 || FS.State.state.panMode) {
        dragOp = { kind: "pan", startClientX: e.clientX, startClientY: e.clientY, origPanX: view.panX, origPanY: view.panY };
        return;
      }

      const handleEl = e.target.closest("[data-handle]");
      if (handleEl) {
        const el = FS.State.getSelectedElement();
        if (el) {
          FS.State.pushUndo();
          dragOp = { kind: "resize", dir: handleEl.getAttribute("data-handle"), elId: el.id, startWorld: world, orig: { x: el.x, y: el.y, w: el.w, h: el.h } };
          return;
        }
      }

      const refHandle = e.target.closest("[data-ref-handle]");
      if (refHandle && FS.State.state.refImage.editMode) {
        const ref = FS.State.state.refImage;
        dragOp = { kind: "ref-resize", dir: refHandle.getAttribute("data-ref-handle"), startWorld: world, orig: { x: ref.x, y: ref.y, w: ref.w, h: ref.h } };
        return;
      }
      if (e.target.classList.contains("ref-draggable") && FS.State.state.refImage.editMode) {
        const ref = FS.State.state.refImage;
        dragOp = { kind: "ref-move", startWorld: world, orig: { x: ref.x, y: ref.y } };
        return;
      }

      const elNode = e.target.closest(".el-node");
      if (elNode) {
        const clickedId = elNode.getAttribute("data-id");
        if (e.shiftKey) {
          FS.State.toggleSelection(clickedId);
          FS.State.notify("select");
          if (!FS.State.getSelectedIds().includes(clickedId)) return; // toggled OFF — no drag
        } else if (!FS.State.getSelectedIds().includes(clickedId)) {
          FS.State.setSelection([clickedId]);
          FS.State.notify("select");
        } else {
          // Already part of selection: make it primary, keep the group
          const ids = FS.State.getSelectedIds().filter((id) => id !== clickedId);
          ids.push(clickedId);
          FS.State.setSelection(ids);
          FS.State.notify("select");
        }
        const group = FS.State.getSelectedElements();
        if (group.length) {
          FS.State.pushUndo();
          dragOp = {
            kind: "move",
            elId: clickedId,
            startWorld: world,
            items: group.map((g) => ({ id: g.id, x: g.x, y: g.y, w: g.w, h: g.h }))
          };
        }
        return;
      }

      if (FS.State.getSelectedIds().length) {
        FS.State.setSelection([]);
        FS.State.notify("select");
      }
    });

    svgEl.addEventListener("pointermove", (e) => {
      const world = screenToWorld(e.clientX, e.clientY);
      const coordsEl = document.getElementById("cursorCoords");
      if (coordsEl) coordsEl.textContent = `X: ${FS.Units.formatFeetInches(world.x)}  |  Y: ${FS.Units.formatFeetInches(world.y)}`;
      if (!dragOp) return;

      if (dragOp.kind === "pan") {
        view.panX = dragOp.origPanX + (e.clientX - dragOp.startClientX);
        view.panY = dragOp.origPanY + (e.clientY - dragOp.startClientY);
        updateTransform();
        return;
      }

      const dx = world.x - dragOp.startWorld.x;
      const dy = world.y - dragOp.startWorld.y;

      if (dragOp.kind === "move") {
        const primary = dragOp.items.find((it) => it.id === dragOp.elId) || dragOp.items[0];
        if (!primary) return;
        const snapped = applySmartSnap(primary.x + dx, primary.y + dy, primary.w, primary.h, dragOp.items.map((it) => it.id));
        const ddx = snapped.x - primary.x;
        const ddy = snapped.y - primary.y;
        for (const it of dragOp.items) {
          const el = FS.State.state.elements.find((item) => item.id === it.id);
          if (el) { el.x = it.x + ddx; el.y = it.y + ddy; }
        }
        renderElements();
        renderSelection();
        return;
      }

      if (dragOp.kind === "resize") {
        const el = FS.State.state.elements.find((item) => item.id === dragOp.elId);
        if (!el) return;
        const snap = FS.State.state.snapInches;
        const minSize = 6;
        let { x, y, w, h } = dragOp.orig;
        if (dragOp.dir.includes("e")) w = Math.max(minSize, FS.Units.snapValue(dragOp.orig.w + dx, snap));
        if (dragOp.dir.includes("w")) {
          const right = dragOp.orig.x + dragOp.orig.w;
          x = Math.min(right - minSize, FS.Units.snapValue(dragOp.orig.x + dx, snap));
          w = right - x;
        }
        if (dragOp.dir.includes("n")) h = Math.max(minSize, FS.Units.snapValue(dragOp.orig.h + dy, snap));
        if (dragOp.dir.includes("s")) {
          const top = dragOp.orig.y + dragOp.orig.h;
          y = Math.min(top - minSize, FS.Units.snapValue(dragOp.orig.y + dy, snap));
          h = top - y;
        }
        el.x = x; el.y = y; el.w = w; el.h = h;
        renderElements();
        renderSelection();
        return;
      }

      if (dragOp.kind === "ref-move") {
        FS.State.state.refImage.x = dragOp.orig.x + dx;
        FS.State.state.refImage.y = dragOp.orig.y + dy;
        renderRefImage();
        return;
      }

      if (dragOp.kind === "ref-resize") {
        const ref = FS.State.state.refImage;
        let { x, y, w, h } = dragOp.orig;
        if (dragOp.dir.includes("e")) w = Math.max(24, dragOp.orig.w + dx);
        if (dragOp.dir.includes("w")) { x = Math.min(dragOp.orig.x + dragOp.orig.w - 24, dragOp.orig.x + dx); w = dragOp.orig.x + dragOp.orig.w - x; }
        if (dragOp.dir.includes("n")) h = Math.max(24, dragOp.orig.h + dy);
        if (dragOp.dir.includes("s")) { y = Math.min(dragOp.orig.y + dragOp.orig.h - 24, dragOp.orig.y + dy); h = dragOp.orig.y + dragOp.orig.h - y; }
        ref.x = x; ref.y = y; ref.w = w; ref.h = h;
        renderRefImage();
      }
    });

    svgEl.addEventListener("pointerup", () => {
      if (!dragOp) return;
      const op = dragOp;
      dragOp = null;
      layerGuides.innerHTML = "";
      if (op.kind !== "pan") {
        FS.State.notify("transform");
        FS.State.scheduleAutosave();
      }
    });
  }

  function bindDropEvents() {
    viewportEl.addEventListener("dragover", (e) => { e.preventDefault(); e.dataTransfer.dropEffect = "copy"; });
    viewportEl.addEventListener("drop", (e) => {
      e.preventDefault();
      const type = e.dataTransfer.getData("text/plain");
      if (!type) return;
      const def = FS.Elements.getDefinition(type);
      const world = screenToWorld(e.clientX, e.clientY);
      FS.State.addElement(type, world.x - def.w / 2, world.y - def.h / 2);
    });
  }

  function renderAll() {
    renderGrid();
    renderRefImage();
    renderBuilding();
    renderElements();
    renderDimensions();
    renderSelection();
    renderRulers();
    updateStatusBar();
  }

  FS.Canvas = { init, view, fitToView, setZoom, renderAll, renderBuildingMarkup, renderDimensionsMarkup, updateStatusBar };
})(window);
