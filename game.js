const canvas = document.querySelector("#game");
const context = canvas.getContext("2d");
const coinCount = document.querySelector("#coin-count");
const gameMessage = document.querySelector("#game-message");
const restartButton = document.querySelector("#restart");

const worldWidth = 2900;
const groundY = 460;
const gravity = 1550;
const platforms = [
  { x: 0, y: groundY, width: 610 },
  { x: 750, y: groundY, width: 650 },
  { x: 1550, y: groundY, width: 590 },
  { x: 2290, y: groundY, width: 610 },
  { x: 300, y: 365, width: 150 },
  { x: 850, y: 350, width: 160 },
  { x: 1110, y: 285, width: 145 },
  { x: 1660, y: 360, width: 150 },
  { x: 1930, y: 300, width: 170 },
  { x: 2420, y: 355, width: 150 },
];

const coins = [
  { x: 380, y: 320, collected: false },
  { x: 1178, y: 240, collected: false },
  { x: 2005, y: 255, collected: false },
];

const goal = { x: 2770, y: groundY - 92, width: 18, height: 92 };
const player = { x: 72, y: groundY - 44, width: 32, height: 44, vx: 0, vy: 0, grounded: true };
const input = { left: false, right: false, jump: false };

let cameraX = 0;
let previousTime = 0;
let finished = false;
let goalHinted = false;
let messageTimer;

function showMessage(text) {
  gameMessage.textContent = text;
  clearTimeout(messageTimer);
  messageTimer = setTimeout(() => {
    if (!finished) gameMessage.textContent = "コインを3枚集めて、ゴールを目指そう！";
  }, 1800);
}

function resetGame() {
  player.x = 72;
  player.y = groundY - player.height;
  player.vx = 0;
  player.vy = 0;
  player.grounded = true;
  cameraX = 0;
  finished = false;
  goalHinted = false;
  coins.forEach((coin) => (coin.collected = false));
  coinCount.textContent = "コイン 0 / 3";
  gameMessage.textContent = "コインを3枚集めて、ゴールを目指そう！";
}

function setKey(code, pressed) {
  if (["ArrowLeft", "KeyA"].includes(code)) input.left = pressed;
  if (["ArrowRight", "KeyD"].includes(code)) input.right = pressed;
  if (["ArrowUp", "Space", "KeyW"].includes(code)) input.jump = pressed;
}

window.addEventListener("keydown", (event) => {
  if (["ArrowLeft", "ArrowRight", "ArrowUp", "Space"].includes(event.code)) event.preventDefault();
  setKey(event.code, true);
});

window.addEventListener("keyup", (event) => setKey(event.code, false));
window.addEventListener("blur", () => {
  input.left = false;
  input.right = false;
  input.jump = false;
});

document.querySelectorAll("[data-control]").forEach((button) => {
  const control = button.dataset.control;
  const setPressed = (pressed) => {
    if (control === "left") input.left = pressed;
    if (control === "right") input.right = pressed;
    if (control === "jump") input.jump = pressed;
  };

  button.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    button.setPointerCapture(event.pointerId);
    setPressed(true);
  });
  button.addEventListener("pointerup", () => setPressed(false));
  button.addEventListener("pointercancel", () => setPressed(false));
  button.addEventListener("lostpointercapture", () => setPressed(false));
});

restartButton.addEventListener("click", resetGame);

