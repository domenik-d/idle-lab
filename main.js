// --- minimal state (teaches: variables & objects) ---
const state = {
  energy: 0,
  packages: 0,
  pubs: 0,
  gens: {
    hand: { owned: 0, baseCost: 10, costMult: 1.5, baseProd: 1 }, // energy/s
    lab:  { owned: 0, baseCost: 100, costMult: 1.6, baseProd: 5 }, // energy/s
  },
  lastSave: Date.now(),
};

// --- teaching moment: rendering & DOM query ---
const $ = (sel) => document.querySelector(sel);

function format(n){ return Math.floor(n).toLocaleString(); }

function render(){
  $("#energy").textContent = format(state.energy);
  $("#packages").textContent = format(state.packages);
  // simple rate: sum of generators
  const rate = state.gens.hand.owned * state.gens.hand.baseProd +
               state.gens.lab.owned  * state.gens.lab.baseProd;
  $("#energy-rate").textContent = `+${format(rate)}/s`;
  $("#packages-rate").textContent = `+0/s`; // later

  // prestige info (placeholder)
  $("#pubs").textContent = state.pubs;
  $("#pubs-gain").textContent = Math.floor(Math.sqrt(state.energy / 1000));

  // draw generators list
  const list = $("#generators-list");
  list.innerHTML = "";
  Object.entries(state.gens).forEach(([id, g])=>{
    const owned = g.owned;
    const nextCost = Math.floor(g.baseCost * Math.pow(g.costMult, owned));
    const card = document.createElement("div");
    card.className = "card";
    card.innerHTML = `
      <div class="card__title">${id === "hand" ? "Hand Crank" : "Lab Bench"}</div>
      <div class="card__meta">
        <span>Owned: ${owned}</span>
        <span>Prod: +${g.baseProd}/s</span>
        <span>Next Cost: ${format(nextCost)} ⚡</span>
      </div>
      <button class="btn btn--primary" ${state.energy < nextCost ? "disabled":""}>Buy</button>
    `;
    card.querySelector("button").addEventListener("click", ()=>{
      if (state.energy >= nextCost){
        state.energy -= nextCost;
        g.owned += 1;
        render();
      }
    });
    list.appendChild(card);
  });

  // enable prestige if gain > 0
  $("#btn-prestige").disabled = Math.floor(Math.sqrt(state.energy / 1000)) <= 0;
}

// --- learning: time & game loop (setInterval) ---
function tick(){
  const perSecond =
    state.gens.hand.owned * state.gens.hand.baseProd +
    state.gens.lab.owned  * state.gens.lab.baseProd;
  state.energy += perSecond;
  render();
}
setInterval(tick, 1000);

// --- basic interactions ---
$("#btn-click").addEventListener("click", ()=>{
  state.energy += 1;
  render();
});

$("#btn-prestige").addEventListener("click", ()=>{
  const gain = Math.floor(Math.sqrt(state.energy / 1000));
  if (gain > 0){
    state.pubs += gain;
    // reset (keep pubs)
    state.energy = 0;
    state.packages = 0;
    Object.values(state.gens).forEach(g => g.owned = 0);
    render();
  }
});

// --- learning: saving with localStorage ---
function save(){
  localStorage.setItem("idle-lab-save", JSON.stringify(state));
  $("#status").textContent = "Saved ✓";
}
function load(){
  const raw = localStorage.getItem("idle-lab-save");
  if (!raw) return;
  try {
    const obj = JSON.parse(raw);
    Object.assign(state, obj);
  } catch(e) {
    console.warn("Save load failed", e);
  }
}
load();
render();
setInterval(save, 15000);
window.addEventListener("beforeunload", save);

// --- export/import buttons (stringified save) ---
$("#btn-export").addEventListener("click", ()=>{
  const str = btoa(unescape(encodeURIComponent(JSON.stringify(state))));
  navigator.clipboard.writeText(str);
  $("#status").textContent = "Save copied to clipboard";
});
$("#btn-import").addEventListener("click", async ()=>{
  const str = prompt("Paste save string:");
  if (!str) return;
  try{
    const json = decodeURIComponent(escape(atob(str)));
    const obj = JSON.parse(json);
    Object.assign(state, obj);
    render(); save();
    $("#status").textContent = "Save imported ✓";
  }catch(e){
    $("#status").textContent = "Import failed.";
  }
});
