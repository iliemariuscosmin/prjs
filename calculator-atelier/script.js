// ---------- Navigare categorii (extensibil pentru viitoare calculatoare) ----------

document.querySelectorAll(".nav-item[data-view]").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".nav-item[data-view]").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    const target = btn.dataset.view;
    document.querySelectorAll(".view").forEach((v) => v.classList.remove("active"));
    document.getElementById("view-" + target).classList.add("active");
  });
});

// ---------- Opțiuni avansate ----------

const advancedToggle = document.getElementById("advancedToggle");
const advancedPanel = document.getElementById("advancedPanel");
advancedToggle.addEventListener("click", () => {
  const isOpen = advancedPanel.hidden === false;
  advancedPanel.hidden = isOpen;
  advancedToggle.classList.toggle("open", !isOpen);
});

// ---------- Calculator adâncime ceas ----------

const inputs = {
  L: document.getElementById("grosimeLemn"),
  M: document.getElementById("grosimeMecanism"),
  A: document.getElementById("lungimeAx"),
  E: document.getElementById("axExterior"),
  joc: document.getElementById("joc"),
};

const resultBody = document.getElementById("resultBody");
const diagramWrap = document.getElementById("diagramWrap");

Object.values(inputs).forEach((el) => el.addEventListener("input", compute));

function fmt(n) {
  return (Math.round(n * 100) / 100).toString().replace(/\.0+$/, "").replace(/(\.\d*?)0+$/, "$1");
}

function compute() {
  const L = parseFloat(inputs.L.value);
  const M = parseFloat(inputs.M.value);
  const A = parseFloat(inputs.A.value);
  const E = parseFloat(inputs.E.value);
  const joc = parseFloat(inputs.joc.value) || 0;

  const allPresent = [L, M, A, E].every((v) => !isNaN(v) && v >= 0);

  if (!allPresent) {
    resultBody.innerHTML = '<div class="placeholder">Completează toate câmpurile pentru a vedea rezultatul.</div>';
    diagramWrap.innerHTML = '<div class="placeholder">Diagrama apare aici după completarea datelor.</div>';
    return;
  }

  // Adâncimea la care trebuie găurit locașul mecanismului (măsurată din spatele lemnului)
  const D = L + E - A + joc;
  const remaining = L - D; // grosimea de lemn rămasă prin care trece doar axul
  const backOffset = D - M; // poziția feței din spate a mecanismului față de spatele lemnului

  let status, statusClass, note;

  if (D < 0) {
    status = "Nu este posibil cu aceste date.";
    statusClass = "bad";
    note = `Chiar și fără nicio găurire suplimentară, axul ar ieși mai mult decât dorești. Ai nevoie de lemn mai gros, un ax mai lung, sau un ax exterior dorit mai mare.`;
  } else if (D > L) {
    status = "Nu este posibil cu aceste date.";
    statusClass = "bad";
    note = `Adâncimea necesară depășește grosimea totală a lemnului (ai găuri lemnul de-a dreptul). Ai nevoie de lemn mai gros, un ax mai scurt, sau un ax exterior dorit mai mic.`;
  } else if (backOffset < 0) {
    status = `Mecanismul iese ${fmt(-backOffset)} mm în spatele lemnului.`;
    statusClass = "warn";
    note = `Locașul găurit (${fmt(D)} mm) e mai puțin adânc decât grosimea mecanismului (${fmt(M)} mm), deci cutiuța nu încape complet — va ieși în spate. E în regulă dacă mecanismul rămâne expus/acoperit ulterior; altfel folosește lemn mai gros sau un ax mai lung.`;
  } else {
    status = "Configurație validă.";
    statusClass = "good";
    note = backOffset > 0
      ? `Mecanismul încape complet în locaș, cu ${fmt(backOffset)} mm distanță față de spatele lemnului.`
      : `Mecanismul încape exact, la fix cu spatele lemnului.`;
  }

  const breakdownHtml = statusClass === "bad" ? "" : `
    <dl class="breakdown">
      <dt>Lemn rămas prin care trece axul</dt><dd>${fmt(remaining)} mm</dd>
      <dt>Poziția mecanismului față de spate</dt><dd>${backOffset >= 0 ? fmt(backOffset) + " mm interior" : fmt(-backOffset) + " mm în afară"}</dd>
      <dt>Ax exterior rezultat</dt><dd>${fmt(A - remaining)} mm</dd>
      ${joc ? `<dt>Joc suplimentar aplicat</dt><dd>${fmt(joc)} mm</dd>` : ""}
    </dl>
  `;

  resultBody.innerHTML = `
    <div class="result-main">
      <span class="value">${statusClass === "bad" ? "—" : fmt(Math.max(D, 0))}</span>
      <span class="unit">mm</span>
    </div>
    <div class="result-label">Adâncime la care trebuie găurit locașul mecanismului (din spatele lemnului)</div>
    <div class="status-banner ${statusClass}">${note}</div>
    ${breakdownHtml}
  `;

  drawDiagram({ L, M, A, E, D, remaining, backOffset });
}

