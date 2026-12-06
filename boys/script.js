/* =====================================================================
   Boys' growth calculator: weight-for-age and length/height-for-age
   WHO Child Growth Standards, birth to 5 years. Fully client-side.
   ===================================================================== */

/* ---------- 1. Reference data (WHO) ----------
   Each row is for one completed month. Weight rows are [L, M, S].
   Height tables are published with L = 1, so only [M, S] is stored.
   M = median, S = coefficient of variation, L = skewness (Box-Cox power).
   Weight: WHO weight-for-age boys, 0-60 months (months 44-60 fitted to
           WHO's published -3..+3 SD table; accurate to its 0.1 kg rounding).
   Height: WHO length-for-age boys 0-24 months (measured lying down) and
           height-for-age boys 24-60 months (measured standing). */
const WEIGHT_LMS = [
[0.3487,3.3464,0.14602],[0.2297,4.4709,0.13395],[0.197,5.5675,0.12385],[0.1738,6.3762,0.11727],
[0.1553,7.0023,0.11316],[0.1395,7.5105,0.1108],[0.1257,7.934,0.10958],[0.1134,8.297,0.10902],
[0.1021,8.6151,0.10882],[0.0917,8.9014,0.10881],[0.082,9.1649,0.10891],[0.073,9.4122,0.10906],
[0.0644,9.6479,0.10925],[0.0563,9.8749,0.10949],[0.0487,10.0953,0.10976],[0.0413,10.3108,0.11007],
[0.0343,10.5228,0.11041],[0.0275,10.7319,0.11079],[0.0211,10.9385,0.11119],[0.0148,11.143,0.11164],
[0.0087,11.3462,0.11211],[0.0029,11.5486,0.11261],[-0.0028,11.7504,0.11314],[-0.0083,11.9514,0.11369],
[-0.0137,12.1515,0.11426],[-0.0189,12.3502,0.11485],[-0.024,12.5466,0.11544],[-0.0289,12.7401,0.11604],
[-0.0337,12.9303,0.11664],[-0.0385,13.1169,0.11724],[-0.0431,13.3,0.11784],[-0.0476,13.4798,0.11843],
[-0.052,13.6567,0.11902],[-0.0564,13.8309,0.1196],[-0.0606,14.0031,0.12017],[-0.0648,14.1736,0.12073],
[-0.0689,14.3429,0.12128],[-0.0729,14.5113,0.12182],[-0.0769,14.6791,0.12234],[-0.0808,14.8466,0.12286],
[-0.0846,15.014,0.12337],[-0.0883,15.1813,0.12386],[-0.092,15.3486,0.12434],[-0.0957,15.5158,0.12481],
[-0.0859,15.6691,0.12587],[-0.0907,15.8519,0.12632],[-0.0954,16.0151,0.12682],[-0.1002,16.1781,0.12731],
[-0.1049,16.334,0.12835],[-0.1096,16.4967,0.12882],[-0.1144,16.676,0.1295],[-0.1191,16.8413,0.12964],
[-0.1239,17.0203,0.1303],[-0.1286,17.1826,0.13071],[-0.1334,17.3372,0.13165],[-0.1381,17.4992,0.13205],
[-0.1428,17.6777,0.13264],[-0.1476,17.8152,0.13332],[-0.1523,17.9934,0.13388],[-0.1571,18.1915,0.13427],
[-0.1618,18.345,0.13511]
];

