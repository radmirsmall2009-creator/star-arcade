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
      if (tg?.HapticFeedback) tg.HapticFeedback.impactOccurred("light");
    }
  }, 95);
});

document.getElementById("walletTab").addEventListener("click", () => {
  resultEl.textContent = `🪙 Демо-баланс: ${demoBalance} монет`;
});
document.getElementById("bonusTab").addEventListener("click", () => {
  resultEl.textContent = "🎁 Ежедневный бонус подключим к аккаунту бота на следующем этапе.";
});
document.getElementById("historyTab").addEventListener("click", () => {
  resultEl.textContent = "📜 История раундов появится после подключения базы бота.";
});
