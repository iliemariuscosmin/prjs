// ---------- Calculator volum rășină ----------
// Reutilizează fmt(), bracket() din script.js (aceeași pagină, același scope global).

const UNIT_TO_MM = { mm: 1, cm: 10, m: 1000, inch: 25.4, ft: 304.8 };
const MARJA_IMPLICITA = { dreptunghi: 10, river: 20 };

let rasinaMode = "dreptunghi";
let riverRowCount = 0;

const rInputs = {
  unit: document.getElementById("unitateDimensiuni"),
  L: document.getElementById("rasinaLungime"),
  W: document.getElementById("rasinaLatime"),
  H: document.getElementById("rasinaInaltime"),
  ratio: document.getElementById("rasinaRaport"),
  customA: document.getElementById("raportCustomA"),
  customB: document.getElementById("raportCustomB"),
  marja: document.getElementById("rasinaMarja"),
  limitaStrat: document.getElementById("rasinaLimitaStrat"),
};

const raportCustomWrap = document.getElementById("raportCustomWrap");
const rasinaResultBody = document.getElementById("rasinaResultBody");
const rasinaDiagramWrap = document.getElementById("rasinaDiagramWrap");
const unitLabelEls = document.querySelectorAll("#view-volum-rasina [data-unit-label]");

const latimeSimplaWrap = document.getElementById("latimeSimplaWrap");
const latimiRiverWrap = document.getElementById("latimiRiverWrap");
const latimiRiverRows = document.getElementById("latimiRiverRows");
const adaugaLatimeBtn = document.getElementById("adaugaLatime");

function syncUnitLabels() {
  const u = rInputs.unit.value;
  unitLabelEls.forEach((el) => (el.textContent = u));
  document.querySelectorAll("#latimiRiverRows .unit").forEach((el) => (el.textContent = u));
}
rInputs.unit.addEventListener("change", () => { syncUnitLabels(); computeResin(); });

rInputs.ratio.addEventListener("change", () => {
  raportCustomWrap.hidden = rInputs.ratio.value !== "custom";
  computeResin();
});

[rInputs.L, rInputs.W, rInputs.H, rInputs.customA, rInputs.customB, rInputs.marja, rInputs.limitaStrat]
  .forEach((el) => el.addEventListener("input", computeResin));

const rasinaAdvancedToggle = document.getElementById("rasinaAdvancedToggle");
const rasinaAdvancedPanel = document.getElementById("rasinaAdvancedPanel");
rasinaAdvancedToggle.addEventListener("click", () => {
  const isOpen = rasinaAdvancedPanel.hidden === false;
  rasinaAdvancedPanel.hidden = isOpen;
  rasinaAdvancedToggle.classList.toggle("open", !isOpen);
});

// ---------- Mod: dreptunghi vs river table ----------

document.querySelectorAll("#rasinaModeToggle .mode-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    rasinaMode = btn.dataset.mode;
    document.querySelectorAll("#rasinaModeToggle .mode-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    latimeSimplaWrap.hidden = rasinaMode !== "dreptunghi";
    latimiRiverWrap.hidden = rasinaMode !== "river";
    rInputs.marja.value = MARJA_IMPLICITA[rasinaMode];
    computeResin();
  });
});

// ---------- Rânduri dinamice de lățime (river table) ----------

function addRiverRow() {
  riverRowCount++;
  const row = document.createElement("div");
  row.className = "river-row";
  row.innerHTML = `
    <div class="input-unit">
      <input type="number" min="0" step="0.1" placeholder="ex: 18" inputmode="decimal" class="river-width-input">
      <span class="unit">${rInputs.unit.value}</span>
    </div>
    <button type="button" class="remove-measurement" title="Șterge măsurătoarea">×</button>
  `;
  latimiRiverRows.appendChild(row);
  row.querySelector(".river-width-input").addEventListener("input", computeResin);
  row.querySelector(".remove-measurement").addEventListener("click", () => {
    row.remove();
    updateRemoveButtons();
    computeResin();
  });
  updateRemoveButtons();
}

