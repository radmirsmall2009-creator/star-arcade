const tg = window.Telegram?.WebApp;
if (tg) { tg.ready(); tg.expand(); }

const balanceEl = document.getElementById("balance");
const resultEl = document.getElementById("result");
const spinBtn = document.getElementById("spin");
const reels = [...document.querySelectorAll(".reel")];
const symbols = ["🐉","🐲","🥚","💎","⭐","🎁","🍀"];
let demoBalance = 100;
let busy = false;

function randomSymbol() {
  return symbols[Math.floor(Math.random() * symbols.length)];
}

spinBtn.addEventListener("click", () => {
  if (busy) return;
  busy = true;
  syncFightControls();
  spinBtn.disabled = true;
  diceRollBtn.disabled = true;
  wheelSpinBtn.disabled = true;
  resultEl.textContent = "✨ Барабаны вращаются...";
  let ticks = 0;
  const timer = setInterval(() => {
    reels.forEach(reel => [...reel.children].forEach(cell => cell.textContent = randomSymbol()));
    ticks++;
    if (ticks >= 12) {
      clearInterval(timer);
      const outcome = Math.random() < 0.5;
      const change = outcome ? [10,15,25,50][Math.floor(Math.random()*4)] : -[10,15,25,50][Math.floor(Math.random()*4)];
      demoBalance = Math.max(0, demoBalance + change);
      balanceEl.textContent = demoBalance;
      resultEl.textContent = outcome ? `🌟 Удачный раунд! +${change} монет (демо)` : `🐉 Дракон забрал ${Math.abs(change)} монет (демо)`;
      busy = false;
      spinBtn.disabled = false;
      diceRollBtn.disabled = false;
      wheelSpinBtn.disabled = false;
      persistProgress();
      if (tg?.HapticFeedback) tg.HapticFeedback.impactOccurred("light");
    }
  }, 95);
});

// New game: both tabs use the original demoBalance and busy guard.
const slotsTab = document.getElementById("slotsTab");
const diceTab = document.getElementById("diceTab");
const slotsPanel = document.getElementById("slotsPanel");
const dicePanel = document.getElementById("dicePanel");
const diceResultEl = document.getElementById("diceResult");
const diceRollBtn = document.getElementById("diceRoll");
const diceSum = document.getElementById("diceSum");
const diceTable = document.querySelector(".dice-table");
const dice = [document.getElementById("dieOne"), document.getElementById("dieTwo")];
const pipLayouts = {1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]};
let activeGame = "slots";

const wheelTab = document.getElementById("wheelTab");
const shopTab = document.getElementById("shopTab");
const inventoryTab = document.getElementById("inventoryTab");
const wheelPanel = document.getElementById("wheelPanel");
const shopPanel = document.getElementById("shopPanel");
const inventoryPanel = document.getElementById("inventoryPanel");
const wheelResultEl = document.getElementById("wheelResult");
const wheelSpinBtn = document.getElementById("wheelSpin");
const shopResultEl = document.getElementById("shopResult");
const inventoryResultEl = document.getElementById("inventoryResult");
const tabEntries = [
  ["slots",slotsTab,slotsPanel,resultEl], ["dice",diceTab,dicePanel,diceResultEl],
  ["wheel",wheelTab,wheelPanel,wheelResultEl],["shop",shopTab,shopPanel,shopResultEl],
  ["fight",document.getElementById("fightTab"),document.getElementById("fightPanel"),document.getElementById("fightResult")],
  ["inventory",inventoryTab,inventoryPanel,inventoryResultEl]
];


