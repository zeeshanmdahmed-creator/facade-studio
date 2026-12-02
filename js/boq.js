/**
 * boq.js — Bill of Quantities (BOQ) Calculator, UI Renderer & CSV Export
 */
(function (global) {
  const FS = (global.FacadeStudio = global.FacadeStudio || {});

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

    return {
      totalElements: elements.length,
      grossFacadeSqFt: metrics.grossAreaSqFt,
      openingsSqFt: FS.Units.sqInToSqFt(totalOpeningsSqIn),
      netWallSqFt: FS.Units.sqInToSqFt(netMainWallSqIn + plinthSqIn + parapetSqIn),
      wallAreas,
      elementRows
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
    `;
    wallTbody.innerHTML = data.wallAreas.map((w) => `<tr><td>${w.label}</td><td class="num">${w.areaSqFt.toFixed(1)}</td></tr>`).join("");
    elTbody.innerHTML = data.elementRows.length === 0
      ? `<tr><td colspan="3" style="color:#A8A29E;text-align:center">No elements placed yet</td></tr>`
      : data.elementRows.map((r) => `<tr><td>${r.name}</td><td style="font-family:monospace">${r.sizeStr}</td><td class="num">${r.qty}</td></tr>`).join("");
  }

  function exportBoqCsv() {
    const data = computeBoq();
    const b = FS.State.state.building;
    const esc = (v) => `"${String(v).replace(/"/g, '""')}"`;

    const lines = [
      "FACADE STUDIO — BILL OF QUANTITIES (BOQ)",
      `Project,${esc(b.title)}`,
      `Plot Width,${esc(FS.Units.formatFeetInches(b.plotWidth))}`,
      `Floors,G+${b.floors - 1} (${b.floors} total)`,
      "",
      "WALL FINISH AREAS",
      "Surface / Finish,Area (sq.ft)"
    ];
    for (const w of data.wallAreas) lines.push(`${esc(w.label)},${w.areaSqFt.toFixed(1)}`);
    lines.push(`"Total Openings (Windows & Doors)",${data.openingsSqFt.toFixed(1)}`);
    lines.push(`"Gross Facade Area",${data.grossFacadeSqFt.toFixed(1)}`);
    lines.push("");
    lines.push("PLACED ELEMENTS SCHEDULE (BY TYPE & SIZE)");
    lines.push("Category,Element Type,Size (W x H),Quantity,Unit Area (sq.ft),Total Area (sq.ft)");
    for (const r of data.elementRows) {
      lines.push(`${esc(r.category)},${esc(r.name)},${esc(r.sizeStr)},${r.qty},${r.unitAreaSqFt.toFixed(1)},${r.totalAreaSqFt.toFixed(1)}`);
    }

    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    FS.Exporters.triggerDownload(blob, "facade-studio-boq.csv");
  }

  FS.Boq = { computeBoq, renderBoqPanel, exportBoqCsv };
})(window);
