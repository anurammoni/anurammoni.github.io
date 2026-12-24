const popup = document.querySelector('.popup');
const landing = document.querySelector('.landing');
const birthdayInput = document.querySelector('#birthday');

const today = new Date();
const ageInsert = document.querySelector('#age');
const daysInsert = document.querySelector('#days');


const bdayStored = 'birthday';
const coverImg = document.querySelector('#coverimg');
const button = document.querySelectorAll('button');

function showSite() {
    popup.classList.add('hidden');
    landing.classList.remove('hidden');
}

const saved = localStorage.getItem(bdayStored);
if (saved) {
    birthdayInput.value = saved;
    showSite();
}

birthdayInput.addEventListener('change', () => {
    if (!birthdayInput.value) return;

    popup.classList.toggle('hidden');
    landing.classList.toggle('hidden');
    
    localStorage.setItem(bdayStored, birthdayInput.value);
    console.log(birthdayInput.value); // prints "2017-06-01"
    showSite();
    getAge(birthdayInput.value);
    getAgeDays(birthdayInput.value);
});

// Source - https://stackoverflow.com/a/10008120
// Posted by Ashwini Agarwal, modified by community. See post 'Timeline' for change history
// Retrieved 2026-12-13, License - CC BY-SA 4.0

coverImg.addEventListener('click', () => {
  coverImg.classList.add('hidden');
  button.forEach(button => button.classList.remove('hidden'));
});

function getAge(dateString) 
{
    var today = new Date();
    var birthDate = new Date(dateString);
    var age = today.getFullYear() - birthDate.getFullYear();
    var m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) 
    {
        age--;
    }
    console.log("age: " + age);
    ageInsert.innerHTML = age;

    return age;
}

function getAgeDays(dateString) {
    var today = new Date();
    var birthDate = new Date(dateString);
    var ageDays = Math.floor((today - birthDate) / (1000 * 60 * 60 * 24));
   
    console.log("age in days: " + ageDays);
    daysInsert.innerHTML = Math.abs(ageDays).toLocaleString();
    return ageDays;
}

const reset = document.querySelector('#reset');
reset.addEventListener('click', () => {
    localStorage.removeItem(bdayStored);
    location.reload();
  
});

let sec;
let S = 20;   // CHANGED: grid size (px per dot). Was fixed at page load; now set by computeS() in setup() and windowResized()                
const COLS = 36;             // layout width in grid squares
const ROWS = 22;             // layout height in grid squares
const LIFESPAN_YEARS = 80;   // how long "Lifetime" cells take to fully darken
const turnovers = {};        
let inside = false;         


let realTime = false;                              
const BLINK_SECONDS = 2;                           

let current = document.querySelector('#current');
let speedup = document.querySelector('#speedup');

current.addEventListener('click', () => {
  if (realTime === false ){
  realTime = true;
  current.innerHTML = "Real Time (1.0x)";
  // current.id = "speedup";
  historyPopup(); } else {
  realTime = false;
  current.innerHTML = "Sped Up (1,000,000x)";
  speedup.innerHTML = "current";
  }
});

let showBiomass = true;

let biomass = document.querySelector('#biomass');
biomass.addEventListener('click', () => {
  if (showBiomass === false ){
  showBiomass = true;
  biomass.innerHTML = "By Body Weight Ratio";
  historyPopup(); } else {
  showBiomass = false;
  biomass.innerHTML = "By Cell Count Ratio";
  }
})

// speedup.addEventListener('click', () => {

//   // speedup.id = "current";

// });

function historyPopup() {
  
}


let table;
let cellData = {};      // cellName -> { count, biomass, turnover }
let loaded = false;
let blocks = [];            // every block drawn this frame, for hover detection
let layout = { k: 1, ox: 0, oy: 0 };

// NEW: the cell type that is currently selected (null = none), and whether the nav list has been built yet
let selectedName = null;
let navBuilt = false;

// NEW: choose the dot spacing S so the whole COLS x ROWS grid fits the space the p5 div has available
function computeS() {
  const box = document.getElementById("box1");
  const availW = box.clientWidth;                                          // width left over beside the right bar
  const availH = window.innerHeight - box.getBoundingClientRect().top - 40; // height from the top of the div to the window bottom
  return max(6, floor(min(availW / COLS, availH / ROWS)));
}

async function setup() {
  S = computeS();                                   // CHANGED: S is worked out from the window instead of being fixed
  let myCanvas = createCanvas(COLS * S, ROWS * S);  myCanvas.parent("box1");
  myCanvas.mouseOver(() => inside = true);
  myCanvas.mouseOut(() => inside = false);
  // NEW: clicking a block selects it, clicking the same block again (or anything else) deselects
  myCanvas.mouseClicked(() => {
    const b = blockAtMouse();
    selectCell(b ? b.name : null);
  });

  table = await loadTable("cellinfo.csv", ",", "header"); 
  readTable();
  loaded = true;
}

