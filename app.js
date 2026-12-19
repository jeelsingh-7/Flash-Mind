// Flash Mind - a Simon Says memory game
// Written in simple, beginner-friendly JavaScript.

// ---------------------------------------------------
// 1. BASIC DATA
// ---------------------------------------------------
let colors = ["yellow", "red", "purple", "green"];

// Settings for each difficulty
// flashTime = how long a colour stays lit, gap = pause between colours
// baseTime and extraTime are used in Time Challenge: baseTime + (level * extraTime) seconds
let difficulties = {
    easy: { name: "Easy", flashTime: 450, gap: 850, baseTime: 8, extraTime: 2, multiplier: 1 },
    medium: { name: "Medium", flashTime: 350, gap: 650, baseTime: 6, extraTime: 1.5, multiplier: 1.5 },
    hard: { name: "Hard", flashTime: 250, gap: 450, baseTime: 4, extraTime: 1, multiplier: 2 }
};

// Each colour has its own sound
let sounds = {
    red: { pitch: 330, wave: "sine" },
    yellow: { pitch: 262, wave: "triangle" },
    green: { pitch: 392, wave: "square" },
    purple: { pitch: 440, wave: "sawtooth" }
};

// Achievement badges
let badgeList = [
    { id: "beginner", icon: "🌱", name: "Beginner", text: "Clear level 3" },
    { id: "master", icon: "🧠", name: "Memory Master", text: "Clear level 8" },
    { id: "genius", icon: "👑", name: "Genius", text: "Clear level 15" },
    { id: "timer", icon: "⏱️", name: "Time Warrior", text: "Clear level 6 in Time Challenge" }
];

// ---------------------------------------------------
// 2. GAME VARIABLES
// ---------------------------------------------------
let gameState = "home";      // "home", "playing", "paused" or "over"
let difficulty = "medium";
let mode = "classic";        // "classic" or "time"

let gameSeq = [];            // the pattern made by the computer
let userSeq = [];            // what the player has pressed so far
let level = 0;
let score = 0;

let canClick = false;        // true only when it is the player's turn
let wasWaitingForPlayer = false;
let sequenceId = 0;          // changes every time a new sequence starts (used to cancel the old one)
let nextLevelTimer = null;

let timerInterval = null;
let timeLeft = 0;            // seconds left in Time Challenge
let totalTime = 0;
let soundOn = true;
let audioContext = null;

// ---------------------------------------------------
// 3. GET ELEMENTS FROM THE PAGE
// ---------------------------------------------------
let homeScreen = document.querySelector("#homeScreen");
let gameScreen = document.querySelector("#gameScreen");
let overScreen = document.querySelector("#overScreen");
let pauseOverlay = document.querySelector("#pauseOverlay");

let pad = document.querySelector("#pad");
let levelText = document.querySelector("#levelVal");
let scoreText = document.querySelector("#scoreVal");
let highText = document.querySelector("#highVal");
let modeText = document.querySelector("#modeVal");
let statusText = document.querySelector("#statusText");
let progressText = document.querySelector("#progressText");
let progressFill = document.querySelector("#progressFill");

let timerBox = document.querySelector("#timerWrap");
let timerText = document.querySelector("#timerText");
let timerFill = document.querySelector("#timerFill");

let leaderboardList = document.querySelector("#leaderboard");
let badgeBox = document.querySelector("#badges");
let toastBox = document.querySelector("#toasts");
let soundBtn = document.querySelector("#soundBtn");
let themeSelect = document.querySelector("#themeSelect");

let overReason = document.querySelector("#overReason");
let newHighText = document.querySelector("#newHigh");
let finalScore = document.querySelector("#finalScore");
let finalHigh = document.querySelector("#finalHigh");
let finalLevel = document.querySelector("#finalLevel");
let rankText = document.querySelector("#rankText");

// ---------------------------------------------------
// 4. SAVING AND LOADING (localStorage)
// ---------------------------------------------------
function saveData(name, value) {
    localStorage.setItem("flashmind_" + name, JSON.stringify(value));
}

function loadData(name, defaultValue) {
    let saved = localStorage.getItem("flashmind_" + name);
    if (saved === null) {
        return defaultValue;
    }
    try {
        return JSON.parse(saved);
    } catch (error) {
        return defaultValue;
    }
}