const LENGTH_MS = [   // months 0..24, lying down
[49.8842,0.03795],[54.7244,0.03557],[58.4249,0.03424],[61.4292,0.03328],[63.8860,0.03257],
[65.9026,0.03204],[67.6236,0.03165],[69.1645,0.03139],[70.5994,0.03124],[71.9687,0.03117],
[73.2812,0.03118],[74.5388,0.03125],[75.7488,0.03137],[76.9186,0.03154],[78.0497,0.03174],
[79.1458,0.03197],[80.2113,0.03222],[81.2487,0.03250],[82.2587,0.03279],[83.2418,0.03310],
[84.1996,0.03342],[85.1348,0.03376],[86.0477,0.03410],[86.9410,0.03445],[87.8161,0.03479]
];
const HEIGHT_MS = [   // months 24..60, standing
[87.1161,0.03507],[87.9720,0.03542],[88.8065,0.03576],[89.6197,0.03610],[90.4120,0.03642],
[91.1828,0.03674],[91.9327,0.03704],[92.6631,0.03733],[93.3753,0.03761],[94.0711,0.03787],
[94.7532,0.03812],[95.4236,0.03836],[96.0835,0.03858],[96.7337,0.03879],[97.3749,0.03900],
[98.0073,0.03919],[98.6310,0.03937],[99.2459,0.03954],[99.8515,0.03971],[100.4485,0.03986],
[101.0374,0.04002],[101.6186,0.04016],[102.1933,0.04031],[102.7625,0.04045],[103.3273,0.04059],
[103.8886,0.04073],[104.4473,0.04086],[105.0041,0.04100],[105.5596,0.04113],[106.1138,0.04126],
[106.6668,0.04139],[107.2188,0.04152],[107.7697,0.04165],[108.3198,0.04177],[108.8689,0.04190],
[109.4170,0.04202],[109.9638,0.04214]
];
const MAX_MONTHS = 60, DAYS_PER_MONTH = 30.4375;
const SWITCH_MONTH = 24;   // WHO switches from length (lying) to height (standing) here
const POSTURE_OFFSET = 0.7; // cm: standing height reads this much less than lying length

/* ---------- 2. Maths helpers ---------- */
const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);
const lerp = (a, b, f) => a.map((v, k) => v + (b[k] - v) * f);

/** Interpolated [L, M, S] for weight at a fractional age in months. */
function weightLMS(age) {
  const a = clamp(age, 0, MAX_MONTHS), i = Math.min(Math.floor(a), MAX_MONTHS - 1);
  return lerp(WEIGHT_LMS[i], WEIGHT_LMS[i + 1], a - i);
}
/** Interpolated [L, M, S] for length (under 24 months) or height (24 months and over). */
function heightLMS(age) {
  const a = clamp(age, 0, MAX_MONTHS), withL = ([M, S]) => [1, M, S];
  if (a < SWITCH_MONTH) {
    const i = Math.floor(a);
    return lerp(withL(LENGTH_MS[i]), withL(LENGTH_MS[i + 1]), a - i);
  }
  const j = Math.min(Math.floor(a) - SWITCH_MONTH, HEIGHT_MS.length - 2);
  return lerp(withL(HEIGHT_MS[j]), withL(HEIGHT_MS[j + 1]), a - SWITCH_MONTH - j);
}

/** Value (kg or cm) that corresponds to a Z-score at an age. */
function valueForZ(z, [L, M, S]) {
  return L === 0 ? M * Math.exp(S * z) : M * Math.pow(1 + L * S * z, 1 / L);
}
/** Z-score for a value. adjustTails applies WHO's correction beyond ±3 SD (weight only). */
function zScore(v, lms, adjustTails) {
  const [L, M, S] = lms;
  let z = L === 0 ? Math.log(v / M) / S : (Math.pow(v / M, L) - 1) / (L * S);
  if (adjustTails && z > 3) {
    const sd3 = valueForZ(3, lms); z = 3 + (v - sd3) / (sd3 - valueForZ(2, lms));
  } else if (adjustTails && z < -3) {
    const sd3 = valueForZ(-3, lms); z = -3 + (v - sd3) / (valueForZ(-2, lms) - sd3);
  }
  return z;
}
/** Standard normal CDF as a percentile (0-100). */
function percentile(z) {
  const t = 1 / (1 + 0.2316419 * Math.abs(z)), d = 0.3989423 * Math.exp(-z * z / 2);
  const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return (z > 0 ? 1 - p : p) * 100;
}

