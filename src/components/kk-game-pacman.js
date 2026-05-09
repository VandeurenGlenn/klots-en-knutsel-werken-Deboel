// <kk-game-pacman> — Pacman Robby.
// Robby eet boutjes op in een doolhof terwijl Giant 2700HD-trucks hem achtervolgen.

const CELL = 28;
const MAZE = [
  "#############",
  "#...........#",
  "#.###.###.#.#",
  "#.#.....#.#.#",
  "#.#.###.#.#.#",
  "#...#.#...#.#",
  "###.#.#.###.#",
  "#...#.#.....#",
  "#.#.#.#####.#",
  "#.#...#.....#",
  "#.#####.###.#",
  "#.....#...#.#",
  "#.###.###.#.#",
  "#...........#",
  "#############",
];

const H = MAZE.length;
const W = MAZE[0].length;
const GAME_TIME = 90;
const START_LIVES = 3;

const template = document.createElement("template");
template.innerHTML = /* html */ `
  <style>
    :host { display: block; width: 100%; max-width: ${W * CELL}px; }

    .stage {
      position: relative;
      border: 2px solid #a85427;
      border-radius: 1rem;
      overflow: hidden;
      background: #0f172a;
      user-select: none;
    }

    .maze {
      position: relative;
      width: ${W * CELL}px;
      height: ${H * CELL}px;
      background: radial-gradient(circle at 30% 20%, #172554, #0b1022);
      display: grid;
      grid-template-columns: repeat(${W}, ${CELL}px);
      grid-template-rows: repeat(${H}, ${CELL}px);
    }

    .cell {
      width: ${CELL}px;
      height: ${CELL}px;
      position: relative;
    }

    .wall {
      background: linear-gradient(160deg, #1d4ed8, #1e3a8a);
      box-shadow: inset 0 0 0 1px rgba(147, 197, 253, 0.12);
    }

    .pellet::after {
      content: "";
      position: absolute;
      left: 50%;
      top: 50%;
      width: 7px;
      height: 7px;
      border-radius: 999px;
      transform: translate(-50%, -50%);
      background: #f8fafc;
      box-shadow: 0 0 8px rgba(248, 250, 252, 0.9);
    }

    .actor {
      position: absolute;
      width: ${CELL - 6}px;
      height: ${CELL - 6}px;
      transform: translate(-50%, -50%);
      pointer-events: none;
      z-index: 5;
    }

    .robby {
      border-radius: 999px;
      overflow: hidden;
      border: 2px solid #f8fafc;
      box-shadow: 0 0 10px rgba(248, 250, 252, 0.5);
      background: #111827;
    }
    .robby img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    .ghost {
      border-radius: 0.5rem;
      overflow: hidden;
      border: 1px solid #0f172a;
      background: transparent;
      box-shadow: 0 0 10px rgba(0, 0, 0, 0.35);
    }
    .ghost svg { width: 100%; height: 100%; display: block; }

    .controls {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 0.45rem;
      margin-top: 0.55rem;
    }

    .controls button {
      border: 1px solid #ead9c9;
      background: #fff;
      color: #a85427;
      border-radius: 0.7rem;
      padding: 0.5rem;
      font: inherit;
      font-weight: 800;
      cursor: pointer;
    }

    .controls .spacer { visibility: hidden; }
  </style>

  <kk-scoreboard score="0" lives="${START_LIVES}" time="${GAME_TIME}"></kk-scoreboard>
  <div class="stage" id="stage" tabindex="0" aria-label="Pacman Robby spel">
    <div class="maze" id="maze"></div>
  </div>
  <div class="controls">
    <span class="spacer"></span>
    <button type="button" data-dir="up">⬆</button>
    <span class="spacer"></span>
    <button type="button" data-dir="left">⬅</button>
    <button type="button" data-dir="down">⬇</button>
    <button type="button" data-dir="right">➡</button>
  </div>
`;

