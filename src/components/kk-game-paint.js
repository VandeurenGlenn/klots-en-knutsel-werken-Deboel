// <kk-game-paint> — Verf-mors.
// Pak de goede kleur verf en breng hem naar de muur met dezelfde kleur.

const GAME_TIME = 32;
const START_LIVES = 3;

const COLORS = [
  { key: "terracotta", hex: "#a85427", label: "Terracotta" },
  { key: "blue", hex: "#3b6db8", label: "Blauw" },
  { key: "green", hex: "#5a8a3a", label: "Groen" },
  { key: "yellow", hex: "#f0c419", label: "Geel" },
];

const template = document.createElement("template");
template.innerHTML = /* html */ `
  <style>
    :host { display: block; width: 100%; max-width: 480px; }
    .stage {
      position: relative;
      aspect-ratio: 480 / 600;
      border: 2px solid #a85427;
      border-radius: 1rem;
      overflow: hidden;
      background: linear-gradient(180deg, #fff7f0 0%, #f4ece6 58%, #ead9c9 100%);
      user-select: none;
      touch-action: none;
    }
    .topbar {
      position: absolute; left: 50%; top: 1rem; transform: translateX(-50%);
      background: rgba(255,255,255,0.86); border: 1px solid #ead9c9; border-radius: 999px;
      padding: 0.25rem 0.7rem; font-size: 0.78rem; color: #6b7280; z-index: 3;
    }
    .room {
      position: absolute; inset: 3.2rem 1rem 5rem 1rem;
      display: grid; grid-template-columns: 1fr 1fr; grid-template-rows: repeat(2, 1fr); gap: 0.8rem;
    }
    .wall {
      border: 2px solid rgba(60,27,11,0.12); border-radius: 1rem; overflow: hidden; position: relative;
      background: #fff;
      display: grid; place-items: end center; padding-bottom: 0.7rem;
    }
    .wall .face { font-size: 2.2rem; z-index: 2; }
    .wall .name { font-size: 0.8rem; color: rgba(17,24,39,0.8); font-weight: 700; z-index: 2; }
    .goal {
      position: absolute; inset: 0;
      opacity: 0.16;
      z-index: 1;
    }
    .bucket {
      position: absolute;
      left: 50%; bottom: 1.4rem;
      transform: translateX(-50%);
      width: 6rem; height: 6rem;
      display: grid; place-items: center;
      font-size: 3rem; cursor: grab;
      filter: drop-shadow(0 8px 12px rgba(0,0,0,0.14));
    }
    .bucket.dragging { cursor: grabbing; transform: translateX(-50%) scale(1.05); }
    .bucket span { pointer-events: none; }
    .palette {
      position: absolute; left: 1rem; right: 1rem; bottom: 1rem; display: grid; grid-template-columns: repeat(4, 1fr); gap: 0.4rem;
    }
    .swatch {
      border: 1px solid #ead9c9; border-radius: 0.75rem; padding: 0.45rem 0.3rem; cursor: pointer;
      background: rgba(255,255,255,0.96); display: grid; gap: 0.2rem; place-items: center; font: inherit;
    }
    .swatch .dot { width: 1.2rem; height: 1.2rem; border-radius: 999px; border: 1px solid rgba(0,0,0,0.2); }
    .swatch small { color: #6b7280; font-size: 0.72rem; }
    .flash {
      position: absolute; inset: 0; opacity: 0; pointer-events: none; transition: opacity 0.15s;
      background: rgba(22,101,52,0.12);
    }
    .flash.bad { background: rgba(185,28,28,0.14); }
    .flash.on { opacity: 1; }
    .scorebox {
      position: absolute; right: 0.7rem; top: 0.7rem; z-index: 3;
      background: rgba(255,255,255,0.86); border: 1px solid #ead9c9; border-radius: 999px; padding: 0.35rem 0.7rem;
      font-size: 0.8rem; color: #4b5563;
    }
    .scorebox strong { color: #a85427; }
  </style>

  <kk-scoreboard score="0" lives="${START_LIVES}" time="${GAME_TIME}"></kk-scoreboard>
  <div class="stage" id="stage">
    <div class="topbar">Sleep de verfbus naar de juiste muur kleur</div>
    <div class="scorebox">Kleur: <strong id="needed">Terracotta</strong></div>
    <div class="room" id="room"></div>
    <div class="bucket" id="bucket" aria-label="verfbus"><span>🪣</span></div>
    <div class="palette" id="palette"></div>
    <div class="flash" id="flash"></div>
  </div>
`;