function updateRemoveButtons() {
  const rows = latimiRiverRows.querySelectorAll(".river-row");
  const disable = rows.length <= 2;
  rows.forEach((r) => (r.querySelector(".remove-measurement").disabled = disable));
}

adaugaLatimeBtn.addEventListener("click", () => { addRiverRow(); computeResin(); });

addRiverRow();
addRiverRow();
syncUnitLabels();

function getRiverWidths() {
  return [...latimiRiverRows.querySelectorAll(".river-width-input")]
    .map((el) => parseFloat(el.value))
    .filter((v) => !isNaN(v) && v > 0);
}

// ---------- Calcul ----------

function getRatioParts() {
  if (rInputs.ratio.value === "custom") {
    return [parseFloat(rInputs.customA.value), parseFloat(rInputs.customB.value)];
  }
  return rInputs.ratio.value.split(":").map(Number);
}

function computeResin() {
  const unit = rInputs.unit.value;
  const toMM = UNIT_TO_MM[unit];
  const L = parseFloat(rInputs.L.value);
  const H = parseFloat(rInputs.H.value);
  const marja = parseFloat(rInputs.marja.value) || 0;
  const limitaStrat = parseFloat(rInputs.limitaStrat.value) || 6;
  const [pA, pB] = getRatioParts();

  let W, riverWidths = [];
  if (rasinaMode === "river") {
    riverWidths = getRiverWidths();
    W = riverWidths.length ? riverWidths.reduce((a, b) => a + b, 0) / riverWidths.length : NaN;
  } else {
    W = parseFloat(rInputs.W.value);
  }

  const validBase = !isNaN(L) && L > 0 && !isNaN(W) && W > 0 && !isNaN(H) && H > 0
    && !isNaN(pA) && !isNaN(pB) && pA > 0 && pB > 0;
  const validRiver = rasinaMode !== "river" || riverWidths.length >= 2;

  if (!validBase || !validRiver) {
    rasinaResultBody.innerHTML = '<div class="placeholder">Completează toate câmpurile pentru a vedea rezultatul.</div>';
    rasinaDiagramWrap.innerHTML = '<div class="placeholder">Diagrama apare aici după completarea datelor.</div>';
    return;
  }

  const Lmm = L * toMM, Wmm = W * toMM, Hmm = H * toMM;
  const mL = (Lmm * Wmm * Hmm) / 1000; // 1000 mm³ = 1 cm³ = 1 mL
  const liters = mL / 1000;
  const flOz = mL / 29.5735;
  const usGal = mL / 3785.411784;

  const totalParts = pA + pB;
  const resinMl = mL * (pA / totalParts);
  const hardenerMl = mL * (pB / totalParts);
  const mlWithMarja = mL * (1 + marja / 100);

  const layers = Math.ceil(Hmm / limitaStrat);
  const layerHeight = Hmm / layers;

  let statusClass, note;
  if (Hmm <= limitaStrat) {
    statusClass = "good";
    note = `Adâncimea de ${fmt(H)} ${unit} se toarnă într-o singură trecere (sub limita de ${fmt(limitaStrat)} mm/strat setată la opțiuni avansate).`;
  } else {
    statusClass = "warn";
    note = `Adâncimea de ${fmt(H)} ${unit} depășește limita de ${fmt(limitaStrat)} mm/strat — toarnă în ${layers} straturi de câte ~${fmt(layerHeight)} mm, lăsând fiecare strat să gelifice înainte de următorul.`;
  }

  const primaryMl = mL < 1000;
  const latimeRow = rasinaMode === "river"
    ? `<dt>Lățime medie (${riverWidths.length} măsurători)</dt><dd>${fmt(W)} ${unit}</dd>`
    : "";

  rasinaResultBody.innerHTML = `
    <div class="result-main">
      <span class="value">${primaryMl ? fmt(mL) : fmt(liters)}</span>
      <span class="unit">${primaryMl ? "mL" : "L"}</span>
    </div>
    <div class="result-label">Volum total amestec (rășină + întăritor) pentru turnare</div>
    <div class="status-banner ${statusClass}">${note}</div>
    <dl class="breakdown">
      ${latimeRow}
      <dt>Volum total</dt><dd>${fmt(mL)} mL · ${fmt(liters)} L</dd>
      <dt>Echivalent imperial</dt><dd>${fmt(flOz)} fl oz · ${fmt(usGal)} gal US</dd>
      <dt>Rășină necesară</dt><dd>${fmt(resinMl)} mL</dd>
      <dt>Întăritor necesar</dt><dd>${fmt(hardenerMl)} mL</dd>
      <dt>Recomandat de cumpărat (+${fmt(marja)}%)</dt><dd>${fmt(mlWithMarja)} mL</dd>
    </dl>
  `;

  if (rasinaMode === "river") {
    drawRiverDiagram({ L, H, unit, pA, pB, resinMl, hardenerMl, widths: riverWidths });
  } else {
    drawResinDiagram({ L, W, H, unit, pA, pB, resinMl, hardenerMl });
  }
}

