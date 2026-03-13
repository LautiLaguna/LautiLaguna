const form = document.getElementById("pc-form");
const result = document.getElementById("result");

const CATALOG_URL = "https://lagustore.com.ar/catalogo.json";
let catalog = [];

const appDemand = {
  chrome: { ram: 2, cpu: 0, gpu: 0 },
  office: { ram: 1, cpu: 0, gpu: 0 },
  vscode: { ram: 2, cpu: 1, gpu: 0 },
  premiere: { ram: 6, cpu: 2, gpu: 2 },
  photoshop: { ram: 4, cpu: 1, gpu: 1 },
  blender: { ram: 8, cpu: 2, gpu: 3 },
  obs: { ram: 2, cpu: 2, gpu: 1 },
  discord: { ram: 1, cpu: 0, gpu: 0 },
  autocad: { ram: 6, cpu: 2, gpu: 2 }
};

function fmtUSD(value) {
  return `USD ${Number(value || 0).toFixed(2)}`;
}

function tierFromBudget(budget) {
  if (budget < 700) return "entrada";
  if (budget < 1200) return "media";
  if (budget < 1900) return "alta";
  return "entusiasta";
}

function normalizeCategory(category) {
  const value = String(category || "").toLowerCase();
  if (value.includes("proces")) return "cpu";
  if (value.includes("mother")) return "mother";
  if (value.includes("placas-de-video") || value.includes("video")) return "gpu";
  if (value.includes("ram")) return "ram";
  if (value.includes("ssd")) return "ssd";
  if (value.includes("fuente")) return "psu";
  if (value.includes("gabinete")) return "case";
  return "other";
}

function numericPrice(item) {
  return Number(item?.precio_final || 0);
}

function hasAny(text, patterns) {
  return patterns.some((p) => p.test(text));
}

function filterByCategory(category) {
  return catalog
    .filter((p) => normalizeCategory(p.categoria) === category && numericPrice(p) > 0)
    .sort((a, b) => numericPrice(a) - numericPrice(b));
}

function appLoad(selectedApps) {
  return selectedApps.reduce(
    (acc, app) => {
      const req = appDemand[app] || { ram: 0, cpu: 0, gpu: 0 };
      return { ram: acc.ram + req.ram, cpu: acc.cpu + req.cpu, gpu: acc.gpu + req.gpu };
    },
    { ram: 0, cpu: 0, gpu: 0 }
  );
}

function buildNeeds(goal, tier, selectedApps) {
  const load = appLoad(selectedApps);
  const heavyGpu = ["gaming", "streaming", "editing"].includes(goal) || load.gpu >= 3;
  const heavyCpu = ["editing", "streaming", "dev"].includes(goal) || load.cpu >= 4;

  let ramTarget = 16;
  if (tier === "alta" || heavyCpu) ramTarget = 32;
  if (tier === "entusiasta") ramTarget = 64;
  if (load.ram >= 8) ramTarget = Math.max(ramTarget, 32);

  const ssdTarget = tier === "entusiasta" ? 2000 : 1000;

  return { heavyGpu, heavyCpu, ramTarget, ssdTarget };
}

function pickBest(candidates, preferredPatterns) {
  if (!candidates.length) return null;
  const preferred = candidates.filter((item) => hasAny(item.nombre.toLowerCase(), preferredPatterns));
  return preferred[0] || candidates[0];
}

function pickRam(candidates, ramTarget) {
  const withCapacity = candidates
    .map((item) => {
      const match = item.nombre.match(/(\d{1,3})\s?g(b)?/i);
      return { item, gb: match ? Number(match[1]) : 0 };
    })
    .filter((x) => x.gb > 0)
    .sort((a, b) => a.item.precio_final - b.item.precio_final);

  return withCapacity.find((x) => x.gb >= ramTarget)?.item || withCapacity[0]?.item || candidates[0] || null;
}

function pickSsd(candidates, ssdTarget) {
  const withCapacity = candidates
    .map((item) => {
      const lower = item.nombre.toLowerCase();
      let gb = 0;
      const tb = lower.match(/(\d)\s?tb/);
      const gbMatch = lower.match(/(\d{3,4})\s?g(b)?/);
      if (tb) gb = Number(tb[1]) * 1000;
      else if (gbMatch) gb = Number(gbMatch[1]);
      return { item, gb };
    })
    .filter((x) => x.gb > 0)
    .sort((a, b) => a.item.precio_final - b.item.precio_final);

  return withCapacity.find((x) => x.gb >= ssdTarget)?.item || withCapacity[0]?.item || candidates[0] || null;
}

