// <kk-game-whack> — Whack-a-Spijker. Sla spijkers plat, vermijd vingers.
const ROWS = 3;
const COLS = 4;
const GAME_TIME = 30; // s

const template = document.createElement("template");
template.innerHTML = /* html */ `
  <style>
    :host { display: block; width: 480px; max-width: 100%; }

    .stage {
      background: linear-gradient(180deg, #fff7f0, #f4ece6);
      border: 2px solid #a85427;
      border-radius: 1rem;
      padding: 0.75rem;
      user-select: none;
    }

    .grid {
      display: grid;
      grid-template-columns: repeat(${COLS}, 1fr);
      grid-template-rows: repeat(${ROWS}, 1fr);
      gap: 0.6rem;
      aspect-ratio: ${COLS} / ${ROWS};
    }

    .hole {
      position: relative;
      background: radial-gradient(ellipse at 50% 60%, #5a2f12 0%, #8b4620 70%);
      border-radius: 50% / 35%;
      overflow: hidden;
      cursor: pointer;
      transition: transform 0.08s;
    }
    .hole:active { transform: scale(0.97); }

    .pop {
      position: absolute;
      left: 50%;
      bottom: 0;
      transform: translate(-50%, 100%);
      font-size: 2.2rem;
      transition: transform 0.18s ease-out;
      pointer-events: none;
      filter: drop-shadow(0 1px 1px rgba(0, 0, 0, 0.4));
    }
    .pop.up { transform: translate(-50%, -10%); }

    .splash {
      position: absolute;
      left: 50%;
      top: 30%;
      transform: translate(-50%, -50%);
      font-weight: 700;
      pointer-events: none;
      animation: rise 0.6s ease-out forwards;
    }
    .splash.plus { color: #fff; }
    .splash.minus { color: #fecaca; }

    @keyframes rise {
      to { transform: translate(-50%, -180%); opacity: 0; }
    }
  </style>

  <kk-scoreboard score="0" lives="3" time="${GAME_TIME}"></kk-scoreboard>
  <div class="stage">
    <div class="grid" id="grid"></div>
  </div>
`;

class KkGameWhack extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" }).appendChild(
      template.content.cloneNode(true),
    );
    this.score = 0;
    this.lives = 3;
    this.timeLeft = GAME_TIME;
    this.holes = [];
    this.active = new Map(); // index -> { kind, timeoutId, popEl }
    this.spawnInterval = 1200;
    this.running = false;
  }

  connectedCallback() {
    this.scoreboard = this.shadowRoot.querySelector("kk-scoreboard");
    const grid = this.shadowRoot.getElementById("grid");
    for (let i = 0; i < ROWS * COLS; i++) {
      const hole = document.createElement("div");
      hole.className = "hole";
      hole.dataset.idx = String(i);
      hole.addEventListener("pointerdown", (e) => this.hit(i, e));
      grid.appendChild(hole);
      this.holes.push(hole);
    }
    this.start();
  }

  disconnectedCallback() {
    this.running = false;
    clearInterval(this.spawnTimer);
    clearInterval(this.tickTimer);
    for (const a of this.active.values()) clearTimeout(a.timeoutId);
  }

  start() {
    this.running = true;
    this.spawnTimer = setInterval(() => this.spawn(), this.spawnInterval);
    this.tickTimer = setInterval(() => {
      this.timeLeft -= 1;
      this.scoreboard.setAttribute("time", String(this.timeLeft));
      // Speeds up
      if (this.timeLeft === 20 || this.timeLeft === 10) {
        clearInterval(this.spawnTimer);
        this.spawnInterval = Math.max(700, this.spawnInterval - 200);
        this.spawnTimer = setInterval(() => this.spawn(), this.spawnInterval);
      }
      if (this.timeLeft <= 0) this.end();
    }, 1000);
  }

  end() {
    if (!this.running) return;
    this.running = false;
    clearInterval(this.spawnTimer);
    clearInterval(this.tickTimer);
    for (const a of this.active.values()) {
      clearTimeout(a.timeoutId);
      a.popEl.remove();
    }
    this.active.clear();
    this.dispatchEvent(
      new CustomEvent("game:end", {
        bubbles: true,
        composed: true,
        detail: {
          score: this.score,
          label: "spijkers geslagen",
          title: this.lives <= 0 ? "Au, je vingers!" : "Tijd is om!",
        },
      }),
    );
  }

  spawn() {
    if (!this.running) return;
    // Pick a free hole
    const free = this.holes.map((_, i) => i).filter((i) => !this.active.has(i));
    if (free.length === 0) return;
    const idx = free[Math.floor(Math.random() * free.length)];
    const hole = this.holes[idx];

    const isFinger = Math.random() < 0.18;
    const popEl = document.createElement("div");
    popEl.className = "pop";
    if (isFinger) {
      const robby = document.createElement("kk-robby");
      robby.setAttribute("pose", "panic");
      robby.setAttribute("size", "48");
      popEl.appendChild(robby);
    } else {
      popEl.textContent = "🔩";
    }
    hole.appendChild(popEl);
    requestAnimationFrame(() => popEl.classList.add("up"));

    const lifetime = isFinger ? 1100 : 850;
    const timeoutId = setTimeout(() => {
      popEl.classList.remove("up");
      setTimeout(() => popEl.remove(), 200);
      this.active.delete(idx);
    }, lifetime);

    this.active.set(idx, {
      kind: isFinger ? "finger" : "nail",
      timeoutId,
      popEl,
    });
  }

  hit(idx) {
    const a = this.active.get(idx);
    if (!a) return;
    clearTimeout(a.timeoutId);
    a.popEl.remove();
    this.active.delete(idx);

    const splash = document.createElement("div");
    splash.className = "splash";
    if (a.kind === "nail") {
      this.score += 1;
      this.scoreboard.setAttribute("score", String(this.score));
      splash.classList.add("plus");
      splash.textContent = "+1";
    } else {
      this.lives -= 1;
      this.scoreboard.setAttribute("lives", String(this.lives));
      splash.classList.add("minus");
      splash.textContent = "Au!";
      if (this.lives <= 0) return this.end();
    }
    this.holes[idx].appendChild(splash);
    setTimeout(() => splash.remove(), 600);
  }
}

customElements.define("kk-game-whack", KkGameWhack);