// ---------------------------------------------------
// 5. SMALL HELPER FUNCTIONS
// ---------------------------------------------------
// Show a small message at the top of the screen
function showMessage(text, type) {
    let box = document.createElement("div");
    box.className = "toast " + (type || "");
    box.innerText = text;
    toastBox.appendChild(box);

    setTimeout(function () {
        box.remove();
    }, 3000);
}

// Play a beep sound
function playSound(pitch, length, wave, volume) {
    if (soundOn == false) {
        return;
    }
    if (audioContext == null) {
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
    }
    let oscillator = audioContext.createOscillator();
    let gain = audioContext.createGain();

    oscillator.type = wave;
    oscillator.frequency.value = pitch;
    gain.gain.setValueAtTime(volume, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + length);

    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start();
    oscillator.stop(audioContext.currentTime + length);
}

function playColorSound(color) {
    playSound(sounds[color].pitch, 0.3, sounds[color].wave, 0.15);
}

// Switch between screens
function showScreen(name) {
    gameState = name;

    homeScreen.classList.remove("active");
    gameScreen.classList.remove("active");
    overScreen.classList.remove("active");
    pauseOverlay.hidden = true;

    if (name == "home") {
        homeScreen.classList.add("active");
    } else if (name == "playing") {
        gameScreen.classList.add("active");
    } else if (name == "paused") {
        gameScreen.classList.add("active");
        pauseOverlay.hidden = false;
    } else if (name == "over") {
        overScreen.classList.add("active");
    }
    window.scrollTo(0, 0);
}

// Lock or unlock the colour buttons
function lockButtons(lock) {
    if (lock) {
        pad.classList.add("locked");
    } else {
        pad.classList.remove("locked");
    }
}

// Flash a button (className is "flash" for the computer, "userFlash" for the player)
function flashButton(color, className, time) {
    let button = document.getElementById(color);
    button.classList.add(className);
    setTimeout(function () {
        button.classList.remove(className);
    }, time);
}

// Little pop animation on a number
function popNumber(element) {
    element.classList.remove("bump");
    void element.offsetWidth;   // makes the animation restart
    element.classList.add("bump");
}

// Update the numbers on the dashboard
function updateDashboard() {
    levelText.innerText = level;
    scoreText.innerText = score;
    highText.innerText = loadData("high", 0);

    let modeName = "Classic";
    if (mode == "time") {
        modeName = "Time";
    }
    modeText.innerText = difficulties[difficulty].name + " / " + modeName;

    updateProgress();
}

// Update the progress bar
function updateProgress() {
    progressText.innerText = userSeq.length + " / " + gameSeq.length;

    let percent = 0;
    if (gameSeq.length > 0) {
        percent = (userSeq.length / gameSeq.length) * 100;
    }
    progressFill.style.width = percent + "%";
}

// ---------------------------------------------------
// 6. TIMER (Time Challenge)
// ---------------------------------------------------
function startTimer(seconds) {
    stopTimer();
    totalTime = seconds;
    timeLeft = seconds;
    showTimer();

    timerInterval = setInterval(function () {
        timeLeft = timeLeft - 0.1;
        showTimer();

        if (timeLeft <= 0) {
            gameOver("time");
        }
    }, 100);
}

function stopTimer() {
    clearInterval(timerInterval);
    timerInterval = null;
}

function showTimer() {
    let shown = Math.max(timeLeft, 0);
    timerText.innerText = shown.toFixed(1) + "s";
    timerFill.style.width = (shown / totalTime) * 100 + "%";

    if (shown <= 3) {
        timerBox.classList.add("low");
    } else {
        timerBox.classList.remove("low");
    }
}

// ---------------------------------------------------
// 7. MAIN GAME FLOW
// ---------------------------------------------------
function startGame() {
    clearTimeout(nextLevelTimer);
    stopTimer();
    sequenceId++;

    gameSeq = [];
    userSeq = [];
    level = 0;
    score = 0;
    canClick = false;

    timerBox.hidden = (mode != "time");
    showScreen("playing");
    lockButtons(true);
    statusText.innerText = "Get ready...";
    updateDashboard();
    showMessage(difficulties[difficulty].name + " mode. Good luck!");

    nextLevelTimer = setTimeout(levelUp, 900);
}

function levelUp() {
    if (gameState != "playing") {
        return;
    }
    userSeq = [];
    level++;

    // add one random colour to the pattern
    let randomIndex = Math.floor(Math.random() * colors.length);
    gameSeq.push(colors[randomIndex]);

    updateDashboard();
    popNumber(levelText);
    playSequence();
}

