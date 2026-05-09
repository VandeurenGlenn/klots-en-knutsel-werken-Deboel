// <kk-game-wall> — Bouw de Muur.
// Laat bakstenen vallen op de juiste plek. Bouw de muur op, rij voor rij.

const W = 480;
const H = 600;
const GAME_TIME = 40;
const START_LIVES = 3;
const COLS = 5;
const ROWS = 4;
const BRICK_W = 74;
const BRICK_H = 36;
const BASE_X = 60;
const BASE_Y = 150;

const template = document.createElement("template");
template.innerHTML = /* html */ `
  <style>
    :host { display: block; width: 100%; max-width: 480px; }
    .stage {
      position: relative;
      width: 100%;
      aspect-ratio: ${W} / ${H};
      border: 2px solid #a85427;
      border-radius: 1rem;
      overflow: hidden;
      background: linear-gradient(180deg, #fff7f0 0%, #f4ece6 60%, #e8d5c0 100%);
      user-select: none;
      touch-action: none;
    }
    .skyline {
      position: absolute;
      inset: 0 0 auto 0;
      height: 28%;
      background: linear-gradient(180deg, rgba(255,255,255,0.5), rgba(255,255,255,0));
    }
    .guide {
      position: absolute;
      left: 0;
      right: 0;
      top: 18%;
      border-top: 2px dashed rgba(168,84,39,0.25);
    }
    .wall {
      position: absolute;
      left: ${BASE_X}px;
      top: ${BASE_Y}px;
      width: ${COLS * BRICK_W}px;
      height: ${ROWS * BRICK_H}px;
      background:
        linear-gradient(180deg, rgba(168,84,39,0.08), rgba(168,84,39,0.02)),
        repeating-linear-gradient(
          0deg,
          rgba(255,255,255,0.15) 0 1px,
          transparent 1px 35px
        ),
        repeating-linear-gradient(
          90deg,
          rgba(255,255,255,0.15) 0 1px,
          transparent 1px 74px
        );
      border-radius: 0.7rem;
    }
    .brick {
      position: absolute;
      width: ${BRICK_W - 8}px;
      height: ${BRICK_H - 8}px;
      border-radius: 0.4rem;
      background: linear-gradient(180deg, #c26d3a, #a85427);
      border: 2px solid rgba(60, 27, 11, 0.75);
      box-shadow: inset 0 2px 0 rgba(255,255,255,0.18);
    }
    .target {
      position: absolute;
      top: 0;
      width: ${BRICK_W - 8}px;
      height: ${BRICK_H - 8}px;
      border: 2px dashed rgba(168,84,39,0.45);
      border-radius: 0.4rem;
      background: rgba(255,255,255,0.06);
    }
    .crane {
      position: absolute;
      top: 0;
      left: 50%;
      transform: translateX(-50%);
      font-size: 6rem;
      filter: drop-shadow(0 4px 8px rgba(0,0,0,0.12));
      pointer-events: none;
    }
    .bucket {
      position: absolute;
      top: 86px;
      left: 50%;
      transform: translateX(-50%);
      font-size: 2.25rem;
      pointer-events: none;
    }
    .cursorline {
      position: absolute;
      top: 128px;
      bottom: 0;
      width: 4px;
      left: 50%;
      background: linear-gradient(180deg, #a85427, #f0c419);
      transform: translateX(-50%);
      opacity: 0.6;
      pointer-events: none;
    }
    .hudtip {
      position: absolute;
      left: 50%;
      top: 1rem;
      transform: translateX(-50%);
      background: rgba(255,255,255,0.84);
      border: 1px solid #ead9c9;
      border-radius: 999px;
      padding: 0.25rem 0.7rem;
      font-size: 0.78rem;
      color: #6b7280;
      z-index: 2;
    }
    .buttons {
      position: absolute;
      left: 1rem;
      right: 1rem;
      bottom: 1rem;
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 0.65rem;
    }
    button {
      font: inherit;
      cursor: pointer;
      border-radius: 0.9rem;
      padding: 0.85rem 1rem;
      font-weight: 800;
      border: 1px solid #ead9c9;
      background: rgba(255,255,255,0.95);
      color: #a85427;
    }
    .flash {
      position: absolute;
      inset: 0;
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.15s;
      background: rgba(185, 28, 28, 0.14);
    }
    .flash.good { background: rgba(22, 101, 52, 0.12); }
    .flash.on { opacity: 1; }
  </style>

  <kk-scoreboard score="0" lives="${START_LIVES}" time="${GAME_TIME}"></kk-scoreboard>
  <div class="stage" id="stage">
    <div class="skyline"></div>
    <div class="hudtip">Klik zo snel mogelijk de juiste plek van de muur</div>
    <div class="crane">🏗️</div>
    <div class="bucket" id="bucket">🧱</div>
    <div class="cursorline" id="cursorline"></div>
    <div class="wall" id="wall"></div>
    <div class="buttons">
      <button id="place" type="button">Plaats steen</button>
      <button id="skip" type="button">Volgende positie</button>
    </div>
    <div class="flash" id="flash"></div>
  </div>
`;