class KkGamePacman extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" }).appendChild(
      template.content.cloneNode(true),
    );
    this.score = 0;
    this.lives = START_LIVES;
    this.timeLeft = GAME_TIME;
    this.running = false;

    this.player = { x: 1, y: 1, dir: "right", nextDir: "right" };
    this.turnCount = 0;
    this.ghosts = [
      { x: W - 2, y: 1, dir: "left" },
      { x: W - 2, y: H - 2, dir: "left" },
      { x: 1, y: H - 2, dir: "right" },
    ];
  }

  connectedCallback() {
    this.scoreboard = this.shadowRoot.querySelector("kk-scoreboard");
    this.mazeEl = this.shadowRoot.getElementById("maze");
    this.renderMaze();
    this.createActors();

    this.onKey = (e) => this.handleKey(e);
    window.addEventListener("keydown", this.onKey);
    this.shadowRoot.querySelectorAll("button[data-dir]").forEach((btn) => {
      btn.addEventListener("pointerdown", () => {
        this.player.nextDir = btn.dataset.dir;
      });
    });

    this.start();
  }

  disconnectedCallback() {
    this.stop();
    window.removeEventListener("keydown", this.onKey);
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.stepAccum = 0;
    this.lastFrame = performance.now();
    this.raf = requestAnimationFrame((t) => this.tick(t));
    this.timer = setInterval(() => {
      this.timeLeft -= 1;
      this.scoreboard.setAttribute("time", String(this.timeLeft));
      if (this.timeLeft <= 0) this.end("time");
    }, 1000);
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
    clearInterval(this.timer);
  }

  renderMaze() {
    this.mazeEl.innerHTML = "";
    this.pelletCount = 0;
    this.pellets = new Set();

    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const cell = document.createElement("div");
        cell.className = "cell";
        const ch = MAZE[y][x];
        if (ch === "#") {
          cell.classList.add("wall");
        } else {
          cell.classList.add("pellet");
          this.pelletCount += 1;
          this.pellets.add(`${x},${y}`);
        }
        this.mazeEl.appendChild(cell);
      }
    }
  }

  createActors() {
    this.robbyEl = document.createElement("div");
    this.robbyEl.className = "actor robby";
    this.robbyEl.innerHTML = '<img src="assets/robby.png" alt="Robby" />';
    this.mazeEl.appendChild(this.robbyEl);

    this.ghostEls = this.ghosts.map(() => {
      const el = document.createElement("div");
      el.className = "actor ghost";
      el.innerHTML = `
        <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <rect x="1" y="9" width="9" height="7" rx="1.2" fill="#facc15" stroke="#111827" stroke-width="1"/>
          <rect x="10" y="10" width="5" height="5" rx="0.8" fill="#fbbf24" stroke="#111827" stroke-width="1"/>
          <rect x="15" y="8" width="7" height="8" rx="1.2" fill="#f59e0b" stroke="#111827" stroke-width="1"/>
          <rect x="16" y="9" width="4.5" height="2.3" rx="0.4" fill="#93c5fd"/>
          <circle cx="5" cy="17.4" r="2.1" fill="#1f2937" stroke="#0b1220" stroke-width="0.9"/>
          <circle cx="18.5" cy="17.4" r="2.4" fill="#1f2937" stroke="#0b1220" stroke-width="0.9"/>
          <text x="12" y="22" text-anchor="middle" font-size="3.5" font-weight="700" fill="#111827" font-family="system-ui, sans-serif">2700HD</text>
        </svg>
      `;
      this.mazeEl.appendChild(el);
      return el;
    });

    this.updateActorPositions();
  }

  handleKey(e) {
    const map = {
      ArrowUp: "up",
      ArrowDown: "down",
      ArrowLeft: "left",
      ArrowRight: "right",
      w: "up",
      a: "left",
      s: "down",
      d: "right",
      W: "up",
      A: "left",
      S: "down",
      D: "right",
    };
    const dir = map[e.key];
    if (!dir) return;
    this.player.nextDir = dir;
    e.preventDefault();
  }

  tick(now) {
    if (!this.running) return;
    const dt = Math.min(0.05, (now - this.lastFrame) / 1000);
    this.lastFrame = now;
    this.stepAccum += dt;

    const stepEvery = 0.22;
    while (this.stepAccum >= stepEvery) {
      this.stepAccum -= stepEvery;
      this.stepGame();
      if (!this.running) return;
    }

    this.raf = requestAnimationFrame((t) => this.tick(t));
  }

  stepGame() {
    this.turnCount += 1;
    this.movePlayer();
    this.eatPellet();
    // Spoken bewegen om de beurt, zodat het spel minder gehaast aanvoelt.
    if (this.turnCount % 2 === 0) this.moveGhosts();
    this.checkGhostHit();
    this.updateActorPositions();
  }

  movePlayer() {
    const tryDir = this.player.nextDir;
    const test = this.nextCell(this.player.x, this.player.y, tryDir);
    if (test && !this.isWall(test.x, test.y)) this.player.dir = tryDir;

    const next = this.nextCell(this.player.x, this.player.y, this.player.dir);
    if (next && !this.isWall(next.x, next.y)) {
      this.player.x = next.x;
      this.player.y = next.y;
    }
  }

  moveGhosts() {
    for (const ghost of this.ghosts) {
      const options = ["up", "down", "left", "right"].filter((dir) => {
        const n = this.nextCell(ghost.x, ghost.y, dir);
        return n && !this.isWall(n.x, n.y);
      });
      if (!options.length) continue;

      const towardPlayer = options
        .map((dir) => {
          const n = this.nextCell(ghost.x, ghost.y, dir);
          const d =
            Math.abs(n.x - this.player.x) + Math.abs(n.y - this.player.y);
          return { dir, dist: d };
        })
        .sort((a, b) => a.dist - b.dist);

      const pick =
        Math.random() < 0.62
          ? towardPlayer[0].dir
          : options[Math.floor(Math.random() * options.length)];
      const n = this.nextCell(ghost.x, ghost.y, pick);
      ghost.dir = pick;
      ghost.x = n.x;
      ghost.y = n.y;
    }
  }

  eatPellet() {
    const key = `${this.player.x},${this.player.y}`;
    if (!this.pellets.has(key)) return;

    this.pellets.delete(key);
    this.score += 1;
    this.scoreboard.setAttribute("score", String(this.score));

    const idx = this.player.y * W + this.player.x;
    const cell = this.mazeEl.children[idx];
    cell?.classList.remove("pellet");

    if (this.pellets.size === 0) this.end("win");
  }

  checkGhostHit() {
    for (const ghost of this.ghosts) {
      if (ghost.x === this.player.x && ghost.y === this.player.y) {
        this.lives -= 1;
        this.scoreboard.setAttribute("lives", String(this.lives));
        if (this.lives <= 0) return this.end("caught");
        this.resetRoundPositions();
        return;
      }
    }
  }

  resetRoundPositions() {
    this.player.x = 1;
    this.player.y = 1;
    this.player.dir = "right";
    this.player.nextDir = "right";

    this.ghosts[0].x = W - 2;
    this.ghosts[0].y = 1;
    this.ghosts[1].x = W - 2;
    this.ghosts[1].y = H - 2;
    this.ghosts[2].x = 1;
    this.ghosts[2].y = H - 2;
  }

  updateActorPositions() {
    this.place(this.robbyEl, this.player.x, this.player.y);
    this.ghosts.forEach((g, i) => this.place(this.ghostEls[i], g.x, g.y));
  }

  place(el, x, y) {
    el.style.left = `${x * CELL + CELL / 2}px`;
    el.style.top = `${y * CELL + CELL / 2}px`;
  }

  nextCell(x, y, dir) {
    if (dir === "up") return { x, y: y - 1 };
    if (dir === "down") return { x, y: y + 1 };
    if (dir === "left") return { x: x - 1, y };
    if (dir === "right") return { x: x + 1, y };
    return null;
  }

  isWall(x, y) {
    if (x < 0 || y < 0 || x >= W || y >= H) return true;
    return MAZE[y][x] === "#";
  }

  end(reason) {
    if (!this.running) return;
    this.stop();
    const titles = {
      win: "Robby heeft alles opgegeten!",
      caught: "Giant 2700HD te sterk!",
      time: "Tijd om in het doolhof!",
    };
    this.dispatchEvent(
      new CustomEvent("game:end", {
        bubbles: true,
        composed: true,
        detail: {
          score: this.score,
          label: `bouten gegeten in ${GAME_TIME - this.timeLeft}s`,
          title: titles[reason] || "Einde rit",
        },
      }),
    );
  }
}

customElements.define("kk-game-pacman", KkGamePacman);