/* ---------- 3. Dates ---------- */
function computeAge(dob, on) {
  let y = on.getFullYear() - dob.getFullYear(), m = on.getMonth() - dob.getMonth(), d = on.getDate() - dob.getDate();
  if (d < 0) { m--; d += new Date(on.getFullYear(), on.getMonth(), 0).getDate(); }
  if (m < 0) { y--; m += 12; }
  return { y, m, d, totalMonths: (on - dob) / 86400000 / DAYS_PER_MONTH };
}
function parseDate(s) { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); }
function todayISO() {
  const t = new Date();
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`;
}

/* ---------- 4. What each chart measures ----------
   One config object per tab keeps the rendering code shared. */
const METRICS = {
  weight: {
    tab: "Weight-for-age", noun: "weight", unit: "kg", decimals: 2, lms: weightLMS, adjustTails: true,
    y: { min: 0, max: 30, step: 2 }, band: [-2, 2], bandText: "−2 to +2 SD",
    classify(z) {
      if (z < -3) return { cls: "alert", label: "Severely underweight", note: "Below −3 SD. Please have a health professional review this soon." };
      if (z < -2) return { cls: "warn", label: "Underweight", note: "Between −3 and −2 SD. Worth discussing with a doctor or health worker." };
      if (z <= 2) return { cls: "ok", label: "Within the normal range", note: "Between −2 and +2 SD, the range expected for most healthy boys of this age." };
      return { cls: "warn", label: "Above the normal range", note: "Above +2 SD. Weight-for-age is not a reliable overweight measure; a health professional should check weight-for-length/height and the growth trend." };
    }
  },
  height: {
    tab: "Height-for-age", noun: "height", unit: "cm", decimals: 1, lms: heightLMS, adjustTails: false,
    y: { min: 40, max: 130, step: 10 }, band: [-2, 3], bandText: "−2 to +3 SD",
    classify(z) {
      if (z < -3) return { cls: "alert", label: "Severely stunted", note: "Below −3 SD: very short for age. Please have a health professional review growth and nutrition." };
      if (z < -2) return { cls: "warn", label: "Stunted (short for age)", note: "Between −3 and −2 SD. Worth discussing with a doctor or health worker." };
      if (z <= 3) return { cls: "ok", label: "Within the normal range", note: "Between −2 and +3 SD, the range WHO treats as normal for height-for-age." };
      return { cls: "warn", label: "Very tall for age", note: "Above +3 SD. Usually not a concern on its own, but mention it to a doctor if growth has sped up suddenly." };
    }
  }
};

/* ---------- 5. State and DOM ---------- */
const $ = id => document.getElementById(id);
const form = $("calc-form"), errorEl = $("error");
const canvas = $("chart"), ctx = canvas.getContext("2d");
const tabs = [...document.querySelectorAll(".tab")];
const state = { active: "weight", age: null, values: { weight: null, height: null }, heightNote: "" };

function showError(msg) { errorEl.textContent = msg; errorEl.hidden = !msg; }

/* ---------- 6. Form submit: validate, store, render ---------- */
form.addEventListener("submit", e => {
  e.preventDefault(); showError("");
  if (!$("dob").value) return showError("Enter the child's date of birth.");
  const dob = parseDate($("dob").value), on = parseDate($("measured").value || todayISO());
  if (dob > new Date()) return showError("The date of birth can't be in the future.");
  if (on < dob) return showError("The measurement date can't be before the date of birth.");
  const age = computeAge(dob, on);
  if (age.totalMonths > MAX_MONTHS) return showError("These charts cover birth to 5 years (60 months). The child is older than that on the chosen date.");

  // Optional weight
  let weight = null;
  if ($("weight").value.trim() !== "") {
    weight = parseFloat($("weight").value);
    if (!(weight >= 0.5 && weight <= 40)) return showError("Enter a weight between 0.5 and 40 kg.");
  }
  // Optional height, adjusted to the table's measuring convention (lying <24 m, standing >=24 m)
  let height = null, note = "";
  if ($("height").value.trim() !== "") {
    height = parseFloat($("height").value);
    if (!(height >= 35 && height <= 140)) return showError("Enter a height between 35 and 140 cm.");
    const posture = $("posture").value, tableLying = age.totalMonths < SWITCH_MONTH;
    if (posture === "standing" && tableLying) { height += POSTURE_OFFSET; note = ` Measured standing, so ${POSTURE_OFFSET} cm was added to match WHO's lying-length table.`; }
    if (posture === "lying" && !tableLying) { height -= POSTURE_OFFSET; note = ` Measured lying down, so ${POSTURE_OFFSET} cm was subtracted to match WHO's standing-height table.`; }
  }
  Object.assign(state, { age, values: { weight, height }, heightNote: note });
  render();
});