// Flash only the NEW colour of this level (the player must remember the older ones)
function playSequence() {
    sequenceId++;
    let myId = sequenceId;   // if this changes later, we stop (pause / quit / game over)

    canClick = false;
    lockButtons(true);
    statusText.innerText = "Watch the new colour...";

    let settings = difficulties[difficulty];
    let gap = Math.max(settings.gap - level * 8, 250);
    let i = gameSeq.length - 1;     // start at the last (newest) colour only

    function showNext() {
        if (myId != sequenceId) {
            return;
        }

        // all colours shown -> player's turn
        if (i >= gameSeq.length) {
            canClick = true;
            lockButtons(false);
            statusText.innerText = "Your turn!";

            if (mode == "time") {
                startTimer(settings.baseTime + level * settings.extraTime);
            }
            return;
        }

        let color = gameSeq[i];
        flashButton(color, "flash", settings.flashTime);
        playColorSound(color);
        i++;
        setTimeout(showNext, gap);
    }

    setTimeout(showNext, 600);
}

// Called when the player presses a colour
function buttonPressed(color) {
    if (gameState != "playing" || canClick == false) {
        return;
    }

    flashButton(color, "userFlash", 220);
    playColorSound(color);
    userSeq.push(color);

    checkAnswer(userSeq.length - 1);
}

function checkAnswer(index) {
    // wrong button -> game over
    if (userSeq[index] != gameSeq[index]) {
        gameOver("wrong");
        return;
    }

    updateProgress();

    // finished the whole pattern correctly
    if (userSeq.length == gameSeq.length) {
        levelCompleted();
    }
}

function levelCompleted() {
    canClick = false;
    lockButtons(true);
    stopTimer();

    // points = 10 x level x difficulty multiplier
    let points = Math.round(10 * level * difficulties[difficulty].multiplier);

    // extra points for time left in Time Challenge
    if (mode == "time") {
        points = points + Math.ceil(timeLeft) * 2;
    }

    score = score + points;
    updateDashboard();
    popNumber(scoreText);

    statusText.innerText = "Nice! Next level coming...";
    showMessage("Level " + level + " cleared! +" + points + " points", "good");
    playSound(523, 0.15, "sine", 0.15);

    checkBadges();
    nextLevelTimer = setTimeout(levelUp, 1100);
}

function gameOver(reason) {
    if (gameState != "playing") {
        return;
    }

    // stop everything
    sequenceId++;
    canClick = false;
    clearTimeout(nextLevelTimer);
    stopTimer();
    lockButtons(true);
    playSound(130, 0.5, "sawtooth", 0.2);

    // high score
    let oldHigh = loadData("high", 0);
    let isNewHigh = score > oldHigh;
    if (isNewHigh) {
        saveData("high", score);
    }

    let levelsCleared = level - 1;
    if (levelsCleared < 0) {
        levelsCleared = 0;
    }

    // leaderboard
    let rank = -1;
    if (score > 0) {
        rank = addToLeaderboard(levelsCleared);
    }

    // shake + red flash effect
    document.body.classList.add("shake", "flash-red");
    setTimeout(function () {
        document.body.classList.remove("shake", "flash-red");
    }, 600);

    // fill in the game over screen
    if (reason == "time") {
        overReason.innerText = "Time's up! You ran out of time.";
    } else {
        overReason.innerText = "Wrong colour. The pattern got you this time.";
    }
    finalScore.innerText = score;
    finalHigh.innerText = Math.max(oldHigh, score);
    finalLevel.innerText = levelsCleared;
    newHighText.hidden = !isNewHigh;

    if (rank >= 0) {
        rankText.innerText = "You placed #" + (rank + 1) + " on the leaderboard.";
    } else if (score > 0) {
        rankText.innerText = "Not in the top 10 yet. Try again!";
    } else {
        rankText.innerText = "";
    }

    showLeaderboard();

    // wait a moment so the shake can be seen, then show the game over screen
    gameState = "over";
    setTimeout(function () {
        if (gameState == "over") {
            showScreen("over");
        }
    }, 650);
}

