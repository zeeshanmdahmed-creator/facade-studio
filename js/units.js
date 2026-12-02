/**
 * units.js — Feet-Inches Unit Helpers & Snapping Math
 * All internal architectural coordinates are stored in INCHES (1 ft = 12 in).
 */
(function (global) {
  const FS = (global.FacadeStudio = global.FacadeStudio || {});

  function formatFeetInches(totalInches, compact) {
    if (typeof totalInches !== "number" || isNaN(totalInches)) return "0' 0\"";
    const sign = totalInches < 0 ? "-" : "";
    const abs = Math.round(Math.abs(totalInches) * 10) / 10;
    let ft = Math.floor(abs / 12);
    let inch = Math.round((abs - ft * 12) * 10) / 10;
    if (inch >= 12) {
      ft += 1;
      inch = 0;
    }
    const inchStr = Number.isInteger(inch) ? String(inch) : inch.toFixed(1);
    if (compact) return inch === 0 ? `${sign}${ft}'` : `${sign}${ft}'${inchStr}"`;
    return `${sign}${ft}' ${inchStr}"`;
  }

  function parseFeetInches(str, fallbackInches) {
    if (typeof str === "number" && !isNaN(str)) return str;
    if (!str || typeof str !== "string") return fallbackInches || 0;
    const clean = str.trim().toLowerCase().replace(/[′’]/g, "'").replace(/[″”]/g, '"');
    if (!clean) return fallbackInches || 0;
    const neg = clean.startsWith("-") ? -1 : 1;
    const body = clean.replace(/^[+-]/, "").trim();

    const ftMatch = body.match(/^(\d+(?:\.\d+)?)\s*(?:'|ft)\s*(?:(\d+(?:\.\d+)?)\s*(?:"|in)?)?$/);
    if (ftMatch) return neg * ((parseFloat(ftMatch[1]) || 0) * 12 + (parseFloat(ftMatch[2]) || 0));

    const inMatch = body.match(/^(\d+(?:\.\d+)?)\s*(?:"|in)$/);
    if (inMatch) return neg * (parseFloat(inMatch[1]) || 0);

    const twoNum = body.match(/^(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)$/);
    if (twoNum) return neg * (parseFloat(twoNum[1]) * 12 + parseFloat(twoNum[2]));

    const plain = parseFloat(body);
    if (!isNaN(plain)) return neg * plain * 12;
    return fallbackInches || 0;
  }

  function snapValue(valInches, snapInches) {
    if (!snapInches || snapInches <= 0) return Math.round(valInches * 2) / 2;
    return Math.round(valInches / snapInches) * snapInches;
  }

  function sqInToSqFt(sqInches) {
    return Math.round((sqInches / 144) * 10) / 10;
  }

  FS.Units = { formatFeetInches, parseFeetInches, snapValue, sqInToSqFt };
})(window);