// ---------- Diagramă: formă dreptunghiulară (cutie izometrică) ----------

function drawResinDiagram({ L, W, H, unit, pA, pB, resinMl, hardenerMl }) {
  const VW = 640, VH = 320;

  const FBL = { x: 150, y: 210 };
  const FBR = { x: 340, y: 210 };
  const FTL = { x: 150, y: 110 };
  const FTR = { x: 340, y: 110 };
  const D = { x: 85, y: -55 };
  const TBL = { x: FTL.x + D.x, y: FTL.y + D.y };
  const TBR = { x: FTR.x + D.x, y: FTR.y + D.y };
  const BBR = { x: FBR.x + D.x, y: FBR.y + D.y };

  const pt = (p) => `${p.x},${p.y}`;

  let svg = "";

  svg += `<polygon points="${pt(FTL)} ${pt(FTR)} ${pt(TBR)} ${pt(TBL)}" style="fill:var(--resin);stroke:var(--resin-dark)" fill-opacity="0.4" stroke-width="1"></polygon>`;
  svg += `<polygon points="${pt(FTR)} ${pt(FBR)} ${pt(BBR)} ${pt(TBR)}" style="fill:var(--resin);stroke:var(--resin-dark)" fill-opacity="0.7" stroke-width="1"></polygon>`;
  svg += `<polygon points="${pt(FTL)} ${pt(FTR)} ${pt(FBR)} ${pt(FBL)}" style="fill:var(--resin);stroke:var(--resin-dark)" fill-opacity="0.9" stroke-width="1"></polygon>`;

  svg += bracket(FBL.x, FBR.x, FBL.y + 24, `L ${fmt(L)} ${unit}`, "var(--ink-soft)");

  const hx = FTL.x - 16;
  svg += `
    <line x1="${hx}" y1="${FTL.y}" x2="${hx}" y2="${FBL.y}" style="stroke:var(--ink-soft)" stroke-width="1.2"></line>
    <line x1="${hx - 4}" y1="${FTL.y}" x2="${hx + 4}" y2="${FTL.y}" style="stroke:var(--ink-soft)" stroke-width="1.2"></line>
    <line x1="${hx - 4}" y1="${FBL.y}" x2="${hx + 4}" y2="${FBL.y}" style="stroke:var(--ink-soft)" stroke-width="1.2"></line>
    <text x="${hx - 8}" y="${(FTL.y + FBL.y) / 2}" text-anchor="end" dominant-baseline="middle" font-size="11.5" font-weight="600" font-family="var(--font-mono)" style="fill:var(--ink-soft)">H ${fmt(H)} ${unit}</text>
  `;

  const wMidX = (FTR.x + TBR.x) / 2;
  const wMidY = (FTR.y + TBR.y) / 2;
  svg += `
    <line x1="${FTR.x}" y1="${FTR.y}" x2="${TBR.x}" y2="${TBR.y}" style="stroke:var(--line-strong)" stroke-width="1" stroke-dasharray="2 3"></line>
    <text x="${wMidX + 10}" y="${wMidY - 6}" text-anchor="start" font-size="11.5" font-weight="600" font-family="var(--font-mono)" style="fill:var(--ink-soft)">W ${fmt(W)} ${unit}</text>
  `;

  svg += drawRatioBar({ pA, pB, resinMl, hardenerMl, x: 150, y: 284, w: 275, h: 24 });

  rasinaDiagramWrap.innerHTML = `<svg viewBox="0 0 ${VW} ${VH}" xmlns="http://www.w3.org/2000/svg">${svg}</svg>`;
}

