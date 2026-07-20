// Pantry+ frontend logic
// Talks to: Firebase (realtime weights) + Flask backend (grocery metadata CRUD)

const API_BASE = "http://localhost:5000"; // change to deployed backend URL

let groceries = [];      // metadata from backend: {id, name, expiry, weight, scale}
let scaleWeights = {};   // live weights from Firebase: {Scale1: n, Scale2: n, Scale3: n}
let thresholds = { weight: 100, days: 10 };

// ---------- View switching ----------
function showView(view) {
  document.querySelectorAll(".view").forEach(v => v.classList.remove("active"));
  document.getElementById("view-" + view).classList.add("active");
}

document.querySelectorAll("[data-view]").forEach(el => {
  el.addEventListener("click", (e) => {
    e.preventDefault();
    const view = el.getAttribute("data-view");
    showView(view);
    if (view === "update") populateUpdateSelect();
    if (view === "delete") populateDeleteSelect();
    if (view === "stock") renderStockTable();
  });
});

document.getElementById("sidebarToggle").addEventListener("click", () => {
  document.getElementById("sidebar").classList.toggle("open");
});

// ---------- Firebase: realtime weight listener ----------
db.ref("/Scales").on("value", (snapshot) => {
  scaleWeights = snapshot.val() || {};
  updateLoadCellDisplays();
  renderStockTable();
});

function updateLoadCellDisplays() {
  const container = document.getElementById("loadCellChoices");
  if (!container) return;
  container.innerHTML = "";
  ["Scale1", "Scale2", "Scale3"].forEach((key, idx) => {
    const weight = scaleWeights[key] !== undefined ? scaleWeights[key].toFixed(2) : "N/A";
    const label = document.createElement("label");
    label.innerHTML = `<input type="radio" name="loadCell" value="${key}" /> Scale ${idx + 1}: <strong>${weight} g</strong>`;
    container.appendChild(label);
  });
}

// ---------- Backend fetch ----------
async function fetchGroceries() {
  try {
    const res = await fetch(`${API_BASE}/groceries`);
    groceries = await res.json();
  } catch (err) {
    console.error("Failed to fetch groceries:", err);
    groceries = [];
  }
}

// ---------- Add Grocery ----------
document.getElementById("addScale").addEventListener("change", (e) => {
  const manual = e.target.value === "";
  document.getElementById("addWeight").disabled = !manual;
  document.getElementById("manualWeightLabel").style.opacity = manual ? "1" : "0.5";
});

document.getElementById("addForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const name = document.getElementById("addName").value.trim();
  const expiry = document.getElementById("addExpiry").value;
  const scale = document.getElementById("addScale").value;
  const manualWeight = parseFloat(document.getElementById("addWeight").value) || 0;
  const weight = scale ? (scaleWeights[scale] || 0) : manualWeight;

  const statusEl = document.getElementById("addStatus");
  try {
    const res = await fetch(`${API_BASE}/add_grocery`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, expiry, weight, scale: scale || null })
    });
    const data = await res.json();
    if (data.status === "success") {
      statusEl.textContent = "Added: " + name;
      statusEl.style.color = "green";
      e.target.reset();
      await fetchGroceries();
    } else {
      statusEl.textContent = "Failed to add grocery.";
      statusEl.style.color = "red";
    }
  } catch (err) {
    statusEl.textContent = "Error contacting server.";
    statusEl.style.color = "red";
  }
});

// ---------- Update Grocery ----------
function populateUpdateSelect() {
  const select = document.getElementById("updateSelect");
  select.innerHTML = groceries.map(g => `<option value="${g.id}">${g.name}</option>`).join("");
}

document.querySelectorAll('input[name="inputMethod"]').forEach(radio => {
  radio.addEventListener("change", (e) => {
    const isLoadCell = e.target.value === "loadcell";
    document.getElementById("manualEntryBlock").classList.toggle("hidden", isLoadCell);
    document.getElementById("loadCellBlock").classList.toggle("hidden", !isLoadCell);
  });
});

