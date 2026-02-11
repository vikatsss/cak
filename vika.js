const STAGES = ['shape', 'batter', 'icing', 'topping', 'finish'];
const POSITIONS = [10, 35, 60, 85, 110]; // Percentages on belt

// --- Quiz Data (Level 1) ---
const QUIZ_DATA = [
  {
    question: "Gdzie w Rabce-Zdroju mieszka Święty Mikołaj?",
    options: ["W Parku Zdrojowym", "W Rabkolandzie (Muzeum Orderu Uśmiechu)", "Na Luboniu Wielkim"],
    correct: 1 // Index 1
  },
  {
    question: "Jak nazywa się słynny rabczański teatr lalek?",
    options: ["Rabcio", "Kubusia Puchatka", "Bajka"],
    correct: 0
  }
];

let gameState = {
  currentStageIndex: 0,
  score: 0,
  timeLeft: 90,
  target: {},
  currentCake: { shape: null, batter: null, icing: null, topping: null },
  timerInterval: null,
  level: 1, // 1=Quiz, 2=Decorating, 3=Rush
  quizIndex: 0
};

// --- Initialization ---
console.log("vika.js initialized");

function closeRulesAndStart() {
  document.getElementById('rules-modal').classList.add('hidden');
  startQuizLevel();
}

function startQuizLevel() {
  gameState.level = 1;
  // Pick a random question different from the last one (if possible)
  let newIndex;
  do {
    newIndex = Math.floor(Math.random() * QUIZ_DATA.length);
  } while (QUIZ_DATA.length > 1 && newIndex === gameState.quizIndex);

  gameState.quizIndex = newIndex;

  const q = QUIZ_DATA[gameState.quizIndex];
  document.getElementById('quiz-question').innerText = q.question;

  const buttons = document.querySelectorAll('#quiz-question-container button');
  buttons.forEach((btn, idx) => {
    btn.innerText = q.options[idx];
  });

  document.getElementById('quiz-modal').classList.remove('hidden');
}

function checkAnswer(selectedIndex) {
  const q = QUIZ_DATA[gameState.quizIndex];
  if (selectedIndex === q.correct) {
    showNotification("Brawo! Poprawna odpowiedź! 🎓", 1500);
    setTimeout(() => {
      document.getElementById('quiz-modal').classList.add('hidden');
      startDecoratorLevel();
    }, 1000);
  } else {
    showNotification("ZŁA ODPOWIEDŹ! Spróbuj jeszcze raz ❌", 2000, true);
    // On wrong answer, wait briefly then show a new question
    setTimeout(() => {
      startQuizLevel();
    }, 2000);
  }
}

function startDecoratorLevel() {
  gameState.level = 2;
  gameState.score = 0;
  gameState.timeLeft = 90;
  gameState.currentStageIndex = 0;

  updateScoreUI();
  generateTarget();
  resetPlayerCake();

  clearInterval(gameState.timerInterval);
  gameState.timerInterval = setInterval(() => {
    gameState.timeLeft--;
    document.getElementById("timer").innerText = gameState.timeLeft;
    if (gameState.timeLeft <= 0) {
      endGame();
    }
  }, 1000);
}

// --- Core Game Logic ---
function generateTarget() {
  // Theme: Folk / Cafe
  // Shapes: Classic (Square, Circle, Heart)
  const shapes = ['square', 'circle', 'heart'];
  const batters = ['vanilla', 'chocolate', 'strawberry'];
  const icings = ['chocolate', 'vanilla', 'berry'];
  // Toppings: Added Parzenica as a folk decoration
  const toppings = ['sprinkles', 'cherry', 'parzenica'];

  gameState.target = {
    shape: shapes[Math.floor(Math.random() * shapes.length)],
    batter: batters[Math.floor(Math.random() * batters.length)],
    icing: icings[Math.floor(Math.random() * icings.length)],
    topping: toppings[Math.floor(Math.random() * toppings.length)]
  };

  renderCake(gameState.target, document.getElementById("target-cake"));
  updateTargetDescription(gameState.target);
}