function visibleResult() {
  return tabEntries.find(entry => entry[0] === activeGame)[3];
}
function selectGame(game, focus = false) {
  activeGame = game;
  for (const [key, tab, panel] of tabEntries) {
    const selected = key === game;
    panel.hidden = !selected;
    tab.classList.toggle("active", selected);
    tab.setAttribute("aria-selected", String(selected));
    tab.tabIndex = selected ? 0 : -1;
    if (selected && focus) tab.focus();
  }
  if (game === "shop" || game === "inventory") renderCollection();
  if (game === "fight") syncFightControls();
  if (game === "wheel") syncWheelControls();
}
for (const [key, tab] of tabEntries) {
  tab.addEventListener("click", () => selectGame(key));
  tab.addEventListener("keydown", event => {
    if (!["ArrowLeft","ArrowRight","Home","End"].includes(event.key)) return;
    event.preventDefault();
    const current = tabEntries.findIndex(e => e[0] === activeGame);
    const next = event.key === "Home" ? 0 : event.key === "End" ? tabEntries.length-1 :
      (current + (event.key === "ArrowRight" ? 1 : -1) + tabEntries.length) % tabEntries.length;
    selectGame(tabEntries[next][0], true);
  });
}


function renderDie(die, value) {
  die.dataset.value = String(value);
  die.setAttribute("aria-label", `Кость: ${value}`);
  [...die.children].forEach((pip, i) => pip.classList.toggle("on", pipLayouts[value].includes(i)));
}
for (const die of dice) {
  for (let i = 0; i < 9; i++) {
    const pip = document.createElement("span");
    pip.className = "die-pip";
    pip.setAttribute("aria-hidden", "true");
    die.appendChild(pip);
  }
  renderDie(die, 1);
}
function randomDie() { return Math.floor(Math.random() * 6) + 1; }

diceRollBtn.addEventListener("click", () => {
  if (busy) return;
  busy = true;
  syncFightControls();
  spinBtn.disabled = true;
  diceRollBtn.disabled = true;
  wheelSpinBtn.disabled = true;
  diceTable.classList.add("rolling");
  diceSum.textContent = "—";
  diceResultEl.textContent = "🎲 Кости вращаются...";
  let ticks = 0;
  const timer = setInterval(() => {
    const a = randomDie(), b = randomDie();
    renderDie(dice[0], a);
    renderDie(dice[1], b);
    if (++ticks < 10) return;
    clearInterval(timer);
    diceTable.classList.remove("rolling");
    diceSum.textContent = a + b;
    const reward = a === b ? 25 : a + b === 7 ? 15 : -10;
    const change = Math.max(-demoBalance, reward);
    demoBalance += change;
    balanceEl.textContent = demoBalance;
    diceResultEl.textContent = reward > 0
      ? `🌟 ${a === b ? "Дубль" : "Счастливая семёрка"}! +${change} монет (демо)`
      : `🐉 Неудачный бросок! −${Math.abs(change)} монет (демо)`;
    busy = false;
    spinBtn.disabled = false;
    diceRollBtn.disabled = false;
    wheelSpinBtn.disabled = false;
    persistProgress();
    if (tg?.HapticFeedback) tg.HapticFeedback.impactOccurred("light");
  }, 95);
});


