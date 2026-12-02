/**
 * generators.js — Parametric SVG Element Generators
 *
 * Instead of hand-drawing 500+ static files, Facade Studio uses 8 parametric
 * architectural generators. Each generator draws crisp vector SVG in local
 * coordinates (0..w, 0..h) in INCHES using adjustable parameters:
 *   - subType: architectural variant (e.g. "casement", "sliding", "jaaliGeo")
 *   - panes: number of panes, tracks, bays, slats, or courses
 *   - glassTint: "clear" | "blue" | "bronze" | "green" | "dark" | "frosted"
 *   - swatchId: material/texture swatch from materials.js
 *   - accentColor: frame / trim / hardware hex color
 *   - hasChajja / hasStoneFrame / hasGrille: optional architectural attachments
 */
(function (global) {
  const FS = (global.FacadeStudio = global.FacadeStudio || {});

  // Helper: draws a PLAIN FLAT glass pane (owner's rule: no reflections/gradients on glass)
  function drawGlassPane(x, y, w, h, tintKey) {
    if (w <= 0 || h <= 0) return "";
    const gFill = FS.Materials.getGlassFill(tintKey || "clear");
    const bead = Math.min(1.4, Math.min(w, h) * 0.05);
    return `
      <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${gFill}" stroke="#1D242C" stroke-width="0.8"/>
      <rect x="${x + bead}" y="${y + bead}" width="${Math.max(0.5, w - bead * 2)}" height="${Math.max(0.5, h - bead * 2)}" fill="none" stroke="rgba(20,26,34,0.35)" stroke-width="0.5"/>
    `;
  }

  // Helper: small casement handle (lever) drawn at (hx, hy), pointing right
  function drawHandle(hx, hy, len, color) {
    return `<rect x="${hx}" y="${hy - 0.7}" width="${Math.max(2.2, len)}" height="1.4" rx="0.7" fill="${color}" stroke="#111" stroke-width="0.3"/>`;
  }

  // Helper: hinge ticks on a vertical edge
  function drawHinges(x, y, h, color) {
    const ys = [y + h * 0.18, y + h * 0.5, y + h * 0.82];
    return ys.map((yy) => `<rect x="${x - 0.8}" y="${yy - 1.6}" width="1.6" height="3.2" fill="${color}" stroke="#111" stroke-width="0.3"/>`).join("");
  }

  // Helper: balcony slab with front edge highlight + soft shadow line beneath
  function drawSlab(w, yTop, slabH, fill) {
    return `
      <rect x="-1" y="${yTop}" width="${w + 2}" height="${slabH}" fill="${fill}" stroke="#111" stroke-width="1"/>
      <line x1="-1" y1="${yTop + 1}" x2="${w + 1}" y2="${yTop + 1}" stroke="rgba(255,255,255,0.4)" stroke-width="0.8"/>
      <rect x="0" y="${yTop + slabH}" width="${w}" height="2.2" fill="rgba(0,0,0,0.22)"/>
    `;
  }

  // Helper: optional security grille overlay inside a window opening
  function drawGrilleOverlay(x, y, w, h, color) {
    let s = "";
    const stepX = Math.max(6, w / Math.max(3, Math.round(w / 8)));
    const stepY = Math.max(8, h / Math.max(3, Math.round(h / 12)));
    for (let gx = x + stepX; gx < x + w - 1; gx += stepX) {
      s += `<line x1="${gx}" y1="${y}" x2="${gx}" y2="${y + h}" stroke="${color}" stroke-width="0.8" opacity="0.8"/>`;
    }
    for (let gy = y + stepY; gy < y + h - 1; gy += stepY) {
      s += `<line x1="${x}" y1="${gy}" x2="${x + w}" y2="${gy}" stroke="${color}" stroke-width="0.8" opacity="0.8"/>`;
    }
    return s;
  }

  /* ========================================================================
     1. WINDOW GENERATOR (casement, sliding, fixed, bay, corner, french,
        arched, round, oval, slit, ventilator, louver + chajja/stone/grille)
     ======================================================================== */
  function genWindow(w, h, p, fill, acc) {
    const sub = p.subType || "casement";
    const panes = Math.max(1, Math.min(8, p.panes || 2));
    const tint = p.glassTint || "clear";
    const f = Math.min(3.0, w * 0.08, h * 0.08);
    let out = "";

    // Optional Chajja / Sunshade above window
    let topOff = 0;
    if (p.hasChajja) {
      const chH = Math.min(7, h * 0.14);
      topOff = chH + 1;
      out += `
        <polygon points="${-5},0 ${w + 5},0 ${w + 3},${chH} ${-3},${chH}" fill="#D6D1C7" stroke="#111" stroke-width="0.9"/>
        <rect x="${-2}" y="${chH}" width="${w + 4}" height="2.8" fill="rgba(0,0,0,0.3)"/>
      `;
    }

    const wh = Math.max(6, h - topOff);

    // Optional Stone Frame Border
    let bx = 0, by = topOff, bw = w, bh = wh;
    if (p.hasStoneFrame && sub !== "round" && sub !== "oval" && sub !== "arched") {
      const b = Math.min(4.5, w * 0.1, wh * 0.1);
      out += `
        <rect x="0" y="${topOff}" width="${w}" height="${wh}" fill="url(#pat-sw-limestone)" stroke="#111" stroke-width="0.9"/>
        <line x1="0" y1="${topOff}" x2="${b}" y2="${topOff + b}" stroke="#333" stroke-width="0.7"/>
        <line x1="${w}" y1="${topOff}" x2="${w - b}" y2="${topOff + b}" stroke="#333" stroke-width="0.7"/>
        <line x1="0" y1="${topOff + wh}" x2="${b}" y2="${topOff + wh - b}" stroke="#333" stroke-width="0.7"/>
        <line x1="${w}" y1="${topOff + wh}" x2="${w - b}" y2="${topOff + wh - b}" stroke="#333" stroke-width="0.7"/>
      `;
      bx = b; by = topOff + b; bw = w - 2 * b; bh = wh - 2 * b;
    }

    if (sub === "round" || sub === "oval") {
      const cx = w / 2, cy = topOff + wh / 2;
      const rx = sub === "round" ? Math.min(w, wh) / 2 : w / 2;
      const ry = sub === "round" ? Math.min(w, wh) / 2 : wh / 2;
      out += `
        <ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="#111" stroke-width="1"/>
        <ellipse cx="${cx}" cy="${cy}" rx="${Math.max(2, rx - f)}" ry="${Math.max(2, ry - f)}" fill="${FS.Materials.getGlassFill(tint)}" stroke="#1D242C" stroke-width="0.8"/>
        ${panes >= 2 ? `<line x1="${cx}" y1="${cy - ry + f}" x2="${cx}" y2="${cy + ry - f}" stroke="${acc}" stroke-width="1.3"/>` : ""}
        ${panes >= 3 ? `<line x1="${cx - rx + f}" y1="${cy}" x2="${cx + rx - f}" y2="${cy}" stroke="${acc}" stroke-width="1.3"/>` : ""}
      `;
      return out;
    }

    if (sub === "arched") {
      const r = bw / 2;
      const springY = by + Math.min(r, bh * 0.45);
      const ir = Math.max(2, r - f);
      out += `
        <path d="M${bx},${by + bh} L${bx},${springY} A${r},${springY - by} 0 0,1 ${bx + bw},${springY} L${bx + bw},${by + bh} Z" fill="${fill}" stroke="#111" stroke-width="1"/>
        <path d="M${bx + f},${by + bh - f} L${bx + f},${springY} A${ir},${Math.max(2, springY - by - f)} 0 0,1 ${bx + bw - f},${springY} L${bx + bw - f},${by + bh - f} Z" fill="${FS.Materials.getGlassFill(tint)}" stroke="#1D242C" stroke-width="0.8"/>
        <line x1="${bx + f}" y1="${springY}" x2="${bx + bw - f}" y2="${springY}" stroke="${acc}" stroke-width="1.4"/>
      `;
      for (let i = 1; i < panes; i++) {
        const mx = bx + (bw * i) / panes;
        out += `<line x1="${mx}" y1="${by + f}" x2="${mx}" y2="${by + bh - f}" stroke="${acc}" stroke-width="1.2"/>`;
      }
      if (p.hasGrille) out += drawGrilleOverlay(bx + f, springY, bw - 2 * f, by + bh - f - springY, "#1B1E23");
      return out;
    }

    if (sub === "bay") {
      const sideW = bw * 0.24;
      const midW = bw - sideW * 2;
      out += `
        <polygon points="${bx},${by + 4} ${bx + sideW},${by} ${bx + bw - sideW},${by} ${bx + bw},${by + 4} ${bx + bw},${by + 7} ${bx},${by + 7}" fill="${acc}" stroke="#111" stroke-width="0.8"/>
        <rect x="${bx}" y="${by + 6}" width="${bw}" height="${bh - 11}" fill="${fill}" stroke="#111" stroke-width="1"/>
        ${drawGlassPane(bx + 3, by + 9, sideW - 5, bh - 18, tint)}
        ${drawGlassPane(bx + sideW + 2, by + 9, midW - 4, bh - 18, tint)}
        ${drawGlassPane(bx + bw - sideW + 2, by + 9, sideW - 5, bh - 18, tint)}
        <line x1="${bx + sideW}" y1="${by + 6}" x2="${bx + sideW}" y2="${by + bh - 5}" stroke="#111" stroke-width="1.6"/>
        <line x1="${bx + bw - sideW}" y1="${by + 6}" x2="${bx + bw - sideW}" y2="${by + bh - 5}" stroke="#111" stroke-width="1.6"/>
        <polygon points="${bx},${by + bh - 5} ${bx + bw},${by + bh - 5} ${bx + bw - 3},${by + bh} ${bx + 3},${by + bh}" fill="${acc}" stroke="#111" stroke-width="0.8"/>
      `;
      if (p.hasGrille) out += drawGrilleOverlay(bx + 3, by + 9, bw - 6, bh - 18, "#1B1E23");
      return out;
    }

    // Standard rectangular frame base (with inner frame shadow for depth)
    out += `<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" fill="${fill}" stroke="#111" stroke-width="1"/>`;
    out += `<rect x="${bx + f * 0.55}" y="${by + f * 0.55}" width="${Math.max(1, bw - f * 1.1)}" height="${Math.max(1, bh - f * 1.1)}" fill="none" stroke="rgba(0,0,0,0.28)" stroke-width="0.7"/>`;
    const innerW = Math.max(2, bw - 2 * f);
    const innerH = Math.max(2, bh - 2 * f);

    if (sub === "corner") {
      const split = innerW * 0.68;
      out += drawGlassPane(bx + f, by + f, split - 1, innerH, tint);
      out += drawGlassPane(bx + f + split + 1, by + f, innerW - split - 1, innerH, tint);
      out += `<rect x="${bx + f + split - 1.2}" y="${by}" width="2.4" height="${bh}" fill="#111"/>`;
      out += `<rect x="${bx + f + split + 1}" y="${by + f}" width="${innerW - split - 1}" height="${innerH}" fill="rgba(0,0,0,0.22)"/>`;
    } else if (sub === "ventilator" || sub === "louver") {
      out += drawGlassPane(bx + f, by + f, innerW, innerH, tint);
      const count = Math.max(3, Math.floor(innerH / (sub === "ventilator" ? 3.5 : 4)));
      for (let i = 1; i < count; i++) {
        const yy = by + f + (innerH * i) / count;
        out += `<line x1="${bx + f}" y1="${yy}" x2="${bx + bw - f}" y2="${sub === "louver" ? yy - 1.2 : yy}" stroke="#1E293B" stroke-width="1.1"/>`;
      }
    } else if (sub === "slit") {
      out += drawGlassPane(bx + f * 0.7, by + f * 0.7, bw - f * 1.4, bh - f * 1.4, tint);
      for (let i = 1; i < Math.max(2, panes); i++) {
        const yy = by + (bh * i) / Math.max(2, panes);
        out += `<line x1="${bx + 1}" y1="${yy}" x2="${bx + bw - 1}" y2="${yy}" stroke="${acc}" stroke-width="1.2"/>`;
      }
    } else if (sub === "fixed") {
      const pw = innerW / panes;
      for (let i = 0; i < panes; i++) {
        out += drawGlassPane(bx + f + i * pw, by + f, pw - (i < panes - 1 ? 1.2 : 0), innerH, tint);
      }
    } else if (sub === "sliding") {
      const pw = innerW / panes;
      // Top & bottom sliding tracks
      out += `<rect x="${bx + f * 0.5}" y="${by + f * 0.35}" width="${innerW + f}" height="1.6" fill="${acc}"/>`;
      out += `<rect x="${bx + f * 0.5}" y="${by + bh - f * 0.35 - 1.6}" width="${innerW + f}" height="1.6" fill="${acc}"/>`;
      for (let i = 0; i < panes; i++) {
        const px = bx + f + i * pw;
        out += drawGlassPane(px, by + f + (i % 2 ? 1 : 0), pw, innerH - (i % 2 ? 2 : 0), tint);
        // Sliding direction arrow
        const ax = px + pw * 0.3, bx2 = px + pw * 0.7, ay = by + bh * 0.5;
        out += `<line x1="${ax}" y1="${ay}" x2="${bx2}" y2="${ay}" stroke="rgba(20,26,34,0.55)" stroke-width="1.1"/>`;
        // Pull handle on the meeting stile
        out += drawHandle(px + pw - 3.4, by + bh * 0.52, 2.6, acc);
      }
    } else if (sub === "french") {
      const pw = innerW / panes;
      for (let i = 0; i < panes; i++) {
        out += drawGlassPane(bx + f + i * pw, by + f, pw - (i < panes - 1 ? 1.4 : 0), innerH, tint);
      }
      for (let r = 1; r <= 3; r++) {
        const yy = by + f + (innerH * r) / 4;
        out += `<line x1="${bx + f}" y1="${yy}" x2="${bx + bw - f}" y2="${yy}" stroke="${acc}" stroke-width="1"/>`;
      }
    } else {
      // Casement (1, 2, 3, or 4 panes with dashed swing lines, handles & hinges)
      const pw = innerW / panes;
      for (let i = 0; i < panes; i++) {
        const px = bx + f + i * pw;
        const wPane = pw - (i < panes - 1 ? 1.5 : 0);
        out += drawGlassPane(px, by + f, wPane, innerH, tint);
        // Mullion cap line on the meeting stile
        if (i < panes - 1) {
          out += `<rect x="${px + wPane}" y="${by + f * 0.6}" width="1.5" height="${innerH + f * 0.8}" fill="${acc}"/>`;
        }
        if (i % 2 === 0) {
          out += `<polyline points="${px},${by + f} ${px + wPane},${by + bh / 2} ${px},${by + bh - f}" fill="none" stroke="#1E293B" stroke-width="0.75" stroke-dasharray="3,2"/>`;
          out += drawHinges(px + 0.8, by + f, innerH, acc);
          out += drawHandle(px + wPane - 4.2, by + bh * 0.52, 3.2, acc);
        } else {
          out += `<polyline points="${px + wPane},${by + f} ${px},${by + bh / 2} ${px + wPane},${by + bh - f}" fill="none" stroke="#1E293B" stroke-width="0.75" stroke-dasharray="3,2"/>`;
          out += drawHinges(px + wPane - 0.8, by + f, innerH, acc);
          out += drawHandle(px + 1.2, by + bh * 0.52, 3.2, acc);
        }
      }
    }

    if (p.hasGrille) {
      out += drawGrilleOverlay(bx + f, by + f, innerW, innerH, "#1B1E23");
    }

    // Bottom sill lip
    out += `<rect x="${bx - 1.5}" y="${by + bh - 2.2}" width="${bw + 3}" height="2.6" fill="${acc}" stroke="#111" stroke-width="0.7"/>`;
    return out;
  }

  /* ========================================================================
     2. DOOR & GATE GENERATOR
     ======================================================================== */
  function genDoor(w, h, p, fill, acc) {
    const sub = p.subType || "main";
    const panes = Math.max(1, Math.min(6, p.panes || 1));
    const tint = p.glassTint || "clear";
    const f = Math.min(3.2, w * 0.08, h * 0.06);

    if (sub === "garageRolling" || sub === "garageShutter" || sub === "garageSectional") {
      const rows = sub === "garageSectional" ? 5 : Math.max(8, Math.floor(h / 7));
      const rh = (h - 2 * f) / rows;
      let s = `<rect x="0" y="0" width="${w}" height="${h}" fill="${acc}" stroke="#111" stroke-width="1"/>
               <rect x="${f}" y="${f}" width="${w - 2 * f}" height="${h - f}" fill="${fill}" stroke="#111" stroke-width="0.8"/>`;
      for (let i = 1; i < rows; i++) {
        s += `<line x1="${f}" y1="${f + i * rh}" x2="${w - f}" y2="${f + i * rh}" stroke="#222" stroke-width="${sub === "garageSectional" ? 1.2 : 0.7}"/>`;
      }
      if (sub === "garageSectional") {
        const cols = Math.max(3, panes);
        const cw = (w - 2 * f) / cols;
        for (let c = 0; c < cols; c++) {
          s += drawGlassPane(f + c * cw + 3, f + 3, cw - 6, rh - 6, tint);
        }
      }
      return s;
    }

    if (sub === "gateSwing" || sub === "gateSliding" || sub === "gateFolding" || sub === "wicketGate") {
      let s = `<rect x="0" y="0" width="${w}" height="${h - 2}" fill="rgba(18,18,18,0.28)" stroke="${acc}" stroke-width="2"/>`;
      if (sub === "gateSliding") {
        const slats = Math.max(6, Math.floor(h / 6));
        for (let i = 1; i < slats; i++) {
          const yy = (h * i) / slats;
          s += `<line x1="2" y1="${yy}" x2="${w - 2}" y2="${yy}" stroke="${fill}" stroke-width="2.2"/>`;
        }
        s += `<line x1="0" y1="${h - 1}" x2="${w}" y2="${h - 1}" stroke="#888" stroke-width="2"/>`;
        s += `<circle cx="${w * 0.15}" cy="${h - 2.5}" r="2" fill="#111"/><circle cx="${w * 0.85}" cy="${h - 2.5}" r="2" fill="#111"/>`;
      } else {
        const leaves = sub === "gateFolding" ? Math.max(3, panes) : sub === "wicketGate" ? 1 : Math.max(1, panes);
        const lw = w / leaves;
        for (let l = 0; l < leaves; l++) {
          const lx = l * lw;
          s += `<rect x="${lx + 1}" y="2" width="${lw - 2}" height="${h - 5}" fill="none" stroke="${acc}" stroke-width="1.4"/>`;
          s += `<rect x="${lx + 2}" y="${h * 0.65}" width="${lw - 4}" height="${h * 0.28}" fill="${fill}" opacity="0.88"/>`;
          const step = Math.max(4, lw / 6);
          for (let bx = lx + step; bx < lx + lw - 1; bx += step) {
            s += `<line x1="${bx}" y1="3" x2="${bx}" y2="${h - 4}" stroke="${fill}" stroke-width="1.3"/>`;
          }
        }
      }
      return s;
    }

    if (sub === "steps") {
      const stepsH = Math.min(20, h * 0.2);
      const dh = h - stepsH;
      const dw = w * 0.78;
      const dx = (w - dw) / 2;
      return `
        <g transform="translate(${dx}, 0)">${genDoor(dw, dh, Object.assign({}, p, { subType: "main" }), fill, acc)}</g>
        <rect x="${dx - 2}" y="${dh}" width="${dw + 4}" height="${stepsH / 3}" fill="#D6D1C7" stroke="#111" stroke-width="0.8"/>
        <rect x="${dx - 5}" y="${dh + stepsH / 3}" width="${dw + 10}" height="${stepsH / 3}" fill="#C7C1B6" stroke="#111" stroke-width="0.8"/>
        <rect x="0" y="${dh + (stepsH * 2) / 3}" width="${w}" height="${stepsH / 3}" fill="#B8B1A5" stroke="#111" stroke-width="0.8"/>
      `;
    }

    if (sub === "sideLights") {
      const sideW = w * (panes >= 2 ? 0.2 : 0.28);
      const hasBoth = panes >= 2;
      const doorX = hasBoth ? sideW + f : f;
      const doorW = w - (hasBoth ? sideW * 2 : sideW) - 2 * f;
      let s = `<rect x="0" y="0" width="${w}" height="${h}" fill="${acc}" stroke="#111" stroke-width="1"/>`;
      s += `<rect x="${doorX}" y="${f}" width="${doorW}" height="${h - f}" fill="${fill}" stroke="#111" stroke-width="0.9"/>`;
      s += `<rect x="${doorX + 4}" y="${f + 6}" width="${doorW - 8}" height="${h * 0.36}" fill="rgba(0,0,0,0.08)" stroke="${acc}" stroke-width="0.9"/>`;
      s += `<rect x="${doorX + 4}" y="${f + h * 0.48}" width="${doorW - 8}" height="${h * 0.36}" fill="rgba(0,0,0,0.08)" stroke="${acc}" stroke-width="0.9"/>`;
      s += `<circle cx="${doorX + doorW - 4}" cy="${h * 0.52}" r="1.7" fill="#E5C068"/>`;
      if (hasBoth) {
        s += drawGlassPane(f, f, sideW - 1, h - 2 * f, tint);
        s += drawGlassPane(w - f - sideW + 1, f, sideW - 1, h - 2 * f, tint);
      } else {
        s += drawGlassPane(doorX + doorW + 1.5, f, sideW - 1.5, h - 2 * f, tint);
      }
      return s;
    }

    if (sub === "french" || sub === "sliding") {
      const lw = (w - 2 * f) / Math.max(2, panes);
      const kickH = sub === "french" ? h * 0.16 : 0;
      let s = `<rect x="0" y="0" width="${w}" height="${h}" fill="${fill}" stroke="#111" stroke-width="1"/>`;
      for (let i = 0; i < Math.max(2, panes); i++) {
        const px = f + i * lw;
        s += drawGlassPane(px, f, lw - 1, h - kickH - 2 * f, tint);
        if (kickH > 0) s += `<rect x="${px}" y="${h - kickH - f}" width="${lw - 1}" height="${kickH}" fill="${fill}" stroke="${acc}" stroke-width="0.8"/>`;
      }
      if (sub === "french") {
        for (let r = 1; r <= 3; r++) {
          const yy = f + ((h - kickH - 2 * f) * r) / 4;
          s += `<line x1="${f}" y1="${yy}" x2="${w - f}" y2="${yy}" stroke="${acc}" stroke-width="1"/>`;
        }
      }
      return s;
    }

    // Main / Carved / Flush / Glass-Panel Doors (single or double based on panes)
    const leaves = panes >= 2 ? 2 : 1;
    const lw = (w - 2 * f) / leaves;
    let s = `<rect x="0" y="0" width="${w}" height="${h}" fill="${acc}" stroke="#111" stroke-width="1"/>`;
    for (let i = 0; i < leaves; i++) {
      const lx = f + i * lw;
      s += `<rect x="${lx}" y="${f}" width="${lw}" height="${h - f}" fill="${fill}" stroke="#111" stroke-width="0.9"/>`;
      if (sub === "glassPanel") {
        s += drawGlassPane(lx + 4, f + 5, lw - 8, h * 0.56, tint);
        s += `<rect x="${lx + 4}" y="${h * 0.68}" width="${lw - 8}" height="${h * 0.22}" fill="rgba(0,0,0,0.1)" stroke="${acc}" stroke-width="0.8"/>`;
      } else if (sub === "carved") {
        s += `<rect x="${lx + 3}" y="${f + 5}" width="${lw - 6}" height="${h - f - 10}" fill="none" stroke="${acc}" stroke-width="1.2"/>`;
        s += `<polygon points="${lx + lw / 2},${f + 12} ${lx + lw - 6},${h * 0.35} ${lx + lw / 2},${h * 0.56} ${lx + 6},${h * 0.35}" fill="rgba(0,0,0,0.12)" stroke="${acc}" stroke-width="1"/>`;
        s += `<rect x="${lx + 6}" y="${h * 0.62}" width="${lw - 12}" height="${h * 0.24}" fill="rgba(0,0,0,0.1)" stroke="${acc}" stroke-width="0.9"/>`;
      } else if (sub === "flush") {
        // Modern horizontal CNC grooves
        for (let g = 1; g <= 4; g++) {
          const yy = f + (h * g) / 5;
          s += `<line x1="${lx + 2}" y1="${yy}" x2="${lx + lw - 2}" y2="${yy}" stroke="${acc}" stroke-width="0.8" opacity="0.6"/>`;
        }
      } else {
        s += `<rect x="${lx + 3.5}" y="${f + 5}" width="${lw - 7}" height="${h * 0.36}" fill="rgba(0,0,0,0.08)" stroke="${acc}" stroke-width="0.9"/>`;
        s += `<rect x="${lx + 3.5}" y="${f + h * 0.48}" width="${lw - 7}" height="${h * 0.36}" fill="rgba(0,0,0,0.08)" stroke="${acc}" stroke-width="0.9"/>`;
      }
      const hx = leaves === 2 ? (i === 0 ? lx + lw - 3.5 : lx + 3.5) : lx + lw - 4.5;
      s += `<rect x="${hx - 0.8}" y="${h * 0.48}" width="1.6" height="8" rx="0.8" fill="#E5C068" stroke="#111" stroke-width="0.4"/>`;
      // Hinges on the outer edge + panel bevel
      s += drawHinges(leaves === 2 ? (i === 0 ? lx + 0.8 : lx + lw - 0.8) : lx + 0.8, f, h - f, acc);
      s += `<rect x="${lx + 1.6}" y="${f + 1.6}" width="${Math.max(1, lw - 3.2)}" height="${Math.max(1, h - f - 3.2)}" fill="none" stroke="rgba(0,0,0,0.22)" stroke-width="0.6"/>`;
    }
    // Threshold strip at the foot of the door
    s += `<rect x="-1" y="${h - 2}" width="${w + 2}" height="2" fill="#8E8A81" stroke="#111" stroke-width="0.6"/>`;
    return s;
  }

  /* ========================================================================
     3. BALCONY GENERATOR
     ======================================================================== */
  function genBalcony(w, h, p, fill, acc) {
    const sub = p.subType || "glass";
    const panes = Math.max(2, Math.min(8, p.panes || 3));
    const tint = p.glassTint || "clear";
    const slabH = Math.min(7, h * 0.16);

    if (sub === "loggia") {
      const railH = Math.min(40, h * 0.4);
      return `
        <rect x="0" y="0" width="${w}" height="${h}" fill="#23272E" stroke="#111" stroke-width="1.2"/>
        <rect x="5" y="5" width="${w - 10}" height="${h - 5}" fill="${fill}" opacity="0.65"/>
        ${drawGlassPane(w * 0.18, 12, w * 0.64, h - 18, tint)}
        <rect x="0" y="${h - railH}" width="${w}" height="${railH - slabH}" fill="${FS.Materials.getGlassFill(tint)}" opacity="0.72" stroke="#111" stroke-width="0.9"/>
        <rect x="0" y="${h - railH}" width="${w}" height="2.5" fill="${acc}"/>
        ${drawSlab(w, h - slabH, slabH, "#D5D0C6")}
      `;
    }

    if (sub === "pergolaTop") {
      const railH = Math.min(40, h * 0.38);
      let rafters = "";
      for (let x = 6; x < w; x += 10) rafters += `<rect x="${x}" y="0" width="3" height="10" fill="${acc}"/>`;
      return `
        <rect x="0" y="2" width="${w}" height="5" fill="${acc}" stroke="#111" stroke-width="0.8"/>
        ${rafters}
        <rect x="3" y="10" width="5" height="${h - 10}" fill="${acc}"/>
        <rect x="${w - 8}" y="10" width="5" height="${h - 10}" fill="${acc}"/>
        <rect x="0" y="${h - railH}" width="${w}" height="${railH - slabH}" fill="${FS.Materials.getGlassFill(tint)}" opacity="0.78" stroke="#111" stroke-width="0.8"/>
        <rect x="0" y="${h - railH}" width="${w}" height="2.4" fill="${acc}"/>
        ${drawSlab(w, h - slabH, slabH, fill)}
      `;
    }

    if (sub === "solidGlass") {
      const solidH = Math.min(12, h * 0.34);
      const glassH = Math.max(6, h - slabH - solidH - 2);
      let posts = "";
      for (let i = 1; i < panes; i++) {
        posts += `<line x1="${(w * i) / panes}" y1="2" x2="${(w * i) / panes}" y2="${2 + glassH}" stroke="${acc}" stroke-width="1.4"/>`;
      }
      return `
        <rect x="0" y="2" width="${w}" height="${glassH}" fill="${FS.Materials.getGlassFill(tint)}" opacity="0.85" stroke="#1E293B" stroke-width="0.8"/>
        ${posts}
        <rect x="0" y="0" width="${w}" height="2.4" fill="${acc}"/>
        <rect x="0" y="${2 + glassH}" width="${w}" height="${solidH}" fill="${fill}" stroke="#111" stroke-width="1"/>
        ${drawSlab(w, h - slabH, slabH, "#C8C3B8")}
      `;
    }

    if (sub === "planter") {
      const planterH = Math.min(14, h * 0.32);
      let shrubs = "";
      const cnt = Math.max(4, Math.floor(w / 18));
      for (let i = 0; i < cnt; i++) {
        shrubs += `<ellipse cx="${(w / cnt) * (i + 0.5)}" cy="${h - slabH - planterH}" rx="${(w / cnt) * 0.42}" ry="6.5" fill="#3D7043" stroke="#1F3B22" stroke-width="0.8"/>`;
      }
      return `
        <rect x="0" y="2" width="${w}" height="${h - slabH - planterH}" fill="${FS.Materials.getGlassFill(tint)}" opacity="0.78" stroke="#1E293B" stroke-width="0.8"/>
        <rect x="0" y="0" width="${w}" height="2.4" fill="${acc}"/>
        ${shrubs}
        <rect x="0" y="${h - slabH - planterH}" width="${w}" height="${planterH}" fill="${fill}" stroke="#111" stroke-width="1"/>
        ${drawSlab(w, h - slabH, slabH, "#C8C3B8")}
      `;
    }

    if (sub === "curved") {
      let bars = "";
      for (let x = 8; x < w; x += 8) bars += `<line x1="${x}" y1="3" x2="${x}" y2="${h - slabH}" stroke="${acc}" stroke-width="1"/>`;
      return `
        <path d="M0,4 Q${w / 2},-3 ${w},4 L${w},${h - slabH} Q${w / 2},${h} 0,${h - slabH} Z" fill="${FS.Materials.getGlassFill(tint)}" opacity="0.6" stroke="${acc}" stroke-width="1.2"/>
        ${bars}
        <path d="M0,${h - slabH} Q${w / 2},${h + 3} ${w},${h - slabH} L${w},${h - 2} Q${w / 2},${h + 8} 0,${h - 2} Z" fill="${fill}" stroke="#111" stroke-width="1"/>
      `;
    }

    if (sub === "juliet") {
      let bars = "";
      for (let x = 5; x < w; x += 5) bars += `<line x1="${x}" y1="3" x2="${x}" y2="${h - 4}" stroke="${acc}" stroke-width="1.1"/>`;
      return `
        <rect x="0" y="0" width="${w}" height="3" fill="${acc}" stroke="#111" stroke-width="0.8"/>
        ${bars}
        <rect x="0" y="${h - 4}" width="${w}" height="4" fill="${acc}" stroke="#111" stroke-width="0.8"/>
      `;
    }

    if (sub === "ssRailing" || sub === "msRailing" || sub === "open") {
      let inner = "";
      if (sub === "ssRailing") {
        for (let r = 1; r <= 4; r++) {
          const yy = 3 + ((h - slabH - 5) * r) / 5;
          inner += `<line x1="0" y1="${yy}" x2="${w}" y2="${yy}" stroke="#CFD6DC" stroke-width="1.4"/>`;
        }
        for (let i = 0; i <= panes; i++) {
          inner += `<rect x="${(w * i) / panes - 1}" y="0" width="2" height="${h - slabH}" fill="${acc}"/>`;
        }
      } else {
        for (let x = 6; x < w; x += 6) {
          inner += `<line x1="${x}" y1="3" x2="${x}" y2="${h - slabH}" stroke="${acc}" stroke-width="1.1"/>`;
        }
      }
      return `
        <rect x="0" y="0" width="${w}" height="3" fill="${acc}" stroke="#111" stroke-width="0.8"/>
        ${inner}
        ${drawSlab(w, h - slabH, slabH, fill)}
      `;
    }

    // Default Glass Balcony
    let posts = "";
    for (let i = 0; i <= panes; i++) {
      posts += `<rect x="${(w * i) / panes - 1}" y="1" width="2" height="${h - slabH - 1}" fill="${acc}"/>`;
    }
    return `
      <rect x="0" y="2" width="${w}" height="${h - slabH - 2}" fill="${FS.Materials.getGlassFill(tint)}" opacity="0.82" stroke="#1E293B" stroke-width="0.8"/>
      ${posts}
      <rect x="0" y="0" width="${w}" height="2.6" fill="${acc}" stroke="#111" stroke-width="0.7"/>
      ${drawSlab(w, h - slabH, slabH, fill)}
    `;
  }

  /* ========================================================================
     4. RAILINGS, GRILLES & SCREENS GENERATOR
     ======================================================================== */
  function genRailing(w, h, p, fill, acc) {
    const sub = p.subType || "glass";
    const panes = Math.max(2, Math.min(8, p.panes || 4));
    const tint = p.glassTint || "clear";

    if (sub === "glass") {
      let posts = "";
      for (let i = 0; i <= panes; i++) posts += `<rect x="${(w * i) / panes - 1}" y="2" width="2" height="${h - 2}" fill="${acc}"/>`;
      return `
        <rect x="0" y="3" width="${w}" height="${h - 5}" fill="${FS.Materials.getGlassFill(tint)}" opacity="0.82" stroke="#1E293B" stroke-width="0.8"/>
        ${posts}
        <rect x="0" y="0" width="${w}" height="3" fill="${acc}" stroke="#111" stroke-width="0.6"/>
      `;
    }
    if (sub === "ssPipeH") {
      let s = `<rect x="0" y="0" width="${w}" height="3" fill="${fill}" stroke="#222" stroke-width="0.6"/>`;
      for (let r = 1; r <= panes; r++) {
        const yy = 3 + ((h - 6) * r) / (panes + 1);
        s += `<line x1="0" y1="${yy}" x2="${w}" y2="${yy}" stroke="${fill}" stroke-width="1.5"/>`;
      }
      for (let i = 0; i <= 3; i++) s += `<rect x="${(w * i) / 3 - 1.2}" y="0" width="2.4" height="${h}" fill="${acc}"/>`;
      return s;
    }
    if (sub === "ssPipeV" || sub === "msBars") {
      let s = `<rect x="0" y="0" width="${w}" height="3" fill="${acc}"/><rect x="0" y="${h - 3}" width="${w}" height="3" fill="${acc}"/>`;
      const step = Math.max(4, Math.min(8, w / (panes * 3)));
      for (let x = step; x < w; x += step) {
        s += `<line x1="${x}" y1="3" x2="${x}" y2="${h - 3}" stroke="${fill}" stroke-width="${sub === "ssPipeV" ? 1.4 : 1.1}"/>`;
      }
      return s;
    }
    if (sub === "jaaliGeo" || sub === "jaaliFloral") {
      const pat = sub === "jaaliFloral" ? "url(#pat-jaali-floral)" : "url(#pat-jaali-geo)";
      return `
        <rect x="0" y="0" width="${w}" height="${h}" fill="${fill}" stroke="${acc}" stroke-width="2"/>
        <rect x="2" y="2" width="${w - 4}" height="${h - 4}" fill="${pat}"/>
      `;
    }
    if (sub === "louverScreen" || sub === "sunFins") {
      let s = sub === "louverScreen"
        ? `<rect x="0" y="0" width="${w}" height="${h}" fill="rgba(0,0,0,0.25)" stroke="${acc}" stroke-width="1.4"/>`
        : `<line x1="0" y1="2" x2="${w}" y2="2" stroke="${acc}" stroke-width="2"/><line x1="0" y1="${h - 2}" x2="${w}" y2="${h - 2}" stroke="${acc}" stroke-width="2"/>`;
      const count = Math.max(4, panes * 2);
      const step = w / count;
      for (let i = 0; i < count; i++) {
        s += `<rect x="${i * step + step * 0.25}" y="2" width="${Math.max(1.8, step * 0.4)}" height="${h - 4}" fill="${fill}" stroke="${acc}" stroke-width="0.5"/>`;
      }
      return s;
    }
    // Pergola beams
    let rafters = "";
    const count = Math.max(5, panes * 2);
    for (let i = 0; i <= count; i++) {
      rafters += `<rect x="${(w * i) / count - 1.5}" y="0" width="3" height="${h}" fill="${fill}" stroke="#111" stroke-width="0.6"/>`;
    }
    return `<rect x="0" y="${h * 0.35}" width="${w}" height="${h * 0.45}" fill="${acc}" stroke="#111" stroke-width="0.8"/>${rafters}`;
  }

  /* ========================================================================
     5. CLADDING & FINISHES GENERATOR
     ======================================================================== */
  function genCladding(w, h, p, fill, acc) {
    const sub = p.subType || "panel";
    const panes = Math.max(1, Math.min(8, p.panes || 2));

    if (sub === "grooveBand") {
      let lines = "";
      const cnt = Math.max(2, panes + 1);
      for (let i = 1; i < cnt; i++) {
        lines += `<line x1="0" y1="${(h * i) / cnt}" x2="${w}" y2="${(h * i) / cnt}" stroke="${acc}" stroke-width="1"/>`;
      }
      return `<rect x="0" y="0" width="${w}" height="${h}" fill="${fill}" stroke="${acc}" stroke-width="0.9"/>${lines}`;
    }
    if (sub === "quoins") {
      let blocks = "";
      const rows = Math.max(4, Math.floor(h / 10));
      const rh = h / rows;
      for (let i = 0; i < rows; i++) {
        const bw = i % 2 === 0 ? w : w * 0.7;
        blocks += `<rect x="0" y="${i * rh}" width="${bw}" height="${rh - 1}" fill="${fill}" stroke="${acc}" stroke-width="0.8"/>`;
      }
      return blocks;
    }
    if (sub === "compoundWall") {
      const pierW = Math.min(10, w * 0.08);
      let piers = "";
      const pierCount = Math.max(1, Math.floor(w / 96));
      for (let i = 0; i <= pierCount; i++) {
        const px = Math.min(w - pierW, (w * i) / pierCount);
        piers += `<rect x="${px}" y="-2" width="${pierW}" height="${h + 2}" fill="${fill}" stroke="#111" stroke-width="0.9"/><rect x="${px - 1}" y="-4" width="${pierW + 2}" height="3" fill="${acc}" stroke="#111" stroke-width="0.7"/>`;
      }
      return `
        <rect x="-1" y="0" width="${w + 2}" height="4" fill="${acc}" stroke="#111" stroke-width="0.8"/>
        <rect x="0" y="4" width="${w}" height="${h - 4}" fill="${fill}" stroke="#111" stroke-width="1"/>
        <rect x="0" y="${h - 6}" width="${w}" height="6" fill="rgba(0,0,0,0.18)"/>
        ${piers}
      `;
    }
    // Cladding panel (stone / wood / ACP / brick / tile / paint band) with optional panel joints
    let joints = "";
    if (panes > 1 && w >= 24) {
      for (let i = 1; i < panes; i++) {
        joints += `<line x1="${(w * i) / panes}" y1="0" x2="${(w * i) / panes}" y2="${h}" stroke="${acc}" stroke-width="0.7" opacity="0.55"/>`;
      }
    }
    return `<rect x="0" y="0" width="${w}" height="${h}" fill="${fill}" stroke="${acc}" stroke-width="1"/>${joints}`;
  }

  /* ========================================================================
     6. ROOF & TOP GENERATOR
     ======================================================================== */
  function genRoof(w, h, p, fill, acc) {
    const sub = p.subType || "parapetFlat";
    const tint = p.glassTint || "clear";

    if (sub === "parapetStepped") {
      return `
        <polygon points="0,${h} 0,${h * 0.35} ${w * 0.25},${h * 0.35} ${w * 0.25},0 ${w * 0.75},0 ${w * 0.75},${h * 0.35} ${w},${h * 0.35} ${w},${h}" fill="${fill}" stroke="#111" stroke-width="1"/>
      `;
    }
    if (sub === "parapetRailing") {
      const solidH = h * 0.45;
      let bars = "";
      for (let x = 8; x < w; x += 8) bars += `<line x1="${x}" y1="3" x2="${x}" y2="${h - solidH}" stroke="${acc}" stroke-width="1.2"/>`;
      return `
        <rect x="0" y="0" width="${w}" height="3" fill="${acc}"/>
        ${bars}
        <rect x="0" y="${h - solidH}" width="${w}" height="${solidH}" fill="${fill}" stroke="#111" stroke-width="1"/>
      `;
    }
    if (sub === "slopingTile" || sub === "slopingMetal") {
      return `
        <polygon points="${w * 0.1},0 ${w * 0.9},0 ${w},${h} 0,${h}" fill="${fill}" stroke="#111" stroke-width="1.2"/>
        <line x1="${w * 0.1}" y1="0" x2="${w * 0.9}" y2="0" stroke="${acc}" stroke-width="2.4"/>
        <rect x="-2" y="${h - 4}" width="${w + 4}" height="4" fill="${acc}" stroke="#111" stroke-width="0.8"/>
      `;
    }
    if (sub === "slopingGable") {
      return `
        <polygon points="${w / 2},0 ${w},${h} 0,${h}" fill="${fill}" stroke="#111" stroke-width="1.3"/>
        <polygon points="${w / 2},6 ${w - 8},${h - 4} 8,${h - 4}" fill="none" stroke="${acc}" stroke-width="1.5"/>
      `;
    }
    if (sub === "mumty") {
      return `
        <rect x="-3" y="0" width="${w + 6}" height="5" fill="${acc}" stroke="#111" stroke-width="1"/>
        <rect x="0" y="5" width="${w}" height="${h - 5}" fill="${fill}" stroke="#111" stroke-width="1"/>
        ${drawGlassPane(w * 0.16, 14, w * 0.28, h * 0.48, tint)}
        <rect x="${w * 0.56}" y="${h * 0.34}" width="${w * 0.3}" height="${h * 0.66}" fill="${acc}" opacity="0.35" stroke="#111" stroke-width="0.8"/>
      `;
    }
    if (sub === "tankRound" || sub === "tankSquare") {
      const legH = h * 0.26;
      const tankH = h - legH - 4;
      const rx = sub === "tankRound" ? 6 : 1;
      return `
        <rect x="${w * 0.32}" y="0" width="${w * 0.36}" height="4" rx="1" fill="${acc}" stroke="#111" stroke-width="0.8"/>
        <rect x="${w * 0.1}" y="4" width="${w * 0.8}" height="${tankH}" rx="${rx}" fill="${fill}" stroke="#111" stroke-width="1"/>
        <line x1="${w * 0.1}" y1="${4 + tankH * 0.35}" x2="${w * 0.9}" y2="${4 + tankH * 0.35}" stroke="${acc}" stroke-width="1.2"/>
        <line x1="${w * 0.1}" y1="${4 + tankH * 0.7}" x2="${w * 0.9}" y2="${4 + tankH * 0.7}" stroke="${acc}" stroke-width="1.2"/>
        <rect x="${w * 0.18}" y="${4 + tankH}" width="4" height="${legH}" fill="${acc}"/>
        <rect x="${w * 0.82 - 4}" y="${4 + tankH}" width="4" height="${legH}" fill="${acc}"/>
      `;
    }
    if (sub === "terracePergola") {
      let rafters = "";
      for (let x = 8; x < w; x += 10) rafters += `<rect x="${x}" y="0" width="3" height="12" fill="${fill}" stroke="#111" stroke-width="0.6"/>`;
      return `
        <rect x="0" y="3" width="${w}" height="6" fill="${acc}" stroke="#111" stroke-width="0.8"/>
        ${rafters}
        <rect x="6" y="12" width="6" height="${h - 12}" fill="${fill}" stroke="#111" stroke-width="0.9"/>
        <rect x="${w - 12}" y="12" width="6" height="${h - 12}" fill="${fill}" stroke="#111" stroke-width="0.9"/>
      `;
    }
    if (sub === "solarPanel") {
      return `
        <polygon points="${w * 0.08},0 ${w * 0.92},0 ${w},${h * 0.78} 0,${h * 0.78}" fill="url(#pat-solar)" stroke="#C8D4E2" stroke-width="1.3"/>
        <line x1="${w * 0.2}" y1="${h * 0.78}" x2="${w * 0.2}" y2="${h}" stroke="#777" stroke-width="2"/>
        <line x1="${w * 0.8}" y1="${h * 0.78}" x2="${w * 0.8}" y2="${h}" stroke="#777" stroke-width="2"/>
      `;
    }
    if (sub === "chimney") {
      return `
        <rect x="-2" y="0" width="${w + 4}" height="4" fill="${acc}" stroke="#111" stroke-width="0.8"/>
        <rect x="0" y="4" width="${w}" height="${h - 4}" fill="${fill}" stroke="#111" stroke-width="1"/>
        <rect x="${w * 0.2}" y="-5" width="${w * 0.6}" height="5" fill="${acc}" stroke="#111" stroke-width="0.7"/>
      `;
    }
    // Flat parapet
    return `
      <rect x="-2" y="0" width="${w + 4}" height="4" fill="${acc}" stroke="#111" stroke-width="0.9"/>
      <rect x="0" y="4" width="${w}" height="${h - 4}" fill="${fill}" stroke="#111" stroke-width="1"/>
    `;
  }

  /* ========================================================================
     7. STRUCTURAL & BANDS GENERATOR
     ======================================================================== */
  function genStructural(w, h, p, fill, acc) {
    const sub = p.subType || "columnSquare";

    if (sub === "columnRound" || sub === "columnSquare" || sub === "columnFluted") {
      const capH = Math.min(8, h * 0.1);
      let flutes = "";
      if (sub === "columnFluted" || sub === "columnRound") {
        const cnt = sub === "columnFluted" ? 4 : 2;
        for (let i = 1; i <= cnt; i++) {
          flutes += `<line x1="${(w * i) / (cnt + 1)}" y1="${capH + 1}" x2="${(w * i) / (cnt + 1)}" y2="${h - capH - 1}" stroke="rgba(0,0,0,0.22)" stroke-width="0.9"/>`;
        }
      }
      return `
        <rect x="-2.5" y="0" width="${w + 5}" height="${capH}" fill="${acc}" stroke="#111" stroke-width="0.9"/>
        <rect x="0" y="${capH}" width="${w}" height="${h - capH * 2}" fill="${fill}" stroke="#111" stroke-width="1"/>
        ${flutes}
        <rect x="-2.5" y="${h - capH}" width="${w + 5}" height="${capH}" fill="${acc}" stroke="#111" stroke-width="0.9"/>
      `;
    }

    if (sub === "archSemi" || sub === "archPointed" || sub === "archFlat") {
      const r = w / 2;
      if (sub === "archSemi") {
        return `
          <path d="M0,0 L${w},0 L${w},${h} L${w - 6},${h} A${Math.max(4, r - 6)},${Math.max(4, h - 6)} 0 0,0 6,${h} L0,${h} Z" fill="${fill}" stroke="#111" stroke-width="1"/>
        `;
      }
      if (sub === "archPointed") {
        return `
          <path d="M0,0 L${w},0 L${w},${h} L${w - 5},${h} Q${w * 0.7},${h * 0.25} ${w / 2},5 Q${w * 0.3},${h * 0.25} 5,${h} L0,${h} Z" fill="${fill}" stroke="#111" stroke-width="1"/>
        `;
      }
      return `
        <polygon points="0,0 ${w},0 ${w - 4},${h} 4,${h}" fill="${fill}" stroke="#111" stroke-width="1"/>
        <line x1="${w / 2}" y1="0" x2="${w / 2}" y2="${h}" stroke="${acc}" stroke-width="1.2"/>
      `;
    }

    if (sub === "cornice") {
      return `
        <rect x="-3" y="0" width="${w + 6}" height="${h * 0.35}" fill="${acc}" stroke="#111" stroke-width="0.8"/>
        <rect x="-1" y="${h * 0.35}" width="${w + 2}" height="${h * 0.3}" fill="${fill}" stroke="#111" stroke-width="0.8"/>
        <rect x="1" y="${h * 0.65}" width="${w - 2}" height="${h * 0.35}" fill="${fill}" stroke="#111" stroke-width="0.8"/>
      `;
    }

    if (sub === "chajjaSlab") {
      return `
        <polygon points="0,0 ${w},0 ${w - 2},${h * 0.72} 2,${h * 0.72}" fill="${fill}" stroke="#111" stroke-width="1"/>
        <rect x="2" y="${h * 0.72}" width="${w - 4}" height="${h * 0.28}" fill="rgba(0,0,0,0.3)"/>
      `;
    }

    // slabBand, lintelBand, plinthBand
    return `
      <rect x="0" y="0" width="${w}" height="${h}" fill="${fill}" stroke="#111" stroke-width="1"/>
      <line x1="0" y1="2" x2="${w}" y2="2" stroke="rgba(255,255,255,0.35)" stroke-width="1"/>
      <line x1="0" y1="${h - 1.5}" x2="${w}" y2="${h - 1.5}" stroke="${acc}" stroke-width="1.2"/>
    `;
  }

  /* ========================================================================
     8. EXTRAS & CONTEXT GENERATOR
     ======================================================================== */
  function genExtra(w, h, p, fill, acc) {
    const sub = p.subType || "acUnit";

    if (sub === "acUnit") {
      const r = Math.min(w, h) * 0.34;
      return `
        <rect x="0" y="0" width="${w}" height="${h}" rx="1.5" fill="${fill}" stroke="#111" stroke-width="1"/>
        <circle cx="${w * 0.38}" cy="${h * 0.5}" r="${r}" fill="#2B3038" stroke="#111" stroke-width="0.8"/>
        <circle cx="${w * 0.38}" cy="${h * 0.5}" r="${r * 0.55}" fill="none" stroke="#88929E" stroke-width="0.8"/>
        <line x1="${w * 0.38 - r}" y1="${h * 0.5}" x2="${w * 0.38 + r}" y2="${h * 0.5}" stroke="#88929E" stroke-width="0.8"/>
        <line x1="${w * 0.38}" y1="${h * 0.5 - r}" x2="${w * 0.38}" y2="${h * 0.5 + r}" stroke="#88929E" stroke-width="0.8"/>
        <rect x="${w * 0.74}" y="${h * 0.2}" width="${w * 0.18}" height="${h * 0.6}" fill="none" stroke="${acc}" stroke-width="0.8"/>
      `;
    }
    if (sub === "exhaustFan") {
      const r = Math.min(w, h) * 0.38;
      return `
        <rect x="0" y="0" width="${w}" height="${h}" fill="${fill}" stroke="#111" stroke-width="0.9"/>
        <circle cx="${w / 2}" cy="${h / 2}" r="${r}" fill="#2A2F36" stroke="#111" stroke-width="0.8"/>
        <line x1="${w / 2 - r * 0.7}" y1="${h / 2 - r * 0.7}" x2="${w / 2 + r * 0.7}" y2="${h / 2 + r * 0.7}" stroke="#CCC" stroke-width="1.2"/>
        <line x1="${w / 2 + r * 0.7}" y1="${h / 2 - r * 0.7}" x2="${w / 2 - r * 0.7}" y2="${h / 2 + r * 0.7}" stroke="#CCC" stroke-width="1.2"/>
      `;
    }
    if (sub === "wallLightUpDown" || sub === "wallLightLantern" || sub === "wallLightLinear") {
      if (sub === "wallLightLantern") {
        return `
          <rect x="${w * 0.2}" y="0" width="${w * 0.6}" height="${h * 0.2}" fill="${fill}"/>
          <rect x="${w * 0.15}" y="${h * 0.2}" width="${w * 0.7}" height="${h * 0.6}" fill="${acc}" opacity="0.85" stroke="#111" stroke-width="0.8"/>
          <polygon points="${w * 0.15},${h * 0.8} ${w * 0.85},${h * 0.8} ${w * 0.5},${h}" fill="${fill}"/>
        `;
      }
      if (sub === "wallLightLinear") {
        return `<rect x="${w * 0.3}" y="0" width="${w * 0.4}" height="${h}" rx="1.5" fill="${acc}" stroke="${fill}" stroke-width="1.2"/>`;
      }
      return `
        <polygon points="${w * 0.1},0 ${w * 0.9},0 ${w * 0.7},${h * 0.26} ${w * 0.3},${h * 0.26}" fill="${acc}" opacity="0.5"/>
        <rect x="${w * 0.22}" y="${h * 0.26}" width="${w * 0.56}" height="${h * 0.48}" rx="1" fill="${fill}" stroke="#111" stroke-width="0.8"/>
        <polygon points="${w * 0.3},${h * 0.74} ${w * 0.7},${h * 0.74} ${w * 0.9},${h} ${w * 0.1},${h}" fill="${acc}" opacity="0.5"/>
      `;
    }
    if (sub === "namePlate" || sub === "houseNumber") {
      return `
        <rect x="0" y="0" width="${w}" height="${h}" rx="1.2" fill="${fill}" stroke="${acc}" stroke-width="1.2"/>
        ${sub === "houseNumber"
          ? `<text x="${w / 2}" y="${h * 0.68}" text-anchor="middle" fill="${acc}" font-size="${Math.max(4, h * 0.5)}" font-family="sans-serif" font-weight="700">42</text>`
          : `<line x1="${w * 0.16}" y1="${h * 0.42}" x2="${w * 0.84}" y2="${h * 0.42}" stroke="${acc}" stroke-width="1.4"/><line x1="${w * 0.26}" y1="${h * 0.7}" x2="${w * 0.74}" y2="${h * 0.7}" stroke="${acc}" stroke-width="0.9"/>`}
      `;
    }
    if (sub === "entranceSteps") {
      const steps = Math.max(2, Math.min(6, p.panes || 4));
      const sh = h / steps;
      let s = "";
      for (let i = 0; i < steps; i++) {
        const ins = (steps - 1 - i) * 3;
        s += `<rect x="${ins}" y="${i * sh}" width="${w - ins * 2}" height="${sh}" fill="${fill}" stroke="#111" stroke-width="0.8"/>`;
      }
      return s;
    }
    if (sub === "compoundWallGate") {
      const gw = w * 0.42, sw = (w - gw) / 2;
      let bars = "";
      for (let x = sw + 6; x < sw + gw; x += 6) bars += `<line x1="${x}" y1="6" x2="${x}" y2="${h - 2}" stroke="${acc}" stroke-width="1.3"/>`;
      return `
        <rect x="0" y="10" width="${sw - 4}" height="${h - 10}" fill="${fill}" stroke="#111" stroke-width="1"/>
        <rect x="${sw - 5}" y="4" width="6" height="${h - 4}" fill="${fill}" stroke="#111" stroke-width="1"/>
        <rect x="${sw + gw - 1}" y="4" width="6" height="${h - 4}" fill="${fill}" stroke="#111" stroke-width="1"/>
        <rect x="${sw + gw + 4}" y="10" width="${sw - 4}" height="${h - 10}" fill="${fill}" stroke="#111" stroke-width="1"/>
        <rect x="${sw + 1}" y="6" width="${gw - 2}" height="${h - 8}" fill="rgba(0,0,0,0.22)" stroke="${acc}" stroke-width="1.8"/>
        ${bars}
      `;
    }
    if (sub === "treeRound" || sub === "treePalm" || sub === "treeCypress" || sub === "planterPot") {
      if (sub === "planterPot") {
        return `
          <ellipse cx="${w * 0.5}" cy="${h * 0.34}" rx="${w * 0.42}" ry="${h * 0.3}" fill="#467C4A" stroke="#1E3820" stroke-width="0.8"/>
          <polygon points="${w * 0.14},${h * 0.55} ${w * 0.86},${h * 0.55} ${w * 0.75},${h} ${w * 0.25},${h}" fill="${fill}" stroke="#111" stroke-width="0.9"/>
        `;
      }
      if (sub === "treeCypress") {
        return `
          <rect x="${w * 0.44}" y="${h * 0.78}" width="${w * 0.12}" height="${h * 0.22}" fill="${acc}"/>
          <ellipse cx="${w * 0.5}" cy="${h * 0.42}" rx="${w * 0.34}" ry="${h * 0.42}" fill="#2F5E38" stroke="#19331E" stroke-width="0.9"/>
        `;
      }
      if (sub === "treePalm") {
        return `
          <path d="M${w * 0.46},${h} Q${w * 0.54},${h * 0.55} ${w * 0.5},${h * 0.24}" fill="none" stroke="${acc}" stroke-width="4.5"/>
          <path d="M${w * 0.5},${h * 0.24} Q${w * 0.2},${h * 0.12} ${w * 0.05},${h * 0.32}" fill="none" stroke="#3F7844" stroke-width="4"/>
          <path d="M${w * 0.5},${h * 0.24} Q${w * 0.8},${h * 0.12} ${w * 0.95},${h * 0.32}" fill="none" stroke="#3F7844" stroke-width="4"/>
          <path d="M${w * 0.5},${h * 0.24} Q${w * 0.3},${h * 0.04} ${w * 0.15},${h * 0.14}" fill="none" stroke="#4D8C52" stroke-width="3.5"/>
          <path d="M${w * 0.5},${h * 0.24} Q${w * 0.7},${h * 0.04} ${w * 0.85},${h * 0.14}" fill="none" stroke="#4D8C52" stroke-width="3.5"/>
        `;
      }
      return `
        <path d="M${w * 0.46},${h} L${w * 0.48},${h * 0.48} L${w * 0.52},${h * 0.48} L${w * 0.54},${h} Z" fill="${acc}"/>
        <circle cx="${w * 0.5}" cy="${h * 0.34}" r="${w * 0.32}" fill="#3E6B42" stroke="#1E3820" stroke-width="0.9"/>
        <circle cx="${w * 0.3}" cy="${h * 0.44}" r="${w * 0.24}" fill="#4A7C4E" stroke="#1E3820" stroke-width="0.8"/>
        <circle cx="${w * 0.7}" cy="${h * 0.44}" r="${w * 0.24}" fill="#355E39" stroke="#1E3820" stroke-width="0.8"/>
      `;
    }
    if (sub === "carSedan" || sub === "carSuv" || sub === "carHatchback") {
      const wr = h * 0.19;
      const roofEnd = sub === "carSuv" ? 0.84 : sub === "carHatchback" ? 0.76 : 0.68;
      return `
        <path d="M${w * 0.04},${h - wr} L${w * 0.06},${h * 0.48} L${w * 0.24},${h * 0.42} L${w * 0.36},${h * 0.12} L${w * roofEnd},${h * 0.12} L${w * 0.86},${h * 0.42} L${w * 0.96},${h * 0.5} L${w * 0.96},${h - wr} Z" fill="${fill}" stroke="#111" stroke-width="1.2"/>
        <path d="M${w * 0.38},${h * 0.18} L${w * (roofEnd - 0.02)},${h * 0.18} L${w * 0.8},${h * 0.42} L${w * 0.28},${h * 0.42} Z" fill="${FS.Materials.getGlassFill("blue")}" stroke="#111" stroke-width="0.8"/>
        <circle cx="${w * 0.23}" cy="${h - wr}" r="${wr}" fill="${acc}" stroke="#666" stroke-width="1.1"/>
        <circle cx="${w * 0.77}" cy="${h - wr}" r="${wr}" fill="${acc}" stroke="#666" stroke-width="1.1"/>
      `;
    }
    if (sub === "humanStand" || sub === "humanWalk") {
      return `
        <circle cx="${w * 0.5}" cy="${h * 0.09}" r="${h * 0.07}" fill="${fill}" stroke="#111" stroke-width="0.7"/>
        <path d="M${w * 0.26},${h * 0.2} Q${w * 0.5},${h * 0.16} ${w * 0.74},${h * 0.2} L${w * 0.8},${h * 0.52} L${w * 0.68},${h * 0.52} L${w * 0.64},${h * 0.34} L${w * 0.63},${h * 0.56} L${w * 0.72},${h} L${w * 0.56},${h} L${w * 0.5},${h * 0.62} L${w * 0.44},${h} L${w * 0.28},${h} L${w * 0.37},${h * 0.56} L${w * 0.35},${h * 0.34} L${w * 0.32},${h * 0.52} L${w * 0.2},${h * 0.52} Z" fill="${fill}" stroke="#111" stroke-width="0.7"/>
      `;
    }
    if (sub === "streetLight") {
      return `
        <rect x="${w * 0.44}" y="${h * 0.12}" width="${w * 0.12}" height="${h * 0.88}" fill="${fill}" stroke="#111" stroke-width="0.8"/>
        <path d="M${w * 0.5},${h * 0.14} Q${w * 0.5},${h * 0.03} ${w * 0.85},${h * 0.06}" fill="none" stroke="${fill}" stroke-width="2.2"/>
        <ellipse cx="${w * 0.86}" cy="${h * 0.08}" rx="${w * 0.14}" ry="${h * 0.03}" fill="${acc}" stroke="#111" stroke-width="0.7"/>
      `;
    }
    if (sub === "letterBox" || sub === "meterBox") {
      return `
        <rect x="0" y="0" width="${w}" height="${h}" rx="1.2" fill="${fill}" stroke="#111" stroke-width="1"/>
        ${sub === "letterBox"
          ? `<rect x="${w * 0.15}" y="${h * 0.2}" width="${w * 0.7}" height="${h * 0.14}" fill="${acc}"/>`
          : `<rect x="${w * 0.18}" y="${h * 0.16}" width="${w * 0.64}" height="${h * 0.36}" fill="${FS.Materials.getGlassFill("clear")}" stroke="#111" stroke-width="0.7"/><circle cx="${w * 0.82}" cy="${h * 0.72}" r="1.4" fill="${acc}"/>`}
      `;
    }
    return `<rect x="0" y="0" width="${w}" height="${h}" fill="${fill}" stroke="#111" stroke-width="1"/>`;
  }

  /**
   * Main unified renderer called by Canvas, Library thumbnails, and SVG/PNG exporters.
   * If the element has a Depth (inches), a simple offset shadow + side edges are
   * drawn behind it to suggest projection from the wall face.
   */
  function renderElementSvg(el) {
    const w = Math.max(4, el.w || 24);
    const h = Math.max(4, el.h || 24);
    const swatch = FS.Materials.getSwatch(el.swatchId);
    const fill = FS.Materials.getFillUrl(swatch);
    const acc = el.accentColor || "#2B3038";
    const params = el.params || {};

    let inner;
    switch (el.generator) {
      case "window": inner = genWindow(w, h, params, fill, acc); break;
      case "door": inner = genDoor(w, h, params, fill, acc); break;
      case "balcony": inner = genBalcony(w, h, params, fill, acc); break;
      case "railing": inner = genRailing(w, h, params, fill, acc); break;
      case "cladding": inner = genCladding(w, h, params, fill, acc); break;
      case "roof": inner = genRoof(w, h, params, fill, acc); break;
      case "structural": inner = genStructural(w, h, params, fill, acc); break;
      case "extra": inner = genExtra(w, h, params, fill, acc); break;
      default: inner = `<rect x="0" y="0" width="${w}" height="${h}" fill="${fill}" stroke="#111" stroke-width="1"/>`;
    }

    const depth = Math.max(0, Math.min(72, el.depth || 0));
    if (depth > 0) {
      const d = Math.min(16, depth * 0.35);
      const shadow = `
        <g class="el-depth-shadow" opacity="0.3">
          <rect x="${d}" y="${d}" width="${w}" height="${h}" fill="#000000"/>
        </g>
        <polygon points="${w},0 ${w + d},${d} ${w + d},${h + d} ${w},${h}" fill="rgba(0,0,0,0.18)"/>
        <polygon points="0,${h} ${w},${h} ${w + d},${h + d} ${d},${h + d}" fill="rgba(0,0,0,0.24)"/>
      `;
      return shadow + inner;
    }
    return inner;
  }

  FS.Generators = {
    renderElementSvg
  };
})(window);