function updateTargetDescription(t) {
  const flavorMap = {
    'vanilla': 'Ciasto Waniliowe', 'chocolate': 'Ciasto Czekoladowe', 'strawberry': 'Ciasto Truskawkowe'
  };
  const shapeMap = {
    'square': 'Kwadrat', 'circle': 'Koło', 'heart': 'Serce'
  };
  const icingMap = {
    'chocolate': 'Polewa: Czekoladowa', 'vanilla': 'Polewa: Waniliowa', 'berry': 'Polewa: Jagodowa'
  };
  const toppingMap = {
    'sprinkles': 'Dodatek: Posypka', 'cherry': 'Dodatek: Wiśnia', 'parzenica': 'Dodatek: Parzenica'
  };

  const desc = `
    <strong>${shapeMap[t.shape]}</strong><br>
    ${flavorMap[t.batter]}<br>
    <span style="font-size:0.75rem; color:#d81b60">${icingMap[t.icing]}</span><br>
    <span style="font-size:0.75rem; color:#2e7d32">${toppingMap[t.topping]}</span>
  `;

  const el = document.getElementById('target-description');
  if (el) el.innerHTML = desc;
}

function resetPlayerCake() {
  gameState.currentCake = { shape: null, batter: null, icing: null, topping: null };
  gameState.currentStageIndex = 0;
  updateCakeVisuals();
  updateConveyorPosition();
  updateActiveStation();
}

function updateActiveStation() {
  // Remove active class from all
  document.querySelectorAll('.control-group').forEach(el => el.classList.remove('active-station'));

  // Add to current
  const stations = ['ctrl-shape', 'ctrl-batter', 'ctrl-icing', 'ctrl-topping'];
  if (gameState.currentStageIndex < stations.length) {
    const activeId = stations[gameState.currentStageIndex];
    const el = document.getElementById(activeId);
    if (el) el.classList.add('active-station');
  }
}

// --- Interaction ---
function setShape(shape) {
  if (gameState.currentStageIndex !== 0) return;
  gameState.currentCake.shape = shape;
  updateCakeVisuals();
  setTimeout(advanceCake, 500);
}

function setBatter(batter) {
  if (gameState.currentStageIndex !== 1) return;
  gameState.currentCake.batter = batter;
  updateCakeVisuals();
  setTimeout(advanceCake, 500);
}

function setIcing(icing) {
  if (gameState.currentStageIndex !== 2) return;
  gameState.currentCake.icing = icing;
  updateCakeVisuals();
  setTimeout(advanceCake, 500);
}

function setTopping(topping) {
  if (gameState.currentStageIndex !== 3) return;
  gameState.currentCake.topping = topping;
  updateCakeVisuals();
  setTimeout(advanceCake, 500);
}

function advanceCake() {
  if (gameState.timeLeft <= 0) return;

  if (gameState.currentStageIndex === 0 && !gameState.currentCake.shape) {
    showNotification("Wybierz kształt!", 1500);
    return;
  }
  if (gameState.currentStageIndex === 1 && !gameState.currentCake.batter) {
    showNotification("Wybierz ciasto!", 1500);
    return;
  }

  gameState.currentStageIndex++;

  if (gameState.currentStageIndex >= 4) {
    checkWinCondition();
    setTimeout(resetPlayerCake, 1000);
  } else {
    updateConveyorPosition();
    updateActiveStation();
  }
}

// --- Rendering ---
function updateConveyorPosition() {
  const cakeEl = document.getElementById("player-cake");
  const pos = POSITIONS[gameState.currentStageIndex];
  cakeEl.style.left = pos + "%";
}

function updateCakeVisuals() {
  renderCake(gameState.currentCake, document.getElementById("player-cake"));
}

function renderCake(data, container) {
  container.innerHTML = '';

  if (data.shape) {
    // --- Batter (Base) ---
    let baseFile = `base-${data.shape}.svg`;
    if (data.batter === 'chocolate') baseFile = `base-${data.shape}-chocolate.svg`;
    if (data.batter === 'strawberry') baseFile = `base-${data.shape}-strawberry.svg`;

    const base = document.createElement('img');
    base.src = baseFile;
    base.className = 'layer-base';
    base.style.filter = 'none'; // Ensure no old filters applied
    container.appendChild(base);

    // --- Icing ---
    if (data.icing) {
      let icingFile = `icing-${data.shape}.svg`; // Default (Vanillla/White)
      if (data.icing === 'chocolate') icingFile = `icing-${data.shape}-chocolate.svg`;
      if (data.icing === 'berry') icingFile = `icing-${data.shape}-berry.svg`;

      const icing = document.createElement('img');
      icing.src = icingFile;
      icing.className = 'layer-icing';
      icing.style.filter = 'none';
      container.appendChild(icing);
    }

    if (data.topping) {
      let toppingFile = `top-${data.topping}.svg`;
      const topImg = document.createElement('img');
      topImg.src = toppingFile;
      topImg.className = `layer-topping topping-${data.topping}`;
      container.appendChild(topImg);
    }
  }
}