form.addEventListener("reset", () => {
  showError("");
  Object.assign(state, { age: null, values: { weight: null, height: null }, heightNote: "" });
  setTimeout(() => { $("measured").value = todayISO(); }, 0);
  render();
});

/* ---------- 7. Tabs (click + arrow keys) ---------- */
function selectTab(key, focus) {
  state.active = key; render();
  if (focus) tabs.find(t => t.dataset.metric === key).focus();
}
tabs.forEach(t => t.addEventListener("click", () => selectTab(t.dataset.metric)));
$("tablist").addEventListener("keydown", e => {
  if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
  const i = tabs.findIndex(t => t.dataset.metric === state.active);
  selectTab(tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length].dataset.metric, true);
});

/* ---------- 8. Render the active tab ---------- */
function render() {
  const M = METRICS[state.active];
  tabs.forEach(t => {
    const on = t.dataset.metric === state.active;
    t.setAttribute("aria-selected", on); t.tabIndex = on ? 0 : -1;
  });
  $("chart-title").textContent = `${M.tab} chart (boys, 0–5 years)`;
  $("chart").setAttribute("aria-label", `${M.tab} chart for boys, Z-score curves from -3 to +3`);
  $("band-text").textContent = M.bandText;
  $("posture-note").hidden = state.active !== "height";

  const a = state.age;
  $("empty").hidden = !!a; $("output").hidden = !a; $("table-wrap").hidden = !a;
  if (!a) return drawChart();

  const lms = M.lms(a.totalMonths), f = v => v.toFixed(M.decimals), val = state.values[state.active];
  $("age-text").textContent = `Age: ${a.y} y ${a.m} m ${a.d} d (${a.totalMonths.toFixed(1)} months)`;
  $("table-title").textContent = `Expected ${M.noun} at this age (${M.unit})`;
  $("ref-row").innerHTML = [-3, -2, 0, 2, 3].map(z => `<td>${f(valueForZ(z, lms))}</td>`).join("");

  const verdict = $("verdict"), detail = $("detail"), lo = valueForZ(M.band[0], lms), hi = valueForZ(M.band[1], lms);
  if (val === null) {
    verdict.className = "verdict";
    verdict.textContent = `Median ${M.noun} ${f(lms[1])} ${M.unit}`;
    detail.textContent = `At this age, ${lo.toFixed(1)}–${hi.toFixed(1)} ${M.unit} is the normal range (${M.bandText}). Add a ${M.noun} to get a Z-score.`;
  } else {
    const z = zScore(val, lms, M.adjustTails), pct = percentile(z), c = M.classify(z);
    const pctText = pct > 99.9 ? "above the 99.9th" : pct < 0.1 ? "below the 0.1st" : `about the ${pct.toFixed(1)}th`;
    verdict.className = "verdict " + c.cls;
    verdict.textContent = `${c.label} · Z = ${z.toFixed(2)}`;
    detail.textContent = `${f(val)} ${M.unit} is ${pctText} percentile for boys of this age (median ${f(lms[1])} ${M.unit}). ${c.note}` + (state.active === "height" ? state.heightNote : "");
  }
  drawChart();
}