// NEW: rescale the whole p5 div whenever the window size changes
function windowResized() {
  S = computeS();
  resizeCanvas(COLS * S, ROWS * S);
}

function readTable() {
  for (let r = 0; r < table.getRowCount(); r++) {
    const row = table.getRow(r);
    const name = row.getString("cellName");
    const raw = (row.getString("turnoverYears") || "").trim();
    if (name === "Origin" || raw === "") continue;          

    cellData[name] = {
      count: row.getNum("cellCount"),
      biomass: row.getNum("biomassPercent"),
      turnover: raw === "Lifetime" ? Infinity : parseFloat(raw),
      func: row.getString("function")
    };
  }
}

// CHANGED: was hoveredBlock(), which only worked while the mouse was over the canvas
function blockAtMouse() {
  const gx = (mouseX - layout.ox) / layout.k;
  const gy = (mouseY - layout.oy) / layout.k;
  return blocks.find(b => gx >= b.x && gx < b.x + b.w && gy >= b.y && gy < b.y + b.h) || null;
}


function turnoverOf(name) {
  return cellData[name].turnover;
}

// age taken from birthdayInput
function ageInYears() {
  const birth = new Date(birthdayInput.value);
  if (!birthdayInput.value || isNaN(birth)) return null;
  return max(0, (Date.now() - birth.getTime()) / (31557600000));
}

function draw() {
  if (!loaded) return;         
//   background(20);

  const prevBlocks = blocks;
  // CHANGED: the highlighted block is the selected one (was the hovered one)
  const selected = selectedName ? prevBlocks.find(b => b.name === selectedName) : null;
  if (!navBuilt && prevBlocks.length) buildNav();                           // NEW: build the right-bar list once
  cursor(inside && blockAtMouse() ? "pointer" : "default");                 // NEW: hand cursor over clickable blocks

  clear();
  blocks = [];                 // refilled by makeCellType below
  const ms = new Date().getMilliseconds()/1000; // e.g., 123

  const age = ageInYears();
  if (realTime && age !== null) {
    sec = age * 60;
  } else {
    sec = second() + ms;
  }
  noStroke();

  if (selected) {                                   // CHANGED: was `if (hovered)`
    for (const b of prevBlocks) {
      if (b.key === selected.key) {                 // CHANGED: was hovered.key
        fill(b.rgb[0], b.rgb[1], b.rgb[2], 255 * 0.2);  
        rect(b.x, b.y, b.w, b.h, 15);                  
      }
    }
  }

  // makeCellType(name, bw, bh, x, y)

if(showBiomass === false) {

  makeCellType("Red blood cells", 36 * S, 21 * S, 0 * S, 0 * S, color("#d4606e"));

  makeCellType("Platelets",                    20 * S, 1 * S,  0 * S, 21 * S, color("#a9cfd8"));
  makeCellType("Small intestine villus cells",  3 * S, 1 * S, 20 * S, 21 * S, color("#e0a28c"));
  makeCellType("Neurons",                       3 * S, 1 * S, 23 * S, 21 * S, color("#6f6a9c"));
  makeCellType("Stomach epithelial cells",      2 * S, 1 * S, 26 * S, 21 * S, color("#f2a25e"));
  makeCellType("Lung cells",                    2 * S, 1 * S, 28 * S, 21 * S, color("#e49a98"));
  makeCellType("Hair follicle cells",           1 * S, 1 * S, 30 * S, 21 * S, color("#d9bf90"));
  makeCellType("Eye lens cells",                1 * S, 1 * S, 31 * S, 21 * S, color("#6e6858"));
  makeCellType("Heart cells (cardiomyocytes)",  1 * S, 1 * S, 32 * S, 21 * S, color("#8a4a46"));
  makeCellType("Skeletal muscle cells",         1 * S, 1 * S, 33 * S, 21 * S, color("#c26a3c"));
  makeCellType("Sperm cells",                   1 * S, 1 * S, 34 * S, 21 * S, color("#d8c9ea"));
  makeCellType("Egg cells (oocytes)",           1 * S, 1 * S, 35 * S, 21 * S, color("#b9a2d6"));
} else {
   makeCellType("Skeletal muscle cells", 18 * S, 22 * S, 0 * S, 0 * S, color("#c26a3c"));

  makeCellType("Red blood cells", 18 * S, 8 * S, 18 * S, 0 * S, color("#d4606e"));

  makeCellType("Neurons", 8 * S, 8 * S, 18 * S, 8 * S, color("#6f6a9c"));
  makeCellType("Lung cells", 6 * S, 8 * S, 26 * S, 8 * S, color("#e49a98"));
  makeCellType("Platelets", 4 * S, 8 * S, 32 * S, 8 * S, color("#a9cfd8"));

  makeCellType("Heart cells (cardiomyocytes)", 4 * S, 6 * S, 18 * S, 16 * S, color("#8a4a46"));
  makeCellType("Hair follicle cells", 4 * S, 6 * S, 22 * S, 16 * S, color("#d9bf90"));
  makeCellType("Small intestine villus cells", 3 * S, 6 * S, 26 * S, 16 * S, color("#e0a28c"));
  makeCellType("Stomach epithelial cells", 3 * S, 6 * S, 29 * S, 16 * S, color("#f2a25e"));

  makeCellType("Sperm cells", 4 * S, 2 * S, 32 * S, 16 * S, color("#d8c9ea"));
  makeCellType("Egg cells (oocytes)", 2 * S, 4 * S, 32 * S, 18 * S, color("#b9a2d6"));
  makeCellType("Eye lens cells", 2 * S, 4 * S, 34 * S, 18 * S, color("#6e6858"));
}
  showTip();
}