document.getElementById("updateForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const id = document.getElementById("updateSelect").value;
  const method = document.querySelector('input[name="inputMethod"]:checked').value;
  const expiry = document.getElementById("updateExpiry").value;

  let weight;
  if (method === "manual") {
    weight = parseFloat(document.getElementById("updateWeight").value) || 0;
  } else {
    const chosen = document.querySelector('input[name="loadCell"]:checked');
    weight = chosen ? (scaleWeights[chosen.value] || 0) : 0;
  }

  const statusEl = document.getElementById("updateStatus");
  try {
    const res = await fetch(`${API_BASE}/update_grocery/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ weight, expiry })
    });
    const data = await res.json();
    if (data.status === "success") {
      statusEl.textContent = "Updated successfully.";
      statusEl.style.color = "green";
      await fetchGroceries();
    } else {
      statusEl.textContent = "Update failed.";
      statusEl.style.color = "red";
    }
  } catch (err) {
    statusEl.textContent = "Error contacting server.";
    statusEl.style.color = "red";
  }
});

// ---------- Delete Grocery ----------
function populateDeleteSelect() {
  const select = document.getElementById("deleteSelect");
  select.innerHTML = groceries.map(g => `<option value="${g.id}">${g.name}</option>`).join("");
}

document.getElementById("deleteForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const id = document.getElementById("deleteSelect").value;
  const statusEl = document.getElementById("deleteStatus");
  try {
    const res = await fetch(`${API_BASE}/delete_grocery/${id}`, { method: "DELETE" });
    const data = await res.json();
    if (data.status === "success") {
      statusEl.textContent = "Deleted.";
      statusEl.style.color = "green";
      await fetchGroceries();
      populateDeleteSelect();
    } else {
      statusEl.textContent = "Delete failed.";
      statusEl.style.color = "red";
    }
  } catch (err) {
    statusEl.textContent = "Error contacting server.";
    statusEl.style.color = "red";
  }
});

// ---------- Stock Levels ----------
document.getElementById("applyThresholds").addEventListener("click", () => {
  thresholds.weight = parseFloat(document.getElementById("weightThreshold").value) || 100;
  thresholds.days = parseInt(document.getElementById("daysThreshold").value) || 10;
  renderStockTable();
});

document.getElementById("sortBy").addEventListener("change", renderStockTable);

function daysUntil(dateStr) {
  const today = new Date();
  const target = new Date(dateStr);
  const diff = Math.ceil((target - today) / (1000 * 60 * 60 * 24));
  return diff;
}

function renderStockTable() {
  const tbody = document.getElementById("grocery-list");
  if (!tbody) return;

  // merge live scale weight into grocery items linked to a scale
  const merged = groceries.map(g => {
    const liveWeight = g.scale && scaleWeights[g.scale] !== undefined ? scaleWeights[g.scale] : g.weight;
    return { ...g, weight: liveWeight, days: daysUntil(g.expiry) };
  });

  const sortBy = document.getElementById("sortBy").value;
  merged.sort((a, b) => {
    if (sortBy === "weight") return a.weight - b.weight;
    if (sortBy === "name") return a.name.localeCompare(b.name);
    return a.days - b.days; // expiry default
  });

  tbody.innerHTML = merged.map(item => {
    const lowStock = item.weight < thresholds.weight;
    const expiring = item.days < thresholds.days;
    let rowClass = "";
    if (lowStock && expiring) rowClass = "row-both";
    else if (lowStock) rowClass = "row-low-stock";
    else if (expiring) rowClass = "row-expiring";

    return `<tr class="${rowClass}">
      <td>${item.id}</td>
      <td>${item.name}</td>
      <td>${item.weight.toFixed(1)}</td>
      <td>${item.expiry}</td>
      <td>${item.days}</td>
    </tr>`;
  }).join("");
}

// ---------- Init ----------
(async function init() {
  await fetchGroceries();
  renderStockTable();
})();
