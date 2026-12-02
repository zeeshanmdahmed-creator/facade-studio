/**
 * view3d.js — Lightweight 3D massing preview (100% offline, no libraries).
 * Pure-JS orthographic projector on a 2D canvas: building box from plot width
 * x total height, elements placed on the front face at their 2D positions,
 * balconies/panels extruded by their Depth value. Drag to orbit, wheel to zoom.
 * Flat colours from element materials; glass stays plain flat.
 */
(function (global) {
  const FS = (global.FacadeStudio = global.FacadeStudio || {});

  const camera = { azimuth: -32, elevation: 18, zoom: 1.0 };
  let canvasEl = null, ctx = null, overlayEl = null;
  let dragging = false, lastX = 0, lastY = 0;

  function shade(hex, factor) {
    // hex like #RRGGBB -> shaded rgb() string
    const n = parseInt(String(hex).replace("#", ""), 16);
    if (isNaN(n)) return hex;
    const r = Math.min(255, Math.max(0, Math.round(((n >> 16) & 255) * factor)));
    const g = Math.min(255, Math.max(0, Math.round(((n >> 8) & 255) * factor)));
    const b = Math.min(255, Math.max(0, Math.round((n & 255) * factor)));
    return `rgb(${r},${g},${b})`;
  }

  function defaultDepth(el) {
    if (typeof el.depth === "number" && el.depth > 0) return el.depth;
    if (el.generator === "balcony") return 36;
    if (el.generator === "cladding") return 2;
    if (el.generator === "railing") return 3;
    if (el.generator === "structural") return 4;
    if (el.generator === "roof") return 6;
    return 1;
  }

  function elementColor(el) {
    const def = FS.Elements.getDefinition(el.type);
    if (def.isOpening || el.generator === "window" || el.generator === "door") {
      const tint = (el.params && el.params.glassTint) || "clear";
      // Doors read better in their material colour; windows in flat glass
      if (el.generator === "window") return FS.Materials.getGlassFill(tint);
    }
    return FS.Materials.getSwatch(el.swatchId).color;
  }

  function project(p, cx, cy, scale) {
    const az = (camera.azimuth * Math.PI) / 180;
    const el2 = (camera.elevation * Math.PI) / 180;
    // Rotate around Y (azimuth), then tilt around X (elevation)
    const x1 = p.x * Math.cos(az) - p.z * Math.sin(az);
    const z1 = p.x * Math.sin(az) + p.z * Math.cos(az);
    const y2 = p.y * Math.cos(el2) - z1 * Math.sin(el2);
    const z2 = p.y * Math.sin(el2) + z1 * Math.cos(el2);
    return { sx: cx + x1 * scale, sy: cy - y2 * scale, depth: z2 };
  }

  function drawFace(points, fill, stroke) {
    if (!points.length) return;
    ctx.beginPath();
    ctx.moveTo(points[0].sx, points[0].sy);
    for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].sx, points[i].sy);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke(); }
  }

  function boxFaces(x, y, z, w, h, d, colors) {
    // Returns faces of an axis-aligned box: front (z+d), top, right side
    const c = [
      { x, y, z }, { x: x + w, y, z }, { x: x + w, y: y + h, z }, { x, y: y + h, z },
      { x, y, z: z + d }, { x: x + w, y, z: z + d }, { x: x + w, y: y + h, z: z + d }, { x, y: y + h, z: z + d }
    ];
    return [
      { pts: [c[4], c[5], c[6], c[7]], fill: colors.front },
      { pts: [c[3], c[2], c[6], c[7]], fill: colors.top },
      { pts: [c[1], c[5], c[6], c[2]], fill: colors.side }
    ];
  }

  function render() {
    if (!canvasEl || !ctx) return;
    const rect = canvasEl.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const W = Math.max(200, Math.floor(rect.width));
    const H = Math.max(200, Math.floor(rect.height));
    if (canvasEl.width !== W * dpr) { canvasEl.width = W * dpr; canvasEl.height = H * dpr; }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Background
    ctx.fillStyle = "#0A0A0A";
    ctx.fillRect(0, 0, W, H);

    const b = FS.State.state.building;
    const metrics = FS.State.getBuildingMetrics();
    const plotW = b.plotWidth;
    const totalH = metrics.parapetTopY;
    const depth = Math.min(420, Math.max(180, plotW * 0.8));

    // Fit scale
    const diag = Math.sqrt(plotW * plotW + totalH * totalH + depth * depth);
    const scale = (Math.min(W, H) * 0.82 * camera.zoom) / diag;
    const cx = W / 2;
    const cy = H * 0.62;

    const P = (x, y, z) => project({ x: x - plotW / 2, y, z: z - depth / 2 }, cx, cy, scale);

    // Ground plane
    const gPad = 120;
    drawFace([P(-gPad, 0, -gPad), P(plotW + gPad, 0, -gPad), P(plotW + gPad, 0, depth + gPad), P(-gPad, 0, depth + gPad)], "#161616", "#262626");
    // Ground grid lines every 5 ft
    ctx.strokeStyle = "#222222";
    ctx.lineWidth = 1;
    for (let gx = -60; gx <= plotW + 60; gx += 60) {
      const a = P(gx, 0, -60), c = P(gx, 0, depth + 60);
      ctx.beginPath(); ctx.moveTo(a.sx, a.sy); ctx.lineTo(c.sx, c.sy); ctx.stroke();
    }

    const wallColor = FS.Materials.getWallFinish(b.wallFinishId).color;
    const faces = [];

    // Building box
    for (const f of boxFaces(0, 0, 0, plotW, totalH, depth, {
      front: wallColor, top: shade(wallColor, 1.12), side: shade(wallColor, 0.72)
    })) faces.push(f);

    // Plinth band (front, slightly proud)
    if (b.plinthHeight > 0) {
      const plinthColor = FS.Materials.getWallFinish(b.plinthFinishId).color;
      for (const f of boxFaces(0, 0, depth, plotW, b.plinthHeight, 2, {
        front: plinthColor, top: shade(plinthColor, 1.1), side: shade(plinthColor, 0.7)
      })) faces.push(f);
    }

    // Elements on the front face (z = depth), extruded by Depth
    for (const el of FS.State.state.elements) {
      const d = defaultDepth(el);
      const col = elementColor(el);
      for (const f of boxFaces(el.x, el.y, depth, el.w, el.h, d, {
        front: col, top: shade(col, 1.15), side: shade(col, 0.68)
      })) faces.push(f);
    }

    // Painter's algorithm: far faces first
    const projected = faces.map((f) => {
      const pts = f.pts.map((p) => P(p.x, p.y, p.z));
      const avgDepth = pts.reduce((s, p) => s + p.depth, 0) / pts.length;
      return { pts, fill: f.fill, avgDepth };
    });
    projected.sort((a, b2) => a.avgDepth - b2.avgDepth);
    for (const f of projected) drawFace(f.pts, f.fill, "rgba(0,0,0,0.35)");

    // Floor lines on the front face
    ctx.strokeStyle = "rgba(0,0,0,0.3)";
    for (const band of FS.State.getFloorBands()) {
      const a = P(0, band.bottomY, depth + 0.5), c = P(plotW, band.bottomY, depth + 0.5);
      ctx.beginPath(); ctx.moveTo(a.sx, a.sy); ctx.lineTo(c.sx, c.sy); ctx.stroke();
    }

    // HUD
    ctx.fillStyle = "#A8A29E";
    ctx.font = "11px ui-monospace, monospace";
    ctx.fillText(`3D Massing — drag to orbit • wheel to zoom • Az ${Math.round(camera.azimuth)}° El ${Math.round(camera.elevation)}°`, 10, 18);
    ctx.fillText(`${b.title} — ${FS.Units.formatFeetInches(plotW)} wide, G+${b.floors - 1}, ${FS.Units.formatFeetInches(totalH)} tall`, 10, 34);
  }

  function bindEvents() {
    canvasEl.addEventListener("pointerdown", (e) => {
      dragging = true; lastX = e.clientX; lastY = e.clientY;
      canvasEl.setPointerCapture(e.pointerId);
    });
    canvasEl.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      const dx = e.clientX - lastX, dy = e.clientY - lastY;
      lastX = e.clientX; lastY = e.clientY;
      camera.azimuth += dx * 0.4;
      camera.elevation = Math.max(-10, Math.min(70, camera.elevation + dy * 0.3));
      render();
    });
    canvasEl.addEventListener("pointerup", () => { dragging = false; });
    canvasEl.addEventListener("wheel", (e) => {
      e.preventDefault();
      camera.zoom = Math.max(0.4, Math.min(3, camera.zoom * (e.deltaY < 0 ? 1.1 : 0.9)));
      render();
    }, { passive: false });
    window.addEventListener("resize", () => { if (isOpen()) render(); });
  }

  function isOpen() {
    return overlayEl && !overlayEl.classList.contains("hidden");
  }

  function open() {
    overlayEl = document.getElementById("view3dOverlay");
    canvasEl = document.getElementById("view3dCanvas");
    if (!overlayEl || !canvasEl) return;
    ctx = canvasEl.getContext("2d");
    if (!canvasEl.dataset.bound) { bindEvents(); canvasEl.dataset.bound = "1"; }
    overlayEl.classList.remove("hidden");
    render();
  }

  function close() {
    if (overlayEl) overlayEl.classList.add("hidden");
  }

  function resetCamera() {
    camera.azimuth = -32;
    camera.elevation = 18;
    camera.zoom = 1.0;
    render();
  }

  FS.View3D = { open, close, render, isOpen, resetCamera, getCamera: () => Object.assign({}, camera) };
})(window);