function formatLifespan(years) {
  if (years === Infinity) return "Lifetime";
  if (years < 1 / 12) return round(years * 365) + " days";
  if (years < 1) return round(years * 12) + " months";
  return years + " years";
}

function makeCellType(name, bw, bh, x, y, c) {
  let turnover = turnoverOf(name);
  const rgb = [red(c), green(c), blue(c)];
  blocks.push({ name, x, y, w: bw, h: bh, rgb, key: rgb.join(",") });
  
  let rowcount = bw / S;   // dots across
  let colcount = bh / S;   // dots down
  let blank = min(0.26 / (60 * turnover), 0.12) * 60;
  if (realTime) blank = 60 * BLINK_SECONDS / (turnover * 31557600);

  for (let i = 0; i < rowcount; i++) {
    for (let j = 0; j < colcount; j++) {
      let index = j + colcount * i;
      let delay = index * 60 / (rowcount * colcount);
      let delayedSec;

      if (turnover === Infinity) {
        delayedSec = min(sec / LIFESPAN_YEARS, 59.99);   // never renews, just ages
      } else {
        delayedSec = (sec / turnover - delay + 59) % 60;
        if (delayedSec < blank) continue;                // blink out, then refill
      }

      let delayedSecScale = map(delayedSec, 0, 60, 0, 255);
      c.setAlpha(255-delayedSecScale);
      fill(c);
      ellipse(x + S * i + S / 2, y + S * j + S / 2, S, S);
    }
  }
}

function showTip() {
  const info = document.getElementById("info");
  const name = selectedName;   // CHANGED: was found from the mouse position; now it is whatever was clicked
  if (!name) { info.innerHTML = "The cells in your body are shown here as dots. As the cells in your body grow and renew, they fade out and are replaced by new ones. Click on a block, or pick a cell from the list above, for more information."; return; }

function regenPerSecond(countBillions, turnoverYears) {
  return (countBillions * 1e6) / (turnoverYears * 31536);
}

  const d = cellData[name];
  const lifetime = d.turnover === Infinity;

  info.innerHTML =
    `<div style="font-size: clamp(1.8rem, 3vw, 3rem);">${name}<hr></div>` +
    `<b>Lifespan:</b> ${formatLifespan(d.turnover)}<br>` +
    `<b>Body weight ratio:</b> ${d.biomass}%<br><br>` +
    (lifetime
      ? `You have already created all the cells of this type for your lifetime.`
      : `Since you loaded this site, you’ve regenerated <span id="regen" style="background: #E6C8AE; padding: 0 0.25rem;"></span> of your ${name}.`) + 
      `<br><br>${d.func}`;
  
      if (!lifetime) {
    const regenerated = regenPerSecond(d.count, d.turnover) * (Math.round(millis() / 1000));
    document.getElementById("regen").textContent = Math.floor(regenerated).toLocaleString(); 
  }
  if (realTime === true) {
    info.innerHTML += "<br><br><b>Since you've last visited this site, you've regenerated <span id='regen2' style='background: #E6C8AE; padding: 0 0.25rem;'>0.4%</span> of your body's total " + name + ".</b>";
  }
  info.style.display = "block";
}

// NEW: builds the right-bar navigation, one button per cell type, using the same names and colors as the blocks
function buildNav() {
  const nav = document.getElementById("cellnav");
  for (const b of blocks) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "navitem";
    btn.dataset.name = b.name;
    btn.setAttribute("aria-pressed", "false");
    btn.innerHTML = `<span class="swatch" style="background: rgb(${b.rgb.join(",")})"></span>${b.name}`;
    btn.addEventListener("click", () => selectCell(b.name));
    nav.appendChild(btn);
  }
  navBuilt = true;
}

// NEW: selects a cell type (from a canvas click or the nav list). Selecting the same one again deselects it.
function selectCell(name) {
  selectedName = (name === selectedName) ? null : name;
  document.querySelectorAll("#cellnav .navitem").forEach(btn => {
    const on = btn.dataset.name === selectedName;
    btn.classList.toggle("active", on);
    btn.setAttribute("aria-pressed", on);
  });
}