function drawDiagram({ L, M, A, E, D }) {
  const W = 640, H = 230;
  const marginL = 46, marginR = 46;
  const bandY = 84, bandH = 56;

  const leftMost = Math.min(0, D - M);
  const rightMost = Math.max(L, D) + E;
  const span = rightMost - leftMost;

  if (!isFinite(span) || span <= 0) {
    diagramWrap.innerHTML = '<div class="placeholder">Datele introduse nu permit desenarea diagramei.</div>';
    return;
  }

  const scale = (W - marginL - marginR) / span;
  const px = (v) => marginL + (v - leftMost) * scale;

  const cavityStart = Math.max(0, Math.min(D, L));
  const woodStart = Math.max(0, Math.min(D, L));

  let svg = "";

  // contur lemn original (0..L)
  svg += `<rect x="${px(0)}" y="${bandY}" width="${px(L) - px(0)}" height="${bandH}" fill="none" style="stroke:var(--wood-dark)" stroke-dasharray="4 3" stroke-width="1.2" rx="2"></rect>`;

  // cavitate golită (0..min(D,L))
  if (cavityStart > 0) {
    svg += `<rect x="${px(0)}" y="${bandY}" width="${px(cavityStart) - px(0)}" height="${bandH}" style="fill:var(--line);stroke:var(--line-strong)" stroke-dasharray="3 2"></rect>`;
  }

  // lemn solid rămas (min(D,L)..L)
  if (woodStart < L) {
    svg += `<rect x="${px(woodStart)}" y="${bandY}" width="${px(L) - px(woodStart)}" height="${bandH}" style="fill:var(--wood)"></rect>`;
  }

  // ax (de la D până la L+E)
  const shaftY = bandY + bandH / 2 - 4;
  svg += `<rect x="${px(D)}" y="${shaftY}" width="${px(L + E) - px(D)}" height="8" style="fill:var(--shaft)" rx="2"></rect>`;

  // mecanism (D-M .. D)
  const mechY = bandY - 12;
  const mechH = bandH + 24;
  svg += `<rect x="${px(D - M)}" y="${mechY}" width="${px(D) - px(D - M)}" height="${mechH}" style="fill:var(--mechanism);stroke:var(--brass)" stroke-width="1" rx="3"></rect>`;

  // linii ghid spate/față
  svg += guideLine(px(0), "spate", W);
  svg += guideLine(px(L), "față", W);

  // cote
  svg += bracket(px(0), px(D), bandY + bandH + 22, `găurire ${fmt(D)} mm`, "var(--brass)");
  svg += bracket(px(L), px(L + E), bandY + bandH + 22, `${fmt(E)} mm afară`, "var(--brass)");
  svg += bracket(px(0), px(L), bandY + bandH + 54, `lemn ${fmt(L)} mm`, "var(--ink-soft)");

  diagramWrap.innerHTML = `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">${svg}</svg>`;
}

function guideLine(x, label, W) {
  return `
    <line x1="${x}" y1="40" x2="${x}" y2="150" style="stroke:var(--line-strong)" stroke-width="1" stroke-dasharray="2 3"></line>
    <text x="${x}" y="30" text-anchor="middle" font-size="11" style="fill:var(--ink-soft)" font-family="var(--font-mono)">${label}</text>
  `;
}

function bracket(x1, x2, y, label, color) {
  const midX = (x1 + x2) / 2;
  return `
    <line x1="${x1}" y1="${y - 5}" x2="${x1}" y2="${y + 5}" style="stroke:${color}" stroke-width="1.2"></line>
    <line x1="${x2}" y1="${y - 5}" x2="${x2}" y2="${y + 5}" style="stroke:${color}" stroke-width="1.2"></line>
    <line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" style="stroke:${color}" stroke-width="1.2"></line>
    <text x="${midX}" y="${y + 16}" text-anchor="middle" font-size="11.5" style="fill:${color}" font-family="var(--font-mono)" font-weight="600">${label}</text>
  `;
}