class KkGamePaint extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" }).appendChild(
      template.content.cloneNode(true),
    );
    this.score = 0;
    this.lives = START_LIVES;
    this.timeLeft = GAME_TIME;
    this.running = false;
    this.current = 0;
    this.dragging = false;
    this.bucketColor = COLORS[0];
  }

  connectedCallback() {
    this.scoreboard = this.shadowRoot.querySelector("kk-scoreboard");
    this.room = this.shadowRoot.getElementById("room");
    this.bucket = this.shadowRoot.getElementById("bucket");
    this.palette = this.shadowRoot.getElementById("palette");
    this.needed = this.shadowRoot.getElementById("needed");
    this.flash = this.shadowRoot.getElementById("flash");

    this.renderRoom();
    this.renderPalette();
    this.pickNext();

    this.bucket.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      this.dragging = true;
      this.bucket.setPointerCapture?.(e.pointerId);
    });
    window.addEventListener("pointermove", (e) => this.moveBucket(e));
    window.addEventListener("pointerup", () => (this.dragging = false));
    this.room.addEventListener("pointerdown", (e) => this.dropOnWall(e));
    this.start();
  }

  disconnectedCallback() {
    this.stop();
  }

  renderRoom() {
    this.room.innerHTML = "";
    for (let i = 0; i < COLORS.length; i++) {
      const wall = document.createElement("div");
      wall.className = "wall";
      wall.dataset.color = COLORS[i].key;
      wall.innerHTML = `
        <div class="goal" style="background:${COLORS[i].hex}"></div>
        <div class="face">🏠</div>
        <div class="name">${COLORS[i].label}</div>
      `;
      this.room.appendChild(wall);
    }
  }

  renderPalette() {
    this.palette.innerHTML = "";
    for (const color of COLORS) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "swatch";
      button.dataset.color = color.key;
      button.innerHTML = `<span class="dot" style="background:${color.hex}"></span><strong>${color.label}</strong><small>Kies verf</small>`;
      button.addEventListener("click", () => this.selectColor(color.key));
      this.palette.appendChild(button);
    }
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.timer = setInterval(() => {
      this.timeLeft -= 1;
      this.scoreboard.setAttribute("time", String(this.timeLeft));
      if (this.timeLeft <= 0) this.end("time");
    }, 1000);
  }

  stop() {
    this.running = false;
    clearInterval(this.timer);
  }

  pickNext() {
    this.current =
      (this.current + 1 + Math.floor(Math.random() * (COLORS.length - 1))) %
      COLORS.length;
    this.target = COLORS[this.current];
    this.needed.textContent = this.target.label;
    this.room.querySelectorAll(".wall").forEach((wall) => {
      wall.style.boxShadow =
        wall.dataset.color === this.target.key
          ? "0 0 0 3px rgba(168,84,39,0.3) inset"
          : "none";
    });
  }

  selectColor(key) {
    this.bucketColor = COLORS.find((c) => c.key === key) || COLORS[0];
    this.bucket.style.color = this.bucketColor.hex;
    this.bucket.querySelector("span").textContent = "🪣";
  }

  moveBucket(e) {
    if (!this.dragging) return;
    const rect = this.shadowRoot
      .getElementById("stage")
      .getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    this.bucket.style.left = `${Math.max(30, Math.min(rect.width - 30, x))}px`;
    this.bucket.style.bottom = "auto";
    this.bucket.style.top = `${Math.max(80, Math.min(rect.height - 110, y))}px`;
  }

  dropOnWall(e) {
    if (!this.running) return;
    const wall = e.target.closest(".wall");
    if (!wall) return;
    const correctWall = wall.dataset.color === this.target.key;
    const correctPaint = this.bucketColor.key === this.target.key;
    if (correctWall && correctPaint) {
      this.score += 2;
      this.scoreboard.setAttribute("score", String(this.score));
      this.flash.className = "flash on";
      setTimeout(() => (this.flash.className = "flash"), 120);
      this.pickNext();
      return;
    }
    this.lives -= 1;
    this.scoreboard.setAttribute("lives", String(this.lives));
    this.flash.className = "flash bad on";
    setTimeout(() => (this.flash.className = "flash"), 120);
    if (this.lives <= 0) return this.end("mess");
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
          label: `verfwerk in ${GAME_TIME - this.timeLeft}s`,
          title: reason === "mess" ? "Alles vol verf!" : "Muur gekleurd!",
        },
      }),
    );
  }
}

customElements.define("kk-game-paint", KkGamePaint);