/* ---------- 9. Chart (canvas) ---------- */
const CURVES = [
  { z: -3, color: "#b3261e", w: 1.2 }, { z: -2, color: "#b36b00", w: 1.4 }, { z: 0, color: "#0f7b6c", w: 2.2 },
  { z: 2, color: "#b36b00", w: 1.4 }, { z: 3, color: "#b3261e", w: 1.2 }
];

function drawChart() {
  const M = METRICS[state.active], { min, max, step } = M.y;
  const dpr = window.devicePixelRatio || 1, W = canvas.clientWidth, H = canvas.clientHeight;
  canvas.width = W * dpr; canvas.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);

  const css = getComputedStyle(document.documentElement);
  const muted = css.getPropertyValue("--muted").trim(), line = css.getPropertyValue("--line").trim();
  const pad = { l: 44, r: 12, t: 12, b: 30 };
  const X = m => pad.l + (m / MAX_MONTHS) * (W - pad.l - pad.r);
  const Y = v => H - pad.b - ((clamp(v, min, max) - min) / (max - min)) * (H - pad.t - pad.b);
  const path = z => { for (let m = 0; m <= MAX_MONTHS; m++) ctx[m ? "lineTo" : "moveTo"](X(m), Y(valueForZ(z, M.lms(m)))); };

  // Grid and axis labels
  ctx.font = "12px system-ui, sans-serif"; ctx.fillStyle = muted; ctx.strokeStyle = line; ctx.lineWidth = 1; ctx.textAlign = "right";
  for (let v = min; v <= max; v += step) {
    ctx.beginPath(); ctx.moveTo(pad.l, Y(v)); ctx.lineTo(W - pad.r, Y(v)); ctx.stroke();
    ctx.fillText(v, pad.l - 6, Y(v) + 4);
  }
  ctx.textAlign = "center";
  for (let yr = 0; yr <= 5; yr++) {
    ctx.beginPath(); ctx.moveTo(X(yr * 12), pad.t); ctx.lineTo(X(yr * 12), H - pad.b); ctx.stroke();
    ctx.fillText(yr === 0 ? "Birth" : `${yr} y`, X(yr * 12), H - 10);
  }
  ctx.save(); ctx.translate(11, H / 2); ctx.rotate(-Math.PI / 2); ctx.fillText(M.unit, 0, 0); ctx.restore();

  // Shaded normal band
  ctx.beginPath(); path(M.band[1]);
  for (let m = MAX_MONTHS; m >= 0; m--) ctx.lineTo(X(m), Y(valueForZ(M.band[0], M.lms(m))));
  ctx.closePath(); ctx.fillStyle = "rgba(15,123,108,0.12)"; ctx.fill();

  // SD curves with labels at the right edge
  CURVES.forEach(c => {
    ctx.beginPath(); ctx.strokeStyle = c.color; ctx.lineWidth = c.w; path(c.z); ctx.stroke();
    ctx.fillStyle = c.color; ctx.textAlign = "left";
    ctx.fillText(c.z > 0 ? "+" + c.z : c.z === 0 ? "0" : "−" + Math.abs(c.z), W - pad.r - 22, Y(valueForZ(c.z, M.lms(MAX_MONTHS))) - 4);
  });

  // The child's age line and measurement
  if (state.age) {
    const px = X(state.age.totalMonths), v = state.values[state.active];
    ctx.strokeStyle = muted; ctx.setLineDash([4, 4]); ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(px, pad.t); ctx.lineTo(px, H - pad.b); ctx.stroke(); ctx.setLineDash([]);
    if (v !== null) {
      ctx.beginPath(); ctx.arc(px, Y(v), 7, 0, 7); ctx.fillStyle = "#fff"; ctx.fill();
      ctx.beginPath(); ctx.arc(px, Y(v), 5, 0, 7); ctx.fillStyle = "#14222b"; ctx.fill();
    }
  }
}

/* ---------- 10. Start-up ---------- */
$("measured").value = todayISO();
$("dob").max = todayISO();
window.addEventListener("resize", drawChart);
window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", drawChart);
render();