class KkGameWall extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" }).appendChild(
      template.content.cloneNode(true),
    );
    this.score = 0;
    this.lives = START_LIVES;
    this.timeLeft = GAME_TIME;
    this.running = false;
    this.row = 0;
    this.col = 0;
    this.bricksPlaced = 0;
    this.cursor = 0;
    this.cursorDir = 1;
  }

  connectedCallback() {
    this.scoreboard = this.shadowRoot.querySelector("kk-scoreboard");
    this.stage = this.shadowRoot.getElementById("stage");
    this.wall = this.shadowRoot.getElementById("wall");
    this.bucket = this.shadowRoot.getElementById("bucket");
    this.cursorline = this.shadowRoot.getElementById("cursorline");
    this.flash = this.shadowRoot.getElementById("flash");
    this.placeBtn = this.shadowRoot.getElementById("place");
    this.skipBtn = this.shadowRoot.getElementById("skip");

    this.placeBtn.addEventListener("click", () => this.place());
    this.skipBtn.addEventListener("click", () => this.nextTarget());
    this.keyHandler = (e) => {
      if (e.key === " ") {
        e.preventDefault();
        this.place();
      }
      if (e.key === "ArrowRight" || e.key === "Enter") this.nextTarget();
    };
    window.addEventListener("keydown", this.keyHandler);

    this.drawTarget();
    this.start();
  }

  disconnectedCallback() {
    this.stop();
    window.removeEventListener("keydown", this.keyHandler);
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.timer = setInterval(() => {
      this.timeLeft -= 1;
      this.scoreboard.setAttribute("time", String(this.timeLeft));
      if (this.timeLeft <= 0) this.end("time");
    }, 1000);
    this.raf = requestAnimationFrame((t) => this.tick(t));
  }

  stop() {
    this.running = false;
    clearInterval(this.timer);
    cancelAnimationFrame(this.raf);
  }

  tick(now) {
    if (!this.running) return;
    const w = this.wall.getBoundingClientRect().width || COLS * BRICK_W;
    const usable = w - BRICK_W;
    this.cursor += this.cursorDir * 2.3;
    if (this.cursor > usable) {
      this.cursor = usable;
      this.cursorDir = -1;
    }
    if (this.cursor < 0) {
      this.cursor = 0;
      this.cursorDir = 1;
    }
    this.cursorline.style.left = `${this.cursor + BRICK_W / 2}px`;
    this.bucket.style.left = `${this.cursor + BRICK_W / 2}px`;
    this.raf = requestAnimationFrame((t) => this.tick(t));
  }

  drawTarget() {
    const target =
      this.shadowRoot.getElementById("target") || document.createElement("div");
    target.id = "target";
    target.className = "target";
    target.style.left = `${this.col * BRICK_W + 4}px`;
    target.style.top = `${this.row * BRICK_H + 4}px`;
    if (!target.isConnected) this.wall.appendChild(target);
  }

  nextTarget() {
    this.col += 1;
    if (this.col >= COLS) {
      this.col = 0;
      this.row += 1;
    }
    if (this.row >= ROWS) return this.end("built");
    this.drawTarget();
    this.flash.className = "flash good on";
    setTimeout(() => (this.flash.className = "flash"), 120);
  }

  place() {
    if (!this.running) return;
    const targetX = this.col * BRICK_W + 4;
    const delta = Math.abs(this.cursor - targetX);
    const hit = delta <= 16;
    if (hit) {
      const brick = document.createElement("div");
      brick.className = "brick";
      brick.style.left = `${targetX}px`;
      brick.style.top = `${this.row * BRICK_H + 4}px`;
      this.wall.appendChild(brick);
      this.bricksPlaced += 1;
      this.score += 2;
      this.scoreboard.setAttribute("score", String(this.score));
      this.flash.className = "flash good on";
      setTimeout(() => (this.flash.className = "flash"), 120);
      this.nextTarget();
      return;
    }
    this.lives -= 1;
    this.scoreboard.setAttribute("lives", String(this.lives));
    this.flash.className = "flash on";
    setTimeout(() => (this.flash.className = "flash"), 120);
    if (this.lives <= 0) return this.end("collapse");
  }

  end(reason) {
    if (!this.running) return;
    this.stop();
    this.dispatchEvent(
      new CustomEvent("game:end", {
        bubbles: true,
        composed: true,
        detail: {
          score: this.score,
          label: `stenen gezet in ${GAME_TIME - this.timeLeft}s`,
          title: reason === "collapse" ? "De muur zakt in!" : "Muur af!",
        },
      }),
    );
  }
}

customElements.define("kk-game-wall", KkGameWall);