// ---------------------------------------------------
// 8. PAUSE, RESUME AND HOME
// ---------------------------------------------------
function pauseGame() {
    if (gameState != "playing") {
        return;
    }
    wasWaitingForPlayer = canClick;
    canClick = false;
    sequenceId++;                 // stops the sequence if it is playing
    clearTimeout(nextLevelTimer);
    stopTimer();
    lockButtons(true);
    showScreen("paused");
}

function resumeGame() {
    if (gameState != "paused") {
        return;
    }
    showScreen("playing");

    if (wasWaitingForPlayer) {
        // continue where the player stopped
        canClick = true;
        lockButtons(false);
        if (mode == "time") {
            startTimer(Math.max(timeLeft, 1));
        }
    } else if (userSeq.length == gameSeq.length && gameSeq.length > 0) {
        levelUp();                // level was already finished, go to the next one
    } else {
        playSequence();           // flash the new colour again
    }
}

function goHome() {
    sequenceId++;
    canClick = false;
    clearTimeout(nextLevelTimer);
    stopTimer();
    showLeaderboard();
    showBadges();
    showScreen("home");
}

// ---------------------------------------------------
// 9. LEADERBOARD
// ---------------------------------------------------
function addToLeaderboard(levelsCleared) {
    let list = loadData("leaderboard", []);

    let modeName = "Classic";
    if (mode == "time") {
        modeName = "Time";
    }

    let newEntry = {
        score: score,
        level: levelsCleared,
        difficulty: difficulties[difficulty].name,
        mode: modeName,
        date: new Date().toLocaleDateString()
    };

    list.push(newEntry);
    list.sort(function (a, b) {
        return b.score - a.score;
    });
    list = list.slice(0, 10);       // keep only the top 10

    saveData("leaderboard", list);
    return list.indexOf(newEntry);  // -1 if it did not make the top 10
}

function showLeaderboard() {
    let list = loadData("leaderboard", []);
    leaderboardList.innerHTML = "";

    if (list.length == 0) {
        let empty = document.createElement("li");
        empty.className = "empty";
        empty.innerText = "No scores yet. Play a round to claim the first spot.";
        leaderboardList.appendChild(empty);
        return;
    }

    for (let i = 0; i < list.length; i++) {
        let item = document.createElement("li");

        let points = document.createElement("span");
        points.className = "pts";
        points.innerText = list[i].score;

        let info = document.createElement("span");
        info.className = "who";
        info.innerText = list[i].difficulty + ", " + list[i].mode + ", level " + list[i].level + ", " + list[i].date;

        item.appendChild(points);
        item.appendChild(info);
        leaderboardList.appendChild(item);
    }
}

// ---------------------------------------------------
// 10. ACHIEVEMENT BADGES
// ---------------------------------------------------
// "level" here is the level the player just cleared
function checkBadges() {
    let unlocked = loadData("badges", []);

    if (level >= 3) { unlockBadge("beginner", unlocked); }
    if (level >= 8) { unlockBadge("master", unlocked); }
    if (level >= 15) { unlockBadge("genius", unlocked); }
    if (level >= 6 && mode == "time") { unlockBadge("timer", unlocked); }

    saveData("badges", unlocked);
    showBadges();
}

function unlockBadge(id, unlocked) {
    if (unlocked.includes(id)) {
        return;     // already have it
    }
    unlocked.push(id);

    for (let i = 0; i < badgeList.length; i++) {
        if (badgeList[i].id == id) {
            showMessage("Badge unlocked: " + badgeList[i].icon + " " + badgeList[i].name, "gold");
        }
    }
}

function showBadges() {
    let unlocked = loadData("badges", []);
    badgeBox.innerHTML = "";

    for (let i = 0; i < badgeList.length; i++) {
        let badge = badgeList[i];
        let item = document.createElement("li");
        if (unlocked.includes(badge.id)) {
            item.className = "unlocked";
        }

        let icon = document.createElement("span");
        icon.className = "ico";
        icon.innerText = badge.icon;

        let box = document.createElement("div");
        let name = document.createElement("strong");
        name.innerText = badge.name;
        let text = document.createElement("small");
        text.innerText = badge.text;
        box.appendChild(name);
        box.appendChild(text);

        item.appendChild(icon);
        item.appendChild(box);
        badgeBox.appendChild(item);
    }
}

// ---------------------------------------------------
// 11. THEME, SOUND AND DIFFICULTY / MODE BUTTONS
// ---------------------------------------------------
function setTheme(name) {
    document.documentElement.setAttribute("data-theme", name);
    themeSelect.value = name;
    saveData("theme", name);
}