// ---------- Diagramă: river table (vedere de sus, canal neregulat) ----------

function drawRiverDiagram({ L, H, unit, pA, pB, resinMl, hardenerMl, widths }) {
  const VW = 640, VH = 320;
  const marginL = 60, marginR = 60;
  const boardX0 = marginL, boardX1 = VW - marginR;
  const boardY0 = 60, boardY1 = 190;
  const midY = (boardY0 + boardY1) / 2;
  const maxGapPx = 55;
  const maxWidth = Math.max(...widths);

  const n = widths.length;
  const xAt = (i) => boardX0 + (i / (n - 1)) * (boardX1 - boardX0);
  const halfAt = (w) => (w / maxWidth) * maxGapPx;

  const upperPts = widths.map((w, i) => `${xAt(i)},${midY - halfAt(w)}`);
  const lowerPts = widths.map((w, i) => `${xAt(i)},${midY + halfAt(w)}`).reverse();

  let svg = "";

  // lemn (fundal)
  svg += `<rect x="${boardX0}" y="${boardY0}" width="${boardX1 - boardX0}" height="${boardY1 - boardY0}" style="fill:var(--wood)" fill-opacity="0.75" rx="3"></rect>`;

  // canalul de rășină, tăiat din lemn
  svg += `<polygon points="${upperPts.join(" ")} ${lowerPts.join(" ")}" style="fill:var(--resin);stroke:var(--resin-dark)" stroke-width="1.2"></polygon>`;

  // ghidaje + etichete pentru fiecare măsurătoare
  widths.forEach((w, i) => {
    const x = xAt(i);
    svg += `<line x1="${x}" y1="${boardY0 - 8}" x2="${x}" y2="${boardY1 + 8}" style="stroke:var(--line-strong)" stroke-width="1" stroke-dasharray="2 3"></line>`;
    svg += `<text x="${x}" y="${boardY0 - 14}" text-anchor="middle" font-size="10.5" font-weight="600" font-family="var(--font-mono)" style="fill:var(--ink-soft)">${fmt(w)}</text>`;
  });

  // cotă lungime
  svg += bracket(boardX0, boardX1, boardY1 + 26, `L ${fmt(L)} ${unit} · adâncime ${fmt(H)} ${unit}`, "var(--ink-soft)");

  svg += drawRatioBar({ pA, pB, resinMl, hardenerMl, x: boardX0, y: 260, w: boardX1 - boardX0, h: 22 });

  rasinaDiagramWrap.innerHTML = `<svg viewBox="0 0 ${VW} ${VH}" xmlns="http://www.w3.org/2000/svg">${svg}</svg>`;
}

// ---------- Bară proporție rășină : întăritor (comună ambelor diagrame) ----------

function drawRatioBar({ pA, pB, resinMl, hardenerMl, x, y, w, h }) {
  const totalMl = resinMl + hardenerMl;
  const resinW = w * (resinMl / totalMl);
  const hardenerW = w - resinW;
  return `
    <rect x="${x}" y="${y}" width="${resinW}" height="${h}" style="fill:var(--resin)" rx="3"></rect>
    <rect x="${x + resinW}" y="${y}" width="${hardenerW}" height="${h}" style="fill:var(--hardener)" rx="3"></rect>
    <text x="${x}" y="${y - 8}" text-anchor="start" font-size="11.5" font-weight="600" font-family="var(--font-mono)" style="fill:var(--resin-dark)">rășină ${fmt(pA)} · ${fmt(resinMl)} mL</text>
    <text x="${x + w}" y="${y - 8}" text-anchor="end" font-size="11.5" font-weight="600" font-family="var(--font-mono)" style="fill:var(--hardener)">întăritor ${fmt(pB)} · ${fmt(hardenerMl)} mL</text>
  `;
}
