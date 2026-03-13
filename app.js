const form = document.getElementById("pc-form");
const result = document.getElementById("result");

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

const goalProfiles = {
  gaming: {
    cpu: "Intel i5 / Ryzen 5 (6-8 núcleos)",
    gpu: "RTX 4060 / RX 7600",
    ram: 16,
    storage: "1TB NVMe",
    psu: "650W 80+ Bronze"
  },
  editing: {
    cpu: "Intel i7 / Ryzen 7 (8-12 núcleos)",
    gpu: "RTX 4060 Ti o superior",
    ram: 32,
    storage: "1TB NVMe + opcional 2TB SSD/HDD",
    psu: "750W 80+ Gold"
  },
  streaming: {
    cpu: "Ryzen 7 / Intel i7 (8 núcleos)",
    gpu: "RTX 4070 / RX 7800 XT",
    ram: 32,
    storage: "1TB NVMe",
    psu: "750W 80+ Gold"
  },
  office: {
    cpu: "Ryzen 5 5600G / Intel i3-i5",
    gpu: "Integrada (o GT 1030)",
    ram: 16,
    storage: "500GB NVMe",
    psu: "500W 80+ Bronze"
  },
  dev: {
    cpu: "Ryzen 7 / Intel i7",
    gpu: "Integrada o RTX 4060 si trabajás con IA/3D",
    ram: 32,
    storage: "1TB NVMe",
    psu: "650W 80+ Bronze"
  }
};

function tierFromBudget(budget) {
  if (budget < 600) return "entrada";
  if (budget < 1100) return "media";
  if (budget < 1800) return "alta";
  return "entusiasta";
}

function adjustByTier(profile, tier) {
  const updated = { ...profile };

  if (tier === "entrada") {
    updated.ram = Math.max(16, profile.ram - 16);
    updated.gpu = profile.gpu.includes("Integrada") ? profile.gpu : "RTX 3050 / RX 6600";
    updated.psu = "550W 80+ Bronze";
  }

  if (tier === "media") {
    updated.ram = Math.max(16, profile.ram - 8);
  }

  if (tier === "entusiasta") {
    updated.ram = Math.max(32, profile.ram + 16);
    updated.gpu = profile.gpu.includes("Integrada") ? "RTX 4070 / RX 7800 XT" : "RTX 4080 / RX 7900 XTX";
    updated.storage = "2TB NVMe";
    updated.psu = "850W 80+ Gold";
  }

  return updated;
}

function applyApps(profile, selectedApps) {
  const demand = selectedApps.reduce(
    (acc, app) => {
      const req = appDemand[app] || { ram: 0, cpu: 0, gpu: 0 };
      return {
        ram: acc.ram + req.ram,
        cpu: acc.cpu + req.cpu,
        gpu: acc.gpu + req.gpu
      };
    },
    { ram: 0, cpu: 0, gpu: 0 }
  );

  const updated = { ...profile };

  if (demand.ram >= 8) updated.ram += 16;
  else if (demand.ram >= 4) updated.ram += 8;

  if (demand.cpu >= 5) updated.cpu = "Intel i7/i9 o Ryzen 7/9 (mín. 8 núcleos)";

  if (demand.gpu >= 5 && !updated.gpu.includes("Integrada")) {
    updated.gpu = "RTX 4070 Ti / RTX 4080 (o equivalente AMD)";
  }

  return updated;
}

form.addEventListener("submit", (event) => {
  event.preventDefault();

  const budget = Number(document.getElementById("budget").value);
  const goal = document.getElementById("goal").value;
  const selectedApps = Array.from(document.querySelectorAll('input[name="apps"]:checked')).map((el) => el.value);

  if (!goal || !budget) {
    result.classList.remove("hidden");
    result.innerHTML = "<p>Completá al menos presupuesto y objetivo.</p>";
    return;
  }

  const tier = tierFromBudget(budget);
  const base = goalProfiles[goal];
  const tierAdjusted = adjustByTier(base, tier);
  const finalProfile = applyApps(tierAdjusted, selectedApps);

  result.classList.remove("hidden");
  result.innerHTML = `
    <h2>Tu recomendación (${tier})</h2>
    <div class="result-grid">
      <div><strong>CPU:</strong> ${finalProfile.cpu}</div>
      <div><strong>GPU:</strong> ${finalProfile.gpu}</div>
      <div><strong>RAM:</strong> ${finalProfile.ram} GB</div>
      <div><strong>Almacenamiento:</strong> ${finalProfile.storage}</div>
      <div><strong>Fuente:</strong> ${finalProfile.psu}</div>
      <div><strong>Presupuesto ingresado:</strong> USD ${budget}</div>
    </div>
    <div class="tip">
      Recomendación orientativa: priorizá un buen SSD y una fuente certificada. Si querés, puedo ayudarte
      a transformar esta guía en una lista exacta de componentes con precios locales.
    </div>
  `;
});