// Daily wheel: ten equally likely sectors, one spin per local calendar day.
const wheelDisc = document.getElementById("wheelDisc");
const wheelDaily = document.getElementById("wheelDaily");
const wheelRewards = [500,-100,100,150,100,-100,100,150,100,-100];
const sectorDegrees = 360/wheelRewards.length;
let wheelRotation = 0;
let wheelLastDate = "";
let wheelLastResult = null;
let wheelAnimating = false;
let wheelDisplayedDate = "";
function localDateKey() {
  const d = new Date();
  return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
}
function wheelUsedToday() {
  return !!wheelLastDate && wheelLastDate >= localDateKey();
}
function wheelMessage(result) {
  if (!result) return "Сегодняшнее вращение уже использовано. Приходи завтра!";
  const reward = wheelRewards[result.sector], change = result.change;
  return reward===500 ? "👑 ДЖЕКПОТ! +500 монет" : reward>0 ?
    "🌟 Награда: +"+change+" монет" : "🐉 Ловушка! −"+Math.abs(change)+" монет";
}
function syncWheelControls() {
  const date = localDateKey(), used = wheelUsedToday();
  wheelSpinBtn.disabled = busy || used || !storageAvailable;
  wheelSpinBtn.textContent = wheelAnimating ? "КОЛЕСО ВРАЩАЕТСЯ…" : used ? "ДОСТУПНО ЗАВТРА" : "✦ КРУТИТЬ ✦";
  wheelDaily.textContent = !storageAvailable ? "Сохранение недоступно — колесо временно заблокировано" :
    used ? "Вращение использовано · новое с полуночи" : "Сегодня доступно 1 вращение";
  if (!wheelAnimating) {
    if (used && wheelDisplayedDate !== wheelLastDate) {
      wheelResultEl.textContent = wheelMessage(wheelLastResult);
      wheelDisplayedDate = wheelLastDate;
      if (wheelLastResult) {
        const target = (360-wheelLastResult.sector*sectorDegrees)%360;
        wheelRotation = target;
        wheelDisc.style.transition = "none";
        wheelDisc.style.transform = "rotate("+wheelRotation+"deg)";
      }
    } else if (!used && wheelDisplayedDate && wheelDisplayedDate !== date) {
      wheelResultEl.textContent = "Новое ежедневное вращение доступно!";
      wheelDisplayedDate = "";
    }
  }
}
function readWheelRecord(saved) {
  if (typeof saved?.wheelDay === "string" && /^\d{4}-\d{2}-\d{2}$/.test(saved.wheelDay)) {
    if (saved.wheelDay >= wheelLastDate) {
      wheelLastDate = saved.wheelDay;
      const r = saved.wheelResult;
      wheelLastResult = r && Number.isInteger(r.sector) && r.sector>=0 &&
        r.sector<wheelRewards.length && Number.isInteger(r.change) ? r : null;
    }
  }
}
wheelRewards.forEach((value,i) => {
  const label = document.createElement("span");
  label.className = "wheel-label"+(value===500?" jackpot":"");
  label.textContent = value > 0 ? "+"+value : "−"+Math.abs(value);
  const angle = i*2*Math.PI/wheelRewards.length;
  label.style.left = (50 + 36*Math.sin(angle)) + "%";
  label.style.top = (50 - 36*Math.cos(angle)) + "%";
  wheelDisc.appendChild(label);
});
wheelSpinBtn.addEventListener("click", () => {
  if (busy) return;
  // Read the latest record again before a spin to avoid a normal reload reusing it.
  try {readWheelRecord(JSON.parse(localStorage.getItem(storageKey)||"null"));}
  catch {storageAvailable=false;syncWheelControls();return;}
  if (wheelUsedToday() || !storageAvailable) {syncWheelControls();return;}
  const oldDate = wheelLastDate, oldResult = wheelLastResult, oldBalance = demoBalance;
  const sector = Math.floor(Math.random()*wheelRewards.length);
  const change = Math.max(-demoBalance,wheelRewards[sector]);
  wheelLastDate = localDateKey();
  wheelLastResult = {sector,change};
  demoBalance += change;
  busy = true;
  wheelAnimating = true;
  spinBtn.disabled = diceRollBtn.disabled = wheelSpinBtn.disabled = true;
  // Persist the result and daily entitlement before animating, even when the app is closed early.
  if (!persistProgress()) {
    wheelLastDate=oldDate;wheelLastResult=oldResult;demoBalance=oldBalance;
    busy=false;wheelAnimating=false;spinBtn.disabled=diceRollBtn.disabled=false;
    balanceEl.textContent=demoBalance;syncFightControls();syncWheelControls();
    wheelResultEl.textContent="Не удалось сохранить вращение. Попробуй позже.";
    return;
  }
  wheelResultEl.textContent = "✨ Колесо вращается...";
  const target = (360 - sector*sectorDegrees)%360;
  const delta = (target - wheelRotation%360 + 360)%360;
  wheelRotation += 360*4 + delta;
  const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
  const duration = reduced ? 0 : 3000;
  wheelDisc.style.transition = reduced ? "none" : "transform 3s cubic-bezier(.15,.64,.14,1)";
  wheelDisc.style.transform = "rotate("+wheelRotation+"deg)";
  setTimeout(() => {
    balanceEl.textContent=demoBalance;
    wheelAnimating=false;
    busy=false;
    spinBtn.disabled=diceRollBtn.disabled=false;
    wheelDisplayedDate=wheelLastDate;
    wheelResultEl.textContent=wheelMessage(wheelLastResult);
    persistProgress();
  },duration+30);
});

