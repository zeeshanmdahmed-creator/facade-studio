/**
 * templates.js — 12 Ready Elevation Templates in the owner's design language:
 * narrow-plot G+1/G+2 homes, layered white slab bands, stone + wood-look
 * cladding, recessed balconies with glass railings, 3-colour rule
 * (white / stone grey / teak). One click loads a full editable layout.
 *
 * Coordinate system: inches. y = height above Ground Line (GL).
 * Standard heights: plinth 1'6" (18"), floor-to-floor 10'6" (126"),
 * parapet 3'3" (39"), slab 6". GF floor at 18", 1F at 144", 2F at 270".
 */
(function (global) {
  const FS = (global.FacadeStudio = global.FacadeStudio || {});

  function E(type, x, y, w, h, label, extra) {
    return Object.assign({ type, x, y, w, h, label }, extra || {});
  }

  const BASE = { floorHeight: 126, plinthHeight: 18, parapetHeight: 39, slabThickness: 6 };
  const GF = 18, F1 = 144, F2 = 270, TERR3 = 396, TERR2 = 270;

  function bldg(title, plotWidth, floors, wallFinishId, plinthFinishId, parapetFinishId) {
    return Object.assign({}, BASE, { title, plotWidth, floors, wallFinishId, plinthFinishId, parapetFinishId });
  }

  const LIST = [
    {
      id: "tpl-01", name: "Narrow G+1 Classic — 23 ft",
      desc: "Stone band + teak accent, recessed loggia balcony, white slab bands.",
      building: bldg("Narrow G+1 Classic — 23 ft", 276, 2, "wf-smooth-white", "wf-ashlar-stone", "wf-warm-cream"),
      elements: [
        E("clad_v_18", 198, 18, 60, 252, "CLD1", { depth: 3 }),
        E("clad_v_7", 18, 18, 42, 252, "CLD2", { depth: 3 }),
        E("struct_3_0", 0, F1 - 9, 276, 9, "SLB1"),
        E("struct_3_0", 0, TERR2 - 9, 276, 9, "SLB2"),
        E("door_1_0", 108, GF, 60, 90, "MD1"),
        E("ext_7_0", 102, 0, 72, 18, "STP1"),
        E("win_cas_1_0", 24, GF + 36, 54, 54, "W1"),
        E("win_sp_6_0", 216, GF + 30, 18, 72, "SLW1"),
        E("balc_4_0", 78, F1, 120, 42, "BAL1", { depth: 36 }),
        E("door_7_0", 90, F1, 96, 84, "SD1"),
        E("win_sld_0_0", 204, F1 + 36, 60, 54, "W2"),
        E("ext_2_0", 96, GF + 66, 8, 16, "WL1"),
        E("ext_2_0", 172, GF + 66, 8, 16, "WL2"),
        E("roof_6_0", 180, TERR2, 84, 84, "MUM1"),
        E("ext_9_0", -84, 0, 84, 138, "TR1"),
        E("ext_16_0", 150, 0, 22, 68, "FIG1")
      ]
    },
    {
      id: "tpl-02", name: "Narrow G+2 Layered — 25 ft",
      desc: "Layered white slab bands on every floor, solid-wall + glass balconies.",
      building: bldg("Narrow G+2 Layered — 25 ft", 300, 3, "wf-smooth-white", "wf-ashlar-stone", "wf-smooth-white"),
      elements: [
        E("clad_v_7", 234, 18, 48, 378, "CLD1", { depth: 3 }),
        E("struct_3_0", 0, F1 - 9, 300, 9, "SLB1"),
        E("struct_3_0", 0, F2 - 9, 300, 9, "SLB2"),
        E("struct_3_0", 0, TERR3 - 9, 300, 9, "SLB3"),
        E("door_1_0", 36, GF, 60, 90, "MD1"),
        E("ext_7_0", 30, 0, 72, 18, "STP1"),
        E("gate_3", 168, GF, 108, 96, "GD1"),
        E("win_cas_1_0", 120, GF + 36, 54, 54, "W1"),
        E("balc_1_0", 30, F1, 126, 42, "BAL1", { depth: 36 }),
        E("door_6_0", 48, F1, 90, 84, "FD1"),
        E("win_sld_0_0", 180, F1 + 36, 66, 54, "W2"),
        E("balc_1_0", 30, F2, 126, 42, "BAL2", { depth: 36 }),
        E("win_sp_2_0", 48, F2, 90, 84, "FW1"),
        E("win_cas_1_0", 180, F2 + 36, 66, 54, "W3"),
        E("roof_6_0", 198, TERR3, 84, 84, "MUM1"),
        E("roof_7_0", 36, TERR3, 54, 60, "OHT1"),
        E("ext_2_0", 24, GF + 66, 8, 16, "WL1"),
        E("ext_16_0", 140, 0, 22, 68, "FIG1")
      ]
    },
    {
      id: "tpl-03", name: "Corner Stone G+2 — 30 ft",
      desc: "Full-height stone corner with quoins, glass balconies, teak door.",
      building: bldg("Corner Stone G+2 — 30 ft", 360, 3, "wf-warm-cream", "wf-ashlar-stone", "wf-warm-cream"),
      elements: [
        E("clad_v_18", 0, 18, 84, 378, "CLD1", { depth: 4 }),
        E("clad_qn_1", 84, 18, 18, 378, "QN1", { depth: 4 }),
        E("struct_3_0", 0, F1 - 9, 360, 9, "SLB1"),
        E("struct_3_0", 0, F2 - 9, 360, 9, "SLB2"),
        E("struct_3_0", 0, TERR3 - 9, 360, 9, "SLB3"),
        E("door_1_2", 132, GF, 60, 90, "MD1"),
        E("ext_7_0", 126, 0, 72, 18, "STP1"),
        E("gate_10", 240, GF, 108, 84, "GT1"),
        E("win_cas_1_0", 24, GF + 36, 54, 54, "W1"),
        E("balc_0_0", 120, F1, 126, 42, "BAL1", { depth: 36 }),
        E("door_7_0", 132, F1, 96, 84, "SD1"),
        E("win_sld_0_0", 264, F1 + 36, 72, 54, "W2"),
        E("balc_0_0", 120, F2, 126, 42, "BAL2", { depth: 36 }),
        E("win_sp_2_0", 138, F2, 90, 84, "FW1"),
        E("win_cas_1_0", 264, F2 + 36, 72, 54, "W3"),
        E("roof_9_0", 228, TERR3, 120, 84, "TPG1"),
        E("roof_6_0", 36, TERR3, 84, 84, "MUM1"),
        E("ext_9_0", -84, 0, 84, 138, "TR1"),
        E("ext_16_0", 200, 0, 22, 68, "FIG1")
      ]
    },
    {
      id: "tpl-04", name: "Teak Screen G+1 — 20 ft",
      desc: "Vertical teak slats + jaali screen, compact narrow plot.",
      building: bldg("Teak Screen G+1 — 20 ft", 240, 2, "wf-smooth-white", "wf-exposed-concrete", "wf-smooth-white"),
      elements: [
        E("clad_v_7", 150, 18, 66, 252, "CLD1", { depth: 4 }),
        E("rail_4_0", 24, F1, 96, 114, "JL1", { depth: 2 }),
        E("struct_3_0", 0, F1 - 9, 240, 9, "SLB1"),
        E("struct_3_0", 0, TERR2 - 9, 240, 9, "SLB2"),
        E("door_4_0", 96, GF, 48, 84, "MD1"),
        E("ext_7_0", 90, 0, 60, 18, "STP1"),
        E("win_sp_6_0", 30, GF + 24, 18, 84, "SLW1"),
        E("win_cas_1_0", 156, GF + 36, 60, 54, "W1"),
        E("balc_5_0", 138, F1 + 30, 84, 42, "BAL1", { depth: 12 }),
        E("win_sp_2_0", 150, F1 + 24, 72, 84, "FW1"),
        E("ext_2_0", 84, GF + 60, 8, 16, "WL1"),
        E("roof_6_0", 144, TERR2, 78, 84, "MUM1"),
        E("ext_16_0", 60, 0, 22, 68, "FIG1")
      ]
    },
    {
      id: "tpl-05", name: "Modern Minimal G+2 — 30 ft",
      desc: "Large fixed glass, groove bands, clean white massing.",
      building: bldg("Modern Minimal G+2 — 30 ft", 360, 3, "wf-light-grey", "wf-exposed-concrete", "wf-light-grey"),
      elements: [
        E("clad_grv_0", 0, F1 + 96, 360, 18, "GB1", { depth: 1 }),
        E("clad_grv_0", 0, F2 + 96, 360, 18, "GB2", { depth: 1 }),
        E("struct_3_0", 0, F1 - 9, 360, 9, "SLB1"),
        E("struct_3_0", 0, F2 - 9, 360, 9, "SLB2"),
        E("struct_3_0", 0, TERR3 - 9, 360, 9, "SLB3"),
        E("door_5_0", 48, GF, 54, 90, "MD1"),
        E("ext_7_0", 42, 0, 66, 18, "STP1"),
        E("win_fix_1_0", 150, GF + 30, 120, 72, "FG1"),
        E("gate_3", 252, GF, 96, 96, "GD1"),
        E("win_fix_1_0", 36, F1 + 30, 144, 72, "FG2"),
        E("balc_0_0", 204, F1, 132, 42, "BAL1", { depth: 36 }),
        E("door_7_0", 216, F1, 108, 84, "SD1"),
        E("win_fix_1_0", 36, F2 + 30, 144, 72, "FG3"),
        E("balc_0_0", 204, F2, 132, 42, "BAL2", { depth: 36 }),
        E("win_sp_2_0", 222, F2, 96, 84, "FW1"),
        E("roof_10_0", 48, TERR3, 120, 36, "SOL1"),
        E("roof_6_0", 264, TERR3, 84, 84, "MUM1"),
        E("ext_16_0", 180, 0, 22, 68, "FIG1")
      ]
    },
    {
      id: "tpl-06", name: "Traditional Arch G+1 — 24 ft",
      desc: "Arched windows, stepped cornice, carved main door.",
      building: bldg("Traditional Arch G+1 — 24 ft", 288, 2, "wf-sand-beige", "wf-ashlar-stone", "wf-sand-beige"),
      elements: [
        E("struct_7_0", 0, TERR2 - 12, 288, 12, "COR1"),
        E("struct_3_0", 0, F1 - 9, 288, 9, "SLB1"),
        E("struct_0_0", 12, GF, 18, 126, "COL1", { depth: 4 }),
        E("struct_0_0", 258, GF, 18, 126, "COL2", { depth: 4 }),
        E("door_2_0", 120, GF, 48, 90, "MD1"),
        E("ext_7_0", 114, 0, 60, 18, "STP1"),
        E("win_sp_3_0", 42, GF + 30, 48, 72, "AW1"),
        E("win_sp_3_0", 198, GF + 30, 48, 72, "AW2"),
        E("balc_2_0", 84, F1, 120, 42, "BAL1", { depth: 30 }),
        E("door_6_0", 102, F1, 84, 84, "FD1"),
        E("win_sp_3_0", 222, F1 + 30, 48, 72, "AW3"),
        E("win_cas_1_0", 30, F1 + 36, 54, 54, "W1"),
        E("ext_2_0", 108, GF + 66, 8, 16, "WL1"),
        E("ext_2_0", 172, GF + 66, 8, 16, "WL2"),
        E("roof_1_0", 84, TERR2, 120, 48, "PAR1"),
        E("ext_16_0", 200, 0, 22, 68, "FIG1")
      ]
    },
    {
      id: "tpl-07", name: "Duplex Wide G+2 — 35 ft",
      desc: "Wide frontage, pergola-top balcony, double garage gate.",
      building: bldg("Duplex Wide G+2 — 35 ft", 420, 3, "wf-warm-cream", "wf-ashlar-stone", "wf-warm-cream"),
      elements: [
        E("clad_v_7", 24, 18, 54, 378, "CLD1", { depth: 3 }),
        E("clad_v_18", 342, 18, 60, 378, "CLD2", { depth: 3 }),
        E("struct_3_0", 0, F1 - 9, 420, 9, "SLB1"),
        E("struct_3_0", 0, F2 - 9, 420, 9, "SLB2"),
        E("struct_3_0", 0, TERR3 - 9, 420, 9, "SLB3"),
        E("door_1_0", 120, GF, 66, 90, "MD1"),
        E("ext_7_0", 114, 0, 78, 18, "STP1"),
        E("gate_3", 252, GF, 144, 96, "GD1"),
        E("win_cas_1_0", 36, GF + 36, 60, 54, "W1"),
        E("balc_8_0", 108, F1, 150, 66, "BAL1", { depth: 42 }),
        E("door_7_0", 126, F1, 114, 84, "SD1"),
        E("win_sld_0_0", 288, F1 + 36, 84, 54, "W2"),
        E("balc_1_0", 108, F2, 150, 42, "BAL2", { depth: 36 }),
        E("win_sp_2_0", 126, F2, 114, 84, "FW1"),
        E("win_cas_1_0", 288, F2 + 36, 84, 54, "W3"),
        E("roof_9_0", 252, TERR3, 132, 84, "TPG1"),
        E("roof_6_0", 48, TERR3, 84, 84, "MUM1"),
        E("ext_13_0", 264, 0, 150, 54, "CAR1"),
        E("ext_16_0", 210, 0, 22, 68, "FIG1")
      ]
    },
    {
      id: "tpl-08", name: "Compact G+1 — 18 ft",
      desc: "Smallest narrow plot: slit windows, single balcony, clean lines.",
      building: bldg("Compact G+1 — 18 ft", 216, 2, "wf-smooth-white", "wf-exposed-concrete", "wf-smooth-white"),
      elements: [
        E("clad_v_7", 162, 18, 36, 252, "CLD1", { depth: 3 }),
        E("struct_3_0", 0, F1 - 9, 216, 9, "SLB1"),
        E("struct_3_0", 0, TERR2 - 9, 216, 9, "SLB2"),
        E("door_0_0", 84, GF, 42, 84, "MD1"),
        E("ext_7_0", 78, 0, 54, 18, "STP1"),
        E("win_sp_6_0", 24, GF + 24, 18, 84, "SLW1"),
        E("win_cas_1_0", 144, GF + 36, 54, 54, "W1"),
        E("balc_1_0", 36, F1, 108, 42, "BAL1", { depth: 30 }),
        E("door_6_0", 48, F1, 84, 84, "FD1"),
        E("win_sp_6_0", 168, F1 + 24, 18, 84, "SLW2"),
        E("ext_2_0", 72, GF + 60, 8, 16, "WL1"),
        E("roof_7_0", 150, TERR2, 48, 54, "OHT1"),
        E("ext_16_0", 130, 0, 22, 68, "FIG1")
      ]
    },
    {
      id: "tpl-09", name: "Courtyard G+2 — 28 ft",
      desc: "Planter balconies, compound wall with gate, warm cream + stone.",
      building: bldg("Courtyard G+2 — 28 ft", 336, 3, "wf-warm-cream", "wf-ashlar-stone", "wf-warm-cream"),
      elements: [
        E("ext_8_0", 0, 0, 336, 60, "CWG1", { depth: 6 }),
        E("clad_v_18", 252, 18, 60, 378, "CLD1", { depth: 3 }),
        E("struct_3_0", 0, F1 - 9, 336, 9, "SLB1"),
        E("struct_3_0", 0, F2 - 9, 336, 9, "SLB2"),
        E("struct_3_0", 0, TERR3 - 9, 336, 9, "SLB3"),
        E("door_1_0", 60, GF, 60, 90, "MD1"),
        E("ext_7_0", 54, 0, 72, 18, "STP1"),
        E("win_cas_1_0", 150, GF + 36, 66, 54, "W1"),
        E("balc_7_0", 48, F1, 132, 42, "BAL1", { depth: 36 }),
        E("door_7_0", 66, F1, 96, 84, "SD1"),
        E("win_sld_0_0", 210, F1 + 36, 72, 54, "W2"),
        E("balc_7_0", 48, F2, 132, 42, "BAL2", { depth: 36 }),
        E("win_sp_2_0", 66, F2, 96, 84, "FW1"),
        E("win_cas_1_0", 210, F2 + 36, 72, 54, "W3"),
        E("roof_9_0", 36, TERR3, 132, 84, "TPG1"),
        E("roof_6_0", 240, TERR3, 84, 84, "MUM1"),
        E("ext_9_0", -84, 0, 84, 138, "TR1"),
        E("ext_16_0", 190, 0, 22, 68, "FIG1")
      ]
    },
    {
      id: "tpl-10", name: "Contemporary Box G+2 — 32 ft",
      desc: "ACP + sun-breaker fins, boxy massing, dark accents.",
      building: bldg("Contemporary Box G+2 — 32 ft", 384, 3, "wf-light-grey", "wf-granite-dark", "wf-light-grey"),
      elements: [
        E("clad_v_5", 288, 18, 72, 378, "CLD1", { depth: 3 }),
        E("rail_7_0", 24, F1, 120, 114, "FIN1", { depth: 6 }),
        E("struct_3_0", 0, F1 - 9, 384, 9, "SLB1"),
        E("struct_3_0", 0, F2 - 9, 384, 9, "SLB2"),
        E("struct_3_0", 0, TERR3 - 9, 384, 9, "SLB3"),
        E("door_4_0", 168, GF, 54, 90, "MD1"),
        E("ext_7_0", 162, 0, 66, 18, "STP1"),
        E("win_fix_1_0", 36, GF + 30, 108, 72, "FG1"),
        E("gate_11", 276, GF, 96, 84, "GT1"),
        E("balc_0_0", 168, F1, 144, 42, "BAL1", { depth: 36 }),
        E("door_7_0", 186, F1, 108, 84, "SD1"),
        E("win_sld_0_0", 300, F1 + 36, 66, 54, "W2"),
        E("rail_7_0", 24, F2, 120, 114, "FIN2", { depth: 6 }),
        E("balc_0_0", 168, F2, 144, 42, "BAL2", { depth: 36 }),
        E("win_sp_2_0", 186, F2, 108, 84, "FW1"),
        E("roof_6_0", 288, TERR3, 84, 84, "MUM1"),
        E("roof_10_0", 36, TERR3, 120, 36, "SOL1"),
        E("ext_16_0", 150, 0, 22, 68, "FIG1")
      ]
    },
    {
      id: "tpl-11", name: "Heritage G+1 — 26 ft",
      desc: "Carved door, square columns, stepped crown parapet, sandstone.",
      building: bldg("Heritage G+1 — 26 ft", 312, 2, "wf-sand-beige", "wf-dholpur-stone", "wf-sand-beige"),
      elements: [
        E("clad_v_2", 0, 18, 60, 252, "CLD1", { depth: 3 }),
        E("clad_v_2", 252, 18, 60, 252, "CLD2", { depth: 3 }),
        E("struct_0_0", 72, GF, 18, 126, "COL1", { depth: 4 }),
        E("struct_0_0", 222, GF, 18, 126, "COL2", { depth: 4 }),
        E("struct_3_0", 0, F1 - 9, 312, 9, "SLB1"),
        E("door_2_0", 132, GF, 48, 90, "MD1"),
        E("ext_7_0", 126, 0, 60, 18, "STP1"),
        E("win_cas_1_0", 96, GF + 36, 54, 54, "W1"),
        E("win_cas_1_0", 162, GF + 36, 54, 54, "W2"),
        E("balc_2_0", 96, F1, 120, 42, "BAL1", { depth: 30 }),
        E("door_6_0", 114, F1, 84, 84, "FD1"),
        E("win_sp_3_0", 36, F1 + 30, 48, 72, "AW1"),
        E("win_sp_3_0", 228, F1 + 30, 48, 72, "AW2"),
        E("roof_1_0", 96, TERR2, 120, 48, "PAR1"),
        E("ext_2_0", 120, GF + 66, 8, 16, "WL1"),
        E("ext_2_0", 184, GF + 66, 8, 16, "WL2"),
        E("ext_16_0", 200, 0, 22, 68, "FIG1")
      ]
    },
    {
      id: "tpl-12", name: "Terrace Living G+2 — 30 ft",
      desc: "Pergola-top balcony, terrace pergola + solar, loggia below.",
      building: bldg("Terrace Living G+2 — 30 ft", 360, 3, "wf-smooth-white", "wf-ashlar-stone", "wf-smooth-white"),
      elements: [
        E("clad_v_7", 18, 18, 48, 378, "CLD1", { depth: 3 }),
        E("struct_3_0", 0, F1 - 9, 360, 9, "SLB1"),
        E("struct_3_0", 0, F2 - 9, 360, 9, "SLB2"),
        E("struct_3_0", 0, TERR3 - 9, 360, 9, "SLB3"),
        E("door_1_0", 96, GF, 60, 90, "MD1"),
        E("ext_7_0", 90, 0, 72, 18, "STP1"),
        E("gate_3", 228, GF, 108, 96, "GD1"),
        E("win_cas_1_0", 180, GF + 36, 60, 54, "W1"),
        E("balc_4_0", 84, F1, 132, 42, "BAL1", { depth: 36 }),
        E("door_7_0", 102, F1, 96, 84, "SD1"),
        E("win_sld_0_0", 240, F1 + 36, 72, 54, "W2"),
        E("balc_8_0", 84, F2, 132, 66, "BAL2", { depth: 42 }),
        E("win_sp_2_0", 102, F2, 96, 84, "FW1"),
        E("win_cas_1_0", 240, F2 + 36, 72, 54, "W3"),
        E("roof_9_0", 24, TERR3, 144, 84, "TPG1"),
        E("roof_10_0", 192, TERR3, 108, 36, "SOL1"),
        E("roof_6_0", 264, TERR3, 84, 84, "MUM1"),
        E("ext_9_0", -84, 0, 84, 138, "TR1"),
        E("ext_16_0", 170, 0, 22, 68, "FIG1")
      ]
    }
  ];

  FS.Templates = { LIST };
})(window);
