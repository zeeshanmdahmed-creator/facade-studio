/**
 * boq.js — Bill of Quantities (BOQ) Calculator, Estimate with Editable Rates,
 * UI Renderer & CSV Export. Rates persist in localStorage (Rs., Hyderabad defaults).
 */
(function (global) {
  const FS = (global.FacadeStudio = global.FacadeStudio || {});
  const RATES_KEY = "facade_studio_rates_v1";

  // Default element rates (Rs. per unit) by category — editable per element type
  const DEFAULT_ELEMENT_RATES = {
    "Windows": 4500,
    "Doors": 12000,
    "Balconies": 18000,
    "Railings, Grilles & Screens": 3500,
    "Cladding & Finishes": 8000,
    "Roof & Top": 15000,
    "Structural & Bands": 6000,
    "Extras & Context": 2500
  };

  // Default finish rates (Rs. per sq.ft) matched by keyword in the finish name
  function defaultFinishRate(label) {
    const s = String(label || "").toLowerCase();
    if (s.includes("marble")) return 250;
    if (s.includes("granite")) return 220;
    if (s.includes("teak") || s.includes("walnut") || s.includes("oak") || s.includes("cedar") || s.includes("wood")) return 220;
    if (s.includes("acp")) return 200;
    if (s.includes("stone")) return 180;
    if (s.includes("tile")) return 150;
    if (s.includes("brick")) return 120;
    if (s.includes("concrete")) return 60;
    if (s.includes("stucco")) return 55;
    return 45; // plaster / paint
  }

  let ratesCache = null;
  function loadRates() {
    if (ratesCache) return ratesCache;
    try {
      const raw = localStorage.getItem(RATES_KEY);
      ratesCache = raw ? JSON.parse(raw) : {};
    } catch (e) { ratesCache = {}; }
    if (!ratesCache.elements) ratesCache.elements = {};
    if (!ratesCache.finishes) ratesCache.finishes = {};
    return ratesCache;
  }

  function saveRates() {
    try { localStorage.setItem(RATES_KEY, JSON.stringify(loadRates())); } catch (e) { /* storage full */ }
  }

  function getElementRate(name, category) {
    const r = loadRates();
    if (typeof r.elements[name] === "number") return r.elements[name];
    return DEFAULT_ELEMENT_RATES[category] || 3000;
  }

  function setElementRate(name, value) {
    loadRates().elements[name] = Math.max(0, Number(value) || 0);
    saveRates();
  }

  function getFinishRate(label) {
    const r = loadRates();
    if (typeof r.finishes[label] === "number") return r.finishes[label];
    return defaultFinishRate(label);
  }

  function setFinishRate(label, value) {
    loadRates().finishes[label] = Math.max(0, Number(value) || 0);
    saveRates();
  }

  function formatRs(n) {
    return "Rs. " + Math.round(n || 0).toLocaleString("en-IN");
  }

  function computeBoq() {
    const b = FS.State.state.building;
    const elements = FS.State.state.elements;
    const metrics = FS.State.getBuildingMetrics();

    const groupedMap = new Map();
    let totalOpeningsSqIn = 0;
    const claddingByFinish = new Map();

    for (const el of elements) {
      const def = FS.Elements.getDefinition(el.type);
      const sizeStr = `${FS.Units.formatFeetInches(el.w, true)} × ${FS.Units.formatFeetInches(el.h, true)}`;
      const key = `${def.name}|${sizeStr}`;
      const areaSqIn = el.w * el.h;

      if (!groupedMap.has(key)) {
        groupedMap.set(key, {
          name: def.name,
          category: def.category,
          sizeStr,
          qty: 0,
          unitAreaSqFt: FS.Units.sqInToSqFt(areaSqIn),
          totalAreaSqFt: 0
        });
      }
      const row = groupedMap.get(key);
      row.qty += 1;
      row.totalAreaSqFt = Math.round((row.totalAreaSqFt + areaSqIn / 144) * 10) / 10;

      if (def.isOpening) totalOpeningsSqIn += areaSqIn;
      if (def.isCladding) {
        const sw = FS.Materials.getSwatch(el.swatchId);
        const finishLabel = `${def.name} (${sw.name})`;
        claddingByFinish.set(finishLabel, (claddingByFinish.get(finishLabel) || 0) + areaSqIn);
      }
    }

    const mainWallFinish = FS.Materials.getWallFinish(b.wallFinishId);
    const plinthFinish = FS.Materials.getWallFinish(b.plinthFinishId);
    const parapetFinish = FS.Materials.getWallFinish(b.parapetFinishId);

    const floorBandSqIn = b.plotWidth * (b.floors * b.floorHeight);
    const plinthSqIn = b.plotWidth * b.plinthHeight;
    const parapetSqIn = b.plotWidth * b.parapetHeight;
    const netMainWallSqIn = Math.max(0, floorBandSqIn - totalOpeningsSqIn);

    const wallAreas = [
      { label: `Main Wall — ${mainWallFinish.name} (Net)`, areaSqFt: FS.Units.sqInToSqFt(netMainWallSqIn) },
      { label: `Plinth — ${plinthFinish.name}`, areaSqFt: FS.Units.sqInToSqFt(plinthSqIn) },
      { label: `Parapet — ${parapetFinish.name}`, areaSqFt: FS.Units.sqInToSqFt(parapetSqIn) }
    ];
    for (const [label, sqIn] of claddingByFinish.entries()) {
      wallAreas.push({ label, areaSqFt: FS.Units.sqInToSqFt(sqIn) });
    }

    const elementRows = Array.from(groupedMap.values()).sort(
      (a, bRow) => a.category.localeCompare(bRow.category) || a.name.localeCompare(bRow.name)
    );

    // Estimate: attach rates & amounts
    let finishesTotal = 0;
    for (const w of wallAreas) {
      w.rate = getFinishRate(w.label);
      w.amount = Math.round(w.areaSqFt * w.rate);
      finishesTotal += w.amount;
    }
    let elementsTotal = 0;
    for (const r of elementRows) {
      r.rate = getElementRate(r.name, r.category);
      r.amount = Math.round(r.qty * r.rate);
      elementsTotal += r.amount;
    }

    return {
      totalElements: elements.length,
      grossFacadeSqFt: metrics.grossAreaSqFt,
      openingsSqFt: FS.Units.sqInToSqFt(totalOpeningsSqIn),
      netWallSqFt: FS.Units.sqInToSqFt(netMainWallSqIn + plinthSqIn + parapetSqIn),
      wallAreas,
      elementRows,
      finishesTotal,
      elementsTotal,
      grandTotal: finishesTotal + elementsTotal
    };
  }

  function renderBoqPanel() {
    const data = computeBoq();
    const kpiGrid = document.getElementById("boqKpiGrid");
    const wallTbody = document.querySelector("#boqWallTable tbody");
    const elTbody = document.querySelector("#boqElementTable tbody");
    if (!kpiGrid || !wallTbody || !elTbody) return;

    kpiGrid.innerHTML = `
      <div class="boq-kpi"><div class="boq-kpi-label">Total Elements</div><div class="boq-kpi-val">${data.totalElements}</div></div>
      <div class="boq-kpi"><div class="boq-kpi-label">Gross Facade</div><div class="boq-kpi-val">${data.grossFacadeSqFt} sf</div></div>
      <div class="boq-kpi"><div class="boq-kpi-label">Openings Area</div><div class="boq-kpi-val">${data.openingsSqFt} sf</div></div>
      <div class="boq-kpi"><div class="boq-kpi-label">Net Wall Area</div><div class="boq-kpi-val">${data.netWallSqFt} sf</div></div>
      <div class="boq-kpi boq-kpi-total"><div class="boq-kpi-label">Estimated Total (Rs.)</div><div class="boq-kpi-val">${formatRs(data.grandTotal)}</div></div>
    `;
    wallTbody.innerHTML = data.wallAreas.map((w) => `
      <tr>
        <td>${w.label}</td>
        <td class="num">${w.areaSqFt.toFixed(1)}</td>
        <td class="num"><input class="rate-input" type="number" min="0" step="1" value="${w.rate}" data-rate-finish="${w.label.replace(/"/g, "&quot;")}" title="Rate per sq.ft (Rs.) — saved automatically" /></td>
        <td class="num">${w.amount.toLocaleString("en-IN")}</td>
      </tr>`).join("") +
      `<tr class="boq-total-row"><td colspan="3">Finishes Subtotal</td><td class="num">${data.finishesTotal.toLocaleString("en-IN")}</td></tr>`;
    elTbody.innerHTML = data.elementRows.length === 0
      ? `<tr><td colspan="5" style="color:#A8A29E;text-align:center">No elements placed yet</td></tr>`
      : data.elementRows.map((r) => `
        <tr>
          <td>${r.name}</td>
          <td style="font-family:monospace">${r.sizeStr}</td>
          <td class="num">${r.qty}</td>
          <td class="num"><input class="rate-input" type="number" min="0" step="50" value="${r.rate}" data-rate-element="${r.name.replace(/"/g, "&quot;")}" title="Rate per unit (Rs.) — saved automatically" /></td>
          <td class="num">${r.amount.toLocaleString("en-IN")}</td>
        </tr>`).join("") +
        `<tr class="boq-total-row"><td colspan="4">Elements Subtotal</td><td class="num">${data.elementsTotal.toLocaleString("en-IN")}</td></tr>`;

    // Bind rate inputs (change = save + recompute)
    document.querySelectorAll("[data-rate-finish]").forEach((inp) => {
      inp.addEventListener("change", () => { setFinishRate(inp.getAttribute("data-rate-finish"), inp.value); renderBoqPanel(); });
    });
    document.querySelectorAll("[data-rate-element]").forEach((inp) => {
      inp.addEventListener("change", () => { setElementRate(inp.getAttribute("data-rate-element"), inp.value); renderBoqPanel(); });
    });
  }

  function exportBoqCsv() {
    const data = computeBoq();
    const b = FS.State.state.building;
    const esc = (v) => `"${String(v).replace(/"/g, '""')}"`;

    const lines = [
      "FACADE STUDIO — BILL OF QUANTITIES (BOQ) & ESTIMATE",
      `Project,${esc(b.title)}`,
      `Plot Width,${esc(FS.Units.formatFeetInches(b.plotWidth))}`,
      `Floors,G+${b.floors - 1} (${b.floors} total)`,
      "",
      "WALL FINISH AREAS",
      "Surface / Finish,Area (sq.ft),Rate (Rs./sq.ft),Amount (Rs.)"
    ];
    for (const w of data.wallAreas) lines.push(`${esc(w.label)},${w.areaSqFt.toFixed(1)},${w.rate},${w.amount}`);
    lines.push(`"Finishes Subtotal",,,${data.finishesTotal}`);
    lines.push(`"Total Openings (Windows & Doors)",${data.openingsSqFt.toFixed(1)},,`);
    lines.push(`"Gross Facade Area",${data.grossFacadeSqFt.toFixed(1)},,`);
    lines.push("");
    lines.push("PLACED ELEMENTS SCHEDULE (BY TYPE & SIZE)");
    lines.push("Category,Element Type,Size (W x H),Quantity,Unit Area (sq.ft),Total Area (sq.ft),Rate (Rs./unit),Amount (Rs.)");
    for (const r of data.elementRows) {
      lines.push(`${esc(r.category)},${esc(r.name)},${esc(r.sizeStr)},${r.qty},${r.unitAreaSqFt.toFixed(1)},${r.totalAreaSqFt.toFixed(1)},${r.rate},${r.amount}`);
    }
    lines.push(`"Elements Subtotal",,,,,,,${data.elementsTotal}`);
    lines.push("");
    lines.push(`"GRAND TOTAL ESTIMATE (Rs.)",${data.grandTotal}`);
    lines.push(`"Note","Indicative estimate only — verify rates locally before quoting."`);

    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    FS.Exporters.triggerDownload(blob, "facade-studio-boq.csv");
  }

  FS.Boq = { computeBoq, renderBoqPanel, exportBoqCsv, getElementRate, setElementRate, getFinishRate, setFinishRate, formatRs };
})(window);