// --- Win/Score Logic ---
function checkWinCondition() {
  const t = gameState.target;
  const p = gameState.currentCake;

  let match = true;
  if (t.shape !== p.shape) match = false;
  if (t.batter !== p.batter) match = false;
  if (t.icing !== p.icing) match = false;
  if (t.topping !== p.topping) match = false;

  if (match) {
    showNotification("Precyzja! Idealny wyrób! +10 pkt", 2000);
    gameState.score += 10;

    if (gameState.score >= 50 && gameState.level < 3) {
      gameState.level = 3;
      showNotification("RUCH W KAWIARNI! Zamówienia przyspieszają! 🔥", 3000);
    }

    if (gameState.score >= 20) {
      winGame();
      return;
    }

    generateTarget();
  } else {
    showNotification("Niestety, to nie ten wzór. Spróbuj poprawić.", 2000);
  }
  updateScoreUI();
}

function updateScoreUI() {
  document.getElementById("score").innerText = gameState.score;
  const levelEl = document.getElementById("level");
  if (levelEl) levelEl.innerText = gameState.level;
}

function endGame() {
  clearInterval(gameState.timerInterval);
  showNotification(`Koniec czasu konkursu! Wynik: ${gameState.score}`, 5000);
}

function winGame() {
  clearInterval(gameState.timerInterval);

  // 1. Send Score to Parent (Integration Standard)
  if (window.parent) {
    window.parent.postMessage({
      type: 'GAME_SCORE',
      score: gameState.score
    }, '*');
  }

  // 2. Show the phone input form in the modal
  const modal = document.getElementById('reward-modal');
  if (modal) {
    modal.classList.remove('hidden');
    const form = document.getElementById('reward-form');
    const display = document.getElementById('reward-display');
    if (form) form.classList.remove('hidden');
    if (display) display.classList.add('hidden');
  }

  showNotification("🎉 GRATULACJE! 🎉 Podaj numer telefonu po nagrodę.", 3000);
}

async function claimCoupon() {
  const phoneInput = document.getElementById('user-phone');
  const phone = phoneInput ? phoneInput.value.trim() : "";

  if (!phone || phone.length < 9) {
    showNotification("Proszę podać poprawny numer telefonu!", 2000, true);
    return;
  }

  try {
    const response = await fetch('/api/win', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: phone })
    });

    const data = await response.json();

    if (data.code) {
      // Show the coupon
      document.getElementById('reward-form').classList.add('hidden');
      document.getElementById('reward-display').classList.remove('hidden');
      document.getElementById('final-code').innerText = data.code;

      // Format Date
      if (data.expires_at) {
        const date = new Date(data.expires_at);
        document.getElementById('expiry-date').innerText = date.toLocaleString();
      }

      showNotification("Kupon wygenerowany pomyślnie!", 2000);
    } else {
      showNotification("Błąd: " + (data.error || "Nie udało się wygenerować kuponu."), 3000, true);
    }
  } catch (err) {
    console.error("Fetch error:", err);
    showNotification("Błąd połączenia z serwerem.", 3000, true);
  }
}

// Function to notify parent to close (Integration Standard)
function closeGame() {
  if (window.parent) {
    window.parent.postMessage({ type: 'GAME_CLOSE' }, '*');
  }
}

function showNotification(message, duration = 2000, isError = false) {
  const notifEl = document.getElementById('notification-area');
  const msgEl = document.getElementById('notification-message');

  if (!notifEl || !msgEl) return;

  msgEl.innerText = message;

  if (isError) {
    notifEl.classList.add('error');
  } else {
    notifEl.classList.remove('error');
  }

  notifEl.classList.remove('hidden');

  setTimeout(() => {
    notifEl.classList.add('hidden');
  }, duration);
}

window.startGame = closeRulesAndStart;
window.claimCoupon = claimCoupon;
window.closeGame = closeGame;