// Local collectible shop: explicit purchase prices, never real money.
const rarityNames = ["Обычный","Редкий","Эпический","Легендарный","Мифический","Эксклюзивный"];
const rarityColors = ["#9ec3a0","#7bb7f8","#c596ff","#f6d78a","#fa9dd6","#ffde75"];
const dragonData = [["leaf","Лесной",5000,"#58b56c","#aada75","🌿"],["moss","Моховой",6250,"#788b46","#d3c076","🍄"],["sand","Песчаный",7500,"#c99856","#ffe0a2","☀"],["river","Речной",8750,"#4ba9ac","#9ee3d6","💧"],["stone","Каменный",10000,"#818d9a","#c0d0da","◆"],["petal","Цветочный",11250,"#d886a6","#ffe1c6","✿"],["ice","Ледяной",17500,"#6da9f4","#d5faff","❄"],["storm","Грозовой",20000,"#5365bd","#e4ce6e","ϟ"],["coral","Коралловый",22500,"#f08569","#ffd9a1","✦"],["jade","Нефритовый",25000,"#288b83","#c8fbb1","◆"],["mist","Туманный",27500,"#a2afc8","#e3e3ed","☾"],["ember","Угольный",30000,"#7c5657","#ff9b59","♨"],["fire","Огненный",37500,"#df482f","#ffcd68","🔥"],["amethyst","Аметистовый",42500,"#8b4ad7","#dd9bff","◆"],["moon","Лунный",47500,"#8194db","#e6ddff","☾"],["venom","Ядовитый",52500,"#73b72c","#d9fc6b","✹"],["ocean","Океанический",57500,"#266da5","#70e1f4","≈"],["shadow","Теневой",62500,"#49405f","#c899ff","✧"],["gold","Золотой",125000,"#c9942e","#ffe6a2","♛"],["ruby","Рубиновый",140000,"#b52e58","#ffb8a5","◆"],["solar","Солнечный",155000,"#ee8d31","#fff0aa","☀"],["frost","Снежный король",170000,"#a4cedd","#f0fcff","❄"],["thunder","Владыка грома",185000,"#6356a9","#fff090","ϟ"],["obsidian","Обсидиановый",200000,"#393545","#ff8065","✦"],["nebula","Туманность",275000,"#6c4aab","#78e9fe","✧"],["galaxy","Галактический",325000,"#343e91","#ec9ff7","✦"],["void","Повелитель бездны",375000,"#3a2850","#c572fb","◈"],["aurora","Северное сияние",425000,"#3bb9a3","#fca6f4","✶"],["celestial","Небесный император",500000,"#e1bd68","#fff9dc","♛"],["eternal","Вечный дракон",750000,"#b8a0f4","#fff3bc","∞"],["hamster","Хомяк-император",5000000,"#eab16c","#ffe2a0","♛"]];
const dragonCatalog = dragonData.map(([id,name,price],index) => ({
  id,name,price,index,tier:Math.floor(index/6)
}));
const byId = new Map(dragonCatalog.map(dragon => [dragon.id,dragon]));
const shopGrid = document.getElementById("shopGrid");
const inventoryGrid = document.getElementById("inventoryGrid");
const rarityFilter = document.getElementById("rarityFilter");
const inventoryEmpty = document.getElementById("inventoryEmpty");
const favoritePortrait = document.getElementById("favoritePortrait");
const collectionCount = document.getElementById("collectionCount");
const progressFill = document.getElementById("progressFill");
const collectionProgress = document.getElementById("collectionProgress");
const storageKey = "star-arcade-demo-v4:" + (tg?.initDataUnsafe?.user?.id ?? "local");
let ownedDragons = new Set();
let favoriteDragon = null;
let storageAvailable = true;