function updateSoundButton() {
    if (soundOn) {
        soundBtn.innerText = "🔊";
    } else {
        soundBtn.innerText = "🔇";
    }
    soundBtn.setAttribute("aria-pressed", soundOn);
    saveData("sound", soundOn);
}

// Highlight the selected difficulty and mode buttons
function showChoices() {
    let diffButtons = document.querySelectorAll("[data-diff]");
    for (let i = 0; i < diffButtons.length; i++) {
        diffButtons[i].setAttribute("aria-pressed", diffButtons[i].dataset.diff == difficulty);
    }

    let modeButtons = document.querySelectorAll("[data-mode]");
    for (let i = 0; i < modeButtons.length; i++) {
        modeButtons[i].setAttribute("aria-pressed", modeButtons[i].dataset.mode == mode);
    }
}

// ---------------------------------------------------
// 12. EVENT LISTENERS
// ---------------------------------------------------
// colour buttons (same loop idea as your original code)
let allButtons = document.querySelectorAll(".btn");
for (let i = 0; i < allButtons.length; i++) {
    allButtons[i].addEventListener("click", function () {
        buttonPressed(this.id);
    });
}

document.querySelector("#startBtn").addEventListener("click", startGame);
document.querySelector("#againBtn").addEventListener("click", startGame);
document.querySelector("#homeBtn").addEventListener("click", goHome);
document.querySelector("#pauseBtn").addEventListener("click", pauseGame);
document.querySelector("#resumeBtn").addEventListener("click", resumeGame);
document.querySelector("#quitBtn").addEventListener("click", goHome);
document.querySelector("#pauseQuitBtn").addEventListener("click", goHome);

// difficulty buttons
let diffButtons = document.querySelectorAll("[data-diff]");
for (let i = 0; i < diffButtons.length; i++) {
    diffButtons[i].addEventListener("click", function () {
        difficulty = this.dataset.diff;
        saveData("difficulty", difficulty);
        showChoices();
    });
}

// mode buttons
let modeButtons = document.querySelectorAll("[data-mode]");
for (let i = 0; i < modeButtons.length; i++) {
    modeButtons[i].addEventListener("click", function () {
        mode = this.dataset.mode;
        saveData("mode", mode);
        showChoices();
    });
}

soundBtn.addEventListener("click", function () {
    soundOn = !soundOn;
    updateSoundButton();
    if (soundOn) {
        showMessage("Sound on");
        playSound(440, 0.15, "sine", 0.15);
    } else {
        showMessage("Sound off");
    }
});

themeSelect.addEventListener("change", function () {
    setTheme(themeSelect.value);
});

// keyboard: 1-4 press colours, P pauses, any key starts the game
document.addEventListener("keydown", function (event) {
    if (event.ctrlKey || event.metaKey || event.altKey || event.key == "Tab") {
        return;
    }
    let key = event.key.toLowerCase();

    if (gameState == "playing") {
        if (key == "1") { buttonPressed("red"); }
        if (key == "2") { buttonPressed("yellow"); }
        if (key == "3") { buttonPressed("green"); }
        if (key == "4") { buttonPressed("purple"); }
        if (key == "p") { pauseGame(); }
    } else if (gameState == "paused") {
        if (key == "p") { resumeGame(); }
    } else if (gameState == "home" || gameState == "over") {
        // ignore keys while a button or dropdown has focus
        let tag = event.target.tagName;
        if (tag == "BUTTON" || tag == "SELECT") {
            return;
        }
        if (key.length == 1 || key == "enter") {
            startGame();
        }
    }
});

// pause automatically if the player leaves the tab
document.addEventListener("visibilitychange", function () {
    if (document.hidden) {
        pauseGame();
    }
});

// ---------------------------------------------------
// 13. START EVERYTHING WHEN THE PAGE LOADS
// ---------------------------------------------------
difficulty = loadData("difficulty", "medium");
mode = loadData("mode", "classic");
soundOn = loadData("sound", true);

// safety check in case saved data is strange
if (difficulties[difficulty] == undefined) {
    difficulty = "medium";
}
if (mode != "classic" && mode != "time") {
    mode = "classic";
}

setTheme(loadData("theme", "neon"));
updateSoundButton();
showChoices();
showLeaderboard();
showBadges();
updateDashboard();