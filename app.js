const boardElement = document.getElementById("board");
const movesElement = document.getElementById("moves");
const targetElement = document.getElementById("target");
const timerElement = document.getElementById("timer");
const statusMessageElement = document.getElementById("statusMessage");
const newGameBtn = document.getElementById("newGameBtn");
const restartBtn = document.getElementById("restartBtn");

const BOARD_SIZE = 5;

let puzzles = [];
let currentPuzzle = null;
let currentBoard = [];
let startBoard = [];
let clickParity = [];
let moves = 0;
let seconds = 0;
let timerId = null;
let lastPuzzleId = null;
let gameStarted = false;
let gameWon = false;

document.addEventListener("DOMContentLoaded", init);

async function init() {
    try {
        await loadPuzzles();
        createBoardMarkup();
        attachEvents();
        statusMessageElement.textContent = "Press New Game to start";
    } catch (error) {
        console.error(error);
        statusMessageElement.textContent = "Failed to load puzzles.json";
    }
}

async function loadPuzzles() {
    const response = await fetch("puzzles.json");

    if (!response.ok) {
        throw new Error("Cannot load puzzles.json");
    }

    puzzles = await response.json();
}

function attachEvents() {
    newGameBtn.addEventListener("click", startNewGame);
    restartBtn.addEventListener("click", restartCurrentGame);
}

function createBoardMarkup() {
    boardElement.innerHTML = "";

    for (let row = 0; row < BOARD_SIZE; row++) {
        for (let col = 0; col < BOARD_SIZE; col++) {
            const cellButton = document.createElement("button");
            cellButton.type = "button";
            cellButton.className = "cell off";
            cellButton.dataset.row = row;
            cellButton.dataset.col = col;
            cellButton.setAttribute("aria-label", `Cell ${row + 1}-${col + 1}`);
            boardElement.appendChild(cellButton);
        }
    }

    boardElement.addEventListener("click", onBoardClick);
}

function onBoardClick(event) {
    const clickedCell = event.target.closest(".cell");

    if (!clickedCell || !gameStarted || gameWon) {
        return;
    }

    const row = Number(clickedCell.dataset.row);
    const col = Number(clickedCell.dataset.col);

    toggleCellAndNeighbors(row, col);

    clickParity[row][col] = !clickParity[row][col];
    moves = countEffectiveMoves(clickParity);

    updateStats();
    renderBoard();

    if (checkWin()) {
        gameWon = true;
        stopTimer();
        statusMessageElement.textContent =
            `You won in ${moves} moves and ${formatTime(seconds)}!`;
    }
}

function startNewGame() {
    if (puzzles.length === 0) {
        statusMessageElement.textContent = "No puzzles available";
        return;
    }

    const availablePuzzles = puzzles.filter((puzzle) => puzzle.id !== lastPuzzleId);
    const randomIndex = Math.floor(Math.random() * availablePuzzles.length);
    const selectedPuzzle = availablePuzzles[randomIndex];

    lastPuzzleId = selectedPuzzle.id;
    currentPuzzle = selectedPuzzle;

    setupGameFromPuzzle(selectedPuzzle);
    statusMessageElement.textContent = `Puzzle #${selectedPuzzle.id} loaded`;
}

function restartCurrentGame() {
    if (!currentPuzzle) {
        statusMessageElement.textContent = "Start a game first";
        return;
    }

    setupGameFromPuzzle(currentPuzzle);
    statusMessageElement.textContent = `Puzzle #${currentPuzzle.id} restarted`;
}

function setupGameFromPuzzle(puzzle) {
    startBoard = cloneGrid(puzzle.grid);
    currentBoard = cloneGrid(puzzle.grid);
    clickParity = createFalseMatrix(BOARD_SIZE, BOARD_SIZE);

    moves = 0;
    seconds = 0;
    gameStarted = true;
    gameWon = false;

    targetElement.textContent = puzzle.target;
    updateStats();
    renderBoard();
    restartTimer();
}

function toggleCellAndNeighbors(row, col) {
    const directions = [
        [0, 0],
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1]
    ];

    for (const [dr, dc] of directions) {
        const newRow = row + dr;
        const newCol = col + dc;

        if (isInsideBoard(newRow, newCol)) {
            currentBoard[newRow][newCol] = currentBoard[newRow][newCol] === 1 ? 0 : 1;
        }
    }
}

function isInsideBoard(row, col) {
    return row >= 0 && row < BOARD_SIZE && col >= 0 && col < BOARD_SIZE;
}

function renderBoard() {
    const cells = boardElement.querySelectorAll(".cell");

    cells.forEach((cell) => {
        const row = Number(cell.dataset.row);
        const col = Number(cell.dataset.col);
        const isOn = currentBoard[row][col] === 1;

        cell.classList.toggle("on", isOn);
        cell.classList.toggle("off", !isOn);
    });
}

function updateStats() {
    movesElement.textContent = moves;
    timerElement.textContent = formatTime(seconds);
}

function checkWin() {
    for (let row = 0; row < BOARD_SIZE; row++) {
        for (let col = 0; col < BOARD_SIZE; col++) {
            if (currentBoard[row][col] !== 0) {
                return false;
            }
        }
    }

    return true;
}

function restartTimer() {
    stopTimer();
    timerElement.textContent = "00:00";

    timerId = setInterval(() => {
        seconds++;
        timerElement.textContent = formatTime(seconds);
    }, 1000);
}

function stopTimer() {
    if (timerId !== null) {
        clearInterval(timerId);
        timerId = null;
    }
}

function formatTime(totalSeconds) {
    const mins = String(Math.floor(totalSeconds / 60)).padStart(2, "0");
    const secs = String(totalSeconds % 60).padStart(2, "0");
    return `${mins}:${secs}`;
}

function cloneGrid(grid) {
    return grid.map((row) => [...row]);
}

function createFalseMatrix(rows, cols) {
    const matrix = [];

    for (let row = 0; row < rows; row++) {
        const currentRow = [];

        for (let col = 0; col < cols; col++) {
            currentRow.push(false);
        }

        matrix.push(currentRow);
    }

    return matrix;
}

function countEffectiveMoves(parityMatrix) {
    let count = 0;

    for (let row = 0; row < parityMatrix.length; row++) {
        for (let col = 0; col < parityMatrix[row].length; col++) {
            if (parityMatrix[row][col]) {
                count++;
            }
        }
    }

    return count;
}