function restoreProgress() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || "null");
    if (saved && typeof saved === "object") {
      if (Number.isSafeInteger(saved.balance) && saved.balance>=0) demoBalance = saved.balance;
      if (Array.isArray(saved.owned)) ownedDragons = new Set(saved.owned.filter(id => byId.has(id)));
      if (ownedDragons.has(saved.favorite)) favoriteDragon = saved.favorite;
      readWheelRecord(saved);
    }
  } catch { storageAvailable = false; }
  balanceEl.textContent = demoBalance;
  updateFavorite();
}
function persistProgress() {
  try {
    // Do not discard a newer daily record after switching another game/tab.
    readWheelRecord(JSON.parse(localStorage.getItem(storageKey)||"null"));
    localStorage.setItem(storageKey,JSON.stringify({balance:demoBalance,owned:[...ownedDragons],favorite:favoriteDragon,wheelDay:wheelLastDate,wheelResult:wheelLastResult}));
    storageAvailable = true;
  } catch { storageAvailable = false; }
  if (activeGame === "shop" || activeGame === "inventory") renderCollection();
  syncFightControls();
  syncWheelControls();
  return storageAvailable;
}
function spritePosition(dragon) {
  return dragon.id === "hamster" ? "center" : (dragon.index%6*20)+"% "+(dragon.tier*25)+"%";
}
function updateFavorite() {
  const dragon = byId.get(favoriteDragon);
  favoritePortrait.hidden = !dragon;
  favoritePortrait.classList.toggle("hamster-portrait",dragon?.id === "hamster");
  if (dragon) {
    favoritePortrait.style.backgroundPosition = spritePosition(dragon);
    favoritePortrait.title = dragon.name;
    favoritePortrait.setAttribute("aria-label","Любимый дракон: "+dragon.name);
    favoritePortrait.setAttribute("role","img");
  }
}
function makeCard(dragon,inventory) {
  const owned = ownedDragons.has(dragon.id);
  const equipped = favoriteDragon === dragon.id;
  const disabled = busy || (inventory ? equipped : owned || demoBalance < dragon.price);
  const label = inventory ? equipped ? "Выбран" : "Выбрать" : owned ? "Куплен" :
    demoBalance < dragon.price ? "🪙 "+dragon.price.toLocaleString("ru-RU")+" · мало монет" : "Купить · 🪙 "+dragon.price.toLocaleString("ru-RU");
  return `<article class="dragon-card${dragon.id === "hamster" ? " hamster-card" : ""}" style="--rarity:${rarityColors[dragon.tier]}">
    <div class="dragon-portrait${dragon.id === "hamster" ? " hamster-portrait" : ""}" role="img" aria-label="${dragon.name}" style="background-position:${spritePosition(dragon)}"></div>
    <h2>${dragon.name}</h2><p class="dragon-rarity">${rarityNames[dragon.tier]}</p>
    <button type="button" class="dragon-buy${equipped && inventory ? " equipped":""}" data-dragon="${dragon.id}" ${disabled ? "disabled":""}>${label}</button>
  </article>`;
}
function renderCollection() {
  const filter = rarityFilter.value || "all";
  shopGrid.innerHTML = dragonCatalog.filter(d => filter==="all" || d.tier===Number(filter)).map(d => makeCard(d,false)).join("");
  inventoryGrid.innerHTML = dragonCatalog.filter(d => ownedDragons.has(d.id)).map(d => makeCard(d,true)).join("");
  inventoryEmpty.hidden = ownedDragons.size>0;
  collectionCount.textContent = ownedDragons.size+" / "+dragonCatalog.length;
  progressFill.style.width = (ownedDragons.size/dragonCatalog.length*100)+"%";
  collectionProgress.setAttribute("aria-valuenow",String(ownedDragons.size));
  if (!storageAvailable) visibleResult().textContent = "Сохранение на устройстве недоступно.";
}
function buyDragon(id) {
  if (busy) return;
  const dragon = byId.get(id);
  if (!dragon || ownedDragons.has(id)) return;
  if (demoBalance < dragon.price) {
    shopResultEl.textContent = "Не хватает виртуальных монет.";
    return;
  }
  demoBalance -= dragon.price;
  ownedDragons.add(id);
  if (!favoriteDragon) favoriteDragon = id;
  balanceEl.textContent = demoBalance;
  updateFavorite();
  shopResultEl.textContent = "🐉 "+dragon.name+" теперь в инвентаре!";
  persistProgress();
}
function equipDragon(id) {
  if (busy) return;
  if (!ownedDragons.has(id)) return;
  favoriteDragon = id;
  updateFavorite();
  inventoryResultEl.textContent = "✨ Любимый дракон: "+byId.get(id).name;
  persistProgress();
}
shopGrid.addEventListener("click",event => {
  const button = event.target.closest("button[data-dragon]");
  if (button && !button.disabled) buyDragon(button.dataset.dragon);
});
inventoryGrid.addEventListener("click",event => {
  const button = event.target.closest("button[data-dragon]");
  if (button && !button.disabled) equipDragon(button.dataset.dragon);
});
rarityFilter.addEventListener("change",renderCollection);
document.getElementById("goShop").addEventListener("click",()=>selectGame("shop"));