function generateBuild(budget, goal, selectedApps) {
  const tier = tierFromBudget(budget);
  const needs = buildNeeds(goal, tier, selectedApps);

  const cpuCandidates = filterByCategory("cpu");
  const gpuCandidates = filterByCategory("gpu");
  const motherCandidates = filterByCategory("mother");
  const ramCandidates = filterByCategory("ram");
  const ssdCandidates = filterByCategory("ssd");
  const psuCandidates = filterByCategory("psu");
  const caseCandidates = filterByCategory("case");

  const cpuPatterns = needs.heavyCpu
    ? [/ryzen\s?(7|9)/i, /intel\s?i(7|9)/i]
    : [/ryzen\s?5/i, /intel\s?i5/i, /ryzen\s?3/i, /intel\s?i3/i];

  const gpuPatterns = tier === "entusiasta"
    ? [/rtx\s?(5070|5080|5090|4080|4090)/i, /rx\s?(7900|9070)/i]
    : tier === "alta"
      ? [/rtx\s?(4060|4070|5060|5070)/i, /rx\s?(7700|7800)/i]
      : [/rtx\s?(3050|3060|4060|5050)/i, /rx\s?(6600|7600)/i, /gt\s?710/i];

  const psuPatterns = needs.heavyGpu ? [/750w/i, /850w/i, /700w/i, /650w/i] : [/650w/i, /600w/i, /550w/i];

  const build = {
    tier,
    needs,
    cpu: pickBest(cpuCandidates, cpuPatterns),
    gpu: needs.heavyGpu ? pickBest(gpuCandidates, gpuPatterns) : null,
    mother: motherCandidates[0] || null,
    ram: pickRam(ramCandidates, needs.ramTarget),
    ssd: pickSsd(ssdCandidates, needs.ssdTarget),
    psu: pickBest(psuCandidates, psuPatterns),
    case: caseCandidates[0] || null
  };

  const components = [build.cpu, build.gpu, build.mother, build.ram, build.ssd, build.psu, build.case].filter(Boolean);
  build.total = components.reduce((acc, item) => acc + numericPrice(item), 0);
  return build;
}

const categoryUrlMap = {
  procesadores: "procesadores",
  mothers: "mothers",
  "placas-de-video": "placas-de-video",
  ram: "ram",
  ssd: "ssd",
  fuentes: "fuentes",
  gabinetes: "gabinetes"
};

function productCard(label, item) {
  if (!item) return "";
  const categoryPath = categoryUrlMap[String(item.categoria || "").toLowerCase()] || "";
  return `
    <div class="result-item">
      <span class="k">${label}</span>
      <strong>${item.nombre}</strong>
      <div class="price">${fmtUSD(item.precio_final)}</div>
      ${categoryPath ? `<a class="product-link" href="https://lagustore.com.ar/${categoryPath}/" target="_blank" rel="noreferrer">Ver en Lagu Store</a>` : ""}
    </div>
  `;
}

async function loadCatalog() {
  try {
    const response = await fetch(CATALOG_URL);
    const data = await response.json();
    catalog = Array.isArray(data) ? data : [];
    return true;
  } catch (error) {
    console.error("No se pudo cargar catálogo de Lagu Store", error);
    return false;
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const budget = Number(document.getElementById("budget").value);
  const goal = document.getElementById("goal").value;
  const selectedApps = Array.from(document.querySelectorAll('input[name="apps"]:checked')).map((el) => el.value);

  if (!goal || !budget) {
    result.classList.remove("hidden");
    result.innerHTML = "<p>Completá al menos presupuesto y objetivo.</p>";
    return;
  }

  result.classList.remove("hidden");
  result.innerHTML = "<p>Cargando catálogo de Lagu Store...</p>";

  if (!catalog.length) {
    const ok = await loadCatalog();
    if (!ok) {
      result.innerHTML = "<p>No se pudo cargar el catálogo de Lagu Store. Intentá nuevamente en unos segundos.</p>";
      return;
    }
  }

  const build = generateBuild(budget, goal, selectedApps);

  result.innerHTML = `
    <div class="result-header">
      <h2>Configuración sugerida (solo Lagu Store)</h2>
      <span class="tier-pill">Nivel: ${build.tier}</span>
    </div>

    <div class="result-grid">
      ${productCard("CPU", build.cpu)}
      ${productCard("GPU", build.gpu)}
      ${productCard("Mother", build.mother)}
      ${productCard("RAM", build.ram)}
      ${productCard("SSD", build.ssd)}
      ${productCard("Fuente", build.psu)}
      ${productCard("Gabinete", build.case)}
      <div class="result-item">
        <span class="k">Total estimado</span>
        <strong>${fmtUSD(build.total)}</strong>
        <span class="k">Presupuesto ingresado: ${fmtUSD(budget)}</span>
      </div>
    </div>

    <div class="tip">
      Todos los productos y precios fueron tomados de <strong>lagustore.com.ar</strong> (campo <code>precio_final</code> del catálogo).
      Si querés, en el siguiente paso te agrego compatibilidad exacta mother/CPU y links directos por SKU.
    </div>
  `;
});
