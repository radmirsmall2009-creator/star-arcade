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
  spinBtn.disabled = true;
  diceRollBtn.disabled = true;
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
      if (tg?.HapticFeedback) tg.HapticFeedback.impactOccurred("light");
    }
  }, 95);
});

document.getElementById("walletTab").addEventListener("click", () => {
  visibleResult().textContent = `🪙 Демо-баланс: ${demoBalance} монет`;
});
document.getElementById("bonusTab").addEventListener("click", () => {
  visibleResult().textContent = "🎁 Ежедневный бонус подключим к аккаунту бота на следующем этапе.";
});
document.getElementById("historyTab").addEventListener("click", () => {
  visibleResult().textContent = "📜 История раундов появится после подключения базы бота.";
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

function visibleResult() {
  return activeGame === "dice" ? diceResultEl : resultEl;
}

function selectGame(game, focus = false) {
  activeGame = game;
  const isDice = game === "dice";
  slotsPanel.hidden = isDice;
  dicePanel.hidden = !isDice;
  for (const [tab, selected] of [[slotsTab, !isDice], [diceTab, isDice]]) {
    tab.classList.toggle("active", selected);
    tab.setAttribute("aria-selected", String(selected));
    tab.tabIndex = selected ? 0 : -1;
    if (selected && focus) tab.focus();
  }
}
slotsTab.addEventListener("click", () => selectGame("slots"));
diceTab.addEventListener("click", () => selectGame("dice"));
for (const tab of [slotsTab, diceTab]) {
  tab.addEventListener("keydown", event => {
    if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) {
      event.preventDefault();
      selectGame(event.key === "Home" ? "slots" : event.key === "End" ? "dice" :
        activeGame === "slots" ? "dice" : "slots", true);
    }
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
  spinBtn.disabled = true;
  diceRollBtn.disabled = true;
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
    const reward = a === b ? 25 : a + b === 7 ? 15 : 0;
    demoBalance += reward;
    balanceEl.textContent = demoBalance;
    diceResultEl.textContent = reward
      ? `🌟 ${a === b ? "Дубль" : "Счастливая семёрка"}! +${reward} монет (демо)`
      : "🐉 Без комбинации. Попробуй ещё раз!";
    busy = false;
    spinBtn.disabled = false;
    diceRollBtn.disabled = false;
    if (tg?.HapticFeedback) tg.HapticFeedback.impactOccurred("light");
  }, 95);
});