// Cartoon dragon arena: fixed demo-coin stake and equal odds.
const FIGHT_STAKE = 250, FIGHT_PAYOUT = 500;
const fightArena = document.getElementById("fightArena");
const fightStart = document.getElementById("fightStart");
const fightResult = document.getElementById("fightResult");
const fighterCards = {red:document.getElementById("fighterRed"),blue:document.getElementById("fighterBlue")};
const fighterLabels = {red:document.getElementById("redSelect"),blue:document.getElementById("blueSelect")};
const fighterNames = {red:byId.get("fire").name,blue:byId.get("ice").name};
let selectedFighter = null;

function syncFightControls() {
  fightStart.disabled = busy || !selectedFighter || demoBalance < FIGHT_STAKE;
  for (const [id,card] of Object.entries(fighterCards)) {
    card.disabled = busy;
    card.setAttribute("aria-pressed",String(id===selectedFighter));
    fighterLabels[id].textContent = id===selectedFighter ? "Твой выбор" : "Выбрать";
  }
}
function selectFighter(id) {
  if (busy) return;
  selectedFighter = id;
  for (const card of Object.values(fighterCards)) card.classList.remove("winner","loser");
  fightResult.textContent = demoBalance < FIGHT_STAKE
    ? "Нужно 250 игровых монет для боя."
    : "Твой выбор — "+fighterNames[id]+". Ставка: 250 монет.";
  syncFightControls();
}
for (const [id,card] of Object.entries(fighterCards)) {
  card.addEventListener("click",()=>selectFighter(id));
}
fightStart.addEventListener("click",()=>{
  if (busy || !selectedFighter || demoBalance < FIGHT_STAKE) return;
  const choice = selectedFighter;
  const winner = Math.random() < 0.5 ? "red" : "blue";
  const won = winner===choice;
  const before = demoBalance;
  busy = true;
  spinBtn.disabled = diceRollBtn.disabled = wheelSpinBtn.disabled = true;
  for (const card of Object.values(fighterCards)) card.classList.remove("winner","loser");
  fightArena.classList.add("fighting");
  fightResult.textContent = "🔥 Огненный и Ледяной драконы на арене!";
  // Settle and persist immediately: leaving mid-animation cannot cancel a loss.
  demoBalance = before-FIGHT_STAKE+(won?FIGHT_PAYOUT:0);
  balanceEl.textContent = before-FIGHT_STAKE;
  persistProgress();
  const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
  setTimeout(()=>{
    fightArena.classList.remove("fighting");
    fighterCards[winner].classList.add("winner");
    fighterCards[winner==="red"?"blue":"red"].classList.add("loser");
    balanceEl.textContent = demoBalance;
    fightResult.textContent = won ? "🏆 "+fighterNames[winner]+" победил! +250 монет (чистый выигрыш)"
      : "🐉 "+fighterNames[winner]+" победил. −250 монет";
    busy = false;
    spinBtn.disabled = diceRollBtn.disabled = wheelSpinBtn.disabled = false;
    persistProgress();
    if (tg?.HapticFeedback) tg.HapticFeedback.impactOccurred("light");
  },reduced?30:2400);
});

restoreProgress();
renderCollection();
syncFightControls();
syncWheelControls();
setInterval(syncWheelControls,30000);
window.addEventListener?.("focus",syncWheelControls);