function update(delta) {
  if (finished) return;

  const previousBottom = player.y + player.height;
  const direction = Number(input.right) - Number(input.left);
  player.vx = direction * 290;

  if (input.jump && player.grounded) {
    player.vy = -610;
    player.grounded = false;
  }

  player.x = Math.max(0, Math.min(worldWidth - player.width, player.x + player.vx * delta));
  player.vy += gravity * delta;
  player.y += player.vy * delta;
  player.grounded = false;

  for (const platform of platforms) {
    const overlapsX = player.x + player.width > platform.x && player.x < platform.x + platform.width;
    const crossedTop = previousBottom <= platform.y && player.y + player.height >= platform.y;
    if (overlapsX && crossedTop && player.vy >= 0) {
      player.y = platform.y - player.height;
      player.vy = 0;
      player.grounded = true;
    }
  }

  if (player.y > canvas.height + 100) {
    player.x = Math.max(0, player.x - 100);
    player.y = groundY - player.height - 30;
    player.vy = 0;
    showMessage("落下！少し戻って再スタート");
  }

  for (const coin of coins) {
    if (!coin.collected && Math.hypot(player.x + player.width / 2 - coin.x, player.y + player.height / 2 - coin.y) < 35) {
      coin.collected = true;
      const collectedCount = coins.filter((item) => item.collected).length;
      coinCount.textContent = `コイン ${collectedCount} / ${coins.length}`;
      showMessage("コインをゲット！");
    }
  }

  const reachedGoal =
    player.x + player.width > goal.x &&
    player.x < goal.x + goal.width + 26 &&
    player.y + player.height > goal.y;
  if (reachedGoal) {
    if (coins.every((coin) => coin.collected)) {
      finished = true;
      gameMessage.textContent = "クリア！おめでとう！「最初から」で再プレイ";
    } else if (!goalHinted) {
      goalHinted = true;
      showMessage("ゴールは目前！コインを全部集めよう");
    }
  } else {
    goalHinted = false;
  }

  cameraX = Math.max(0, Math.min(worldWidth - canvas.width, player.x - canvas.width * 0.38));
}

function drawBackground() {
  const sky = context.createLinearGradient(0, 0, 0, canvas.height);
  sky.addColorStop(0, "#83c9e8");
  sky.addColorStop(1, "#d0eff1");
  context.fillStyle = sky;
  context.fillRect(0, 0, canvas.width, canvas.height);

  context.fillStyle = "#a8d7cb";
  for (let index = 0; index < 8; index += 1) {
    const x = index * 190 - (cameraX * 0.2) % 190;
    context.beginPath();
    context.moveTo(x - 70, groundY);
    context.lineTo(x + 55, 190 + (index % 3) * 35);
    context.lineTo(x + 180, groundY);
    context.fill();
  }

  context.fillStyle = "#78bd98";
  for (let index = 0; index < 7; index += 1) {
    const x = index * 240 - (cameraX * 0.38) % 240;
    context.beginPath();
    context.ellipse(x + 65, 405, 150, 100, 0, Math.PI, 0);
    context.fill();
  }
}

function draw() {
  drawBackground();
  context.save();
  context.translate(-cameraX, 0);

  for (const platform of platforms) {
    context.fillStyle = "#73513f";
    context.fillRect(platform.x, platform.y, platform.width, canvas.height - platform.y + 100);
    context.fillStyle = "#57a568";
    context.fillRect(platform.x, platform.y, platform.width, 12);
    context.fillStyle = "#6db878";
    for (let x = platform.x + 14; x < platform.x + platform.width; x += 38) {
      context.fillRect(x, platform.y + 27, 16, 5);
    }
  }

  for (const coin of coins) {
    if (coin.collected) continue;
    context.fillStyle = "#ffca48";
    context.beginPath();
    context.arc(coin.x, coin.y, 13, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = "#fff0a8";
    context.lineWidth = 4;
    context.stroke();
    context.fillStyle = "#fff8d7";
    context.fillRect(coin.x - 2, coin.y - 7, 4, 14);
  }

  context.fillStyle = "#f4f4ed";
  context.fillRect(goal.x, goal.y, goal.width, goal.height);
  context.fillStyle = "#ff755e";
  context.beginPath();
  context.moveTo(goal.x + goal.width, goal.y + 4);
  context.lineTo(goal.x + goal.width + 55, goal.y + 23);
  context.lineTo(goal.x + goal.width, goal.y + 42);
  context.fill();

  context.fillStyle = "#283d62";
  context.fillRect(player.x, player.y + 9, player.width, player.height - 9);
  context.fillStyle = "#f0bb91";
  context.fillRect(player.x + 5, player.y, player.width - 10, 18);
  context.fillStyle = "#fff";
  context.fillRect(player.x + 20, player.y + 5, 5, 6);
  context.fillStyle = "#27374f";
  context.fillRect(player.x + 22, player.y + 7, 2, 3);
  context.fillStyle = "#f3ce58";
  context.fillRect(player.x + 3, player.y + player.height - 5, 12, 7);
  context.fillRect(player.x + 18, player.y + player.height - 5, 12, 7);

  context.restore();
}

function frame(time) {
  const delta = Math.min((time - previousTime) / 1000 || 0, 1 / 30);
  previousTime = time;
  update(delta);
  draw();
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
