// <kk-game-saw> — Zaag-de-plank.
// Volg de wiebelende zaaglijn zo lang mogelijk met je muis of vinger.

const GAME_TIME = 28;
const START_LIVES = 3;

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
      background: linear-gradient(180deg, #fff7f0 0%, #f4ece6 60%, #e8d5c0 100%);
      user-select: none;
      touch-action: none;
      cursor: crosshair;
    }
    .header {
      position: absolute; left: 50%; top: 1rem; transform: translateX(-50%);
      background: rgba(255,255,255,0.86); border: 1px solid #ead9c9; border-radius: 999px;
      padding: 0.25rem 0.7rem; font-size: 0.78rem; color: #6b7280; z-index: 2;
    }
    .work {
      position: absolute; left: 1rem; right: 1rem; top: 3.4rem; bottom: 5rem;
      background: rgba(255,255,255,0.4); border: 1px solid #ead9c9; border-radius: 1rem;
      overflow: hidden;
    }
    .plank {
      position: absolute; left: 4%; right: 4%; top: 50%; height: 16px; transform: translateY(-50%);
      background: linear-gradient(180deg, #b47a44, #8b4620); border-radius: 999px;
      box-shadow: inset 0 2px 0 rgba(255,255,255,0.16);
    }
    .line {
      position: absolute; inset: 0; opacity: 0.72;
    }
    .line path { fill: none; stroke: #a85427; stroke-width: 6; stroke-linecap: round; stroke-linejoin: round; }
    .saw {
      position: absolute; width: 3rem; height: 3rem; border-radius: 50%;
      background: #fff; border: 2px solid #ead9c9; display: grid; place-items: center;
      font-size: 1.6rem; box-shadow: 0 4px 10px rgba(0,0,0,0.12); pointer-events: none;
      transform: translate(-50%, -50%);
    }
    .finger {
      position: absolute; left: 50%; top: 12%; transform: translateX(-50%);
      font-size: 4rem; pointer-events: none; filter: drop-shadow(0 2px 4px rgba(0,0,0,0.15));
    }
    .meter {
      position: absolute; left: 1rem; right: 1rem; bottom: 1rem; height: 14px;
      background: rgba(255,255,255,0.84); border: 1px solid #ead9c9; border-radius: 999px; overflow: hidden;
    }
    .fill { height: 100%; width: 0%; background: linear-gradient(90deg, #a85427, #f0c419); }
    .flash {
      position: absolute; inset: 0; opacity: 0; pointer-events: none; transition: opacity 0.15s;
      background: rgba(185,28,28,0.12);
    }
    .flash.on { opacity: 1; }
  </style>

  <kk-scoreboard score="0" lives="${START_LIVES}" time="${GAME_TIME}"></kk-scoreboard>
  <div class="stage" id="stage">
    <div class="header">Volg de zaaglijn — blijf op het hout</div>
    <div class="work" id="work">
      <svg class="line" viewBox="0 0 1000 500" preserveAspectRatio="none">
        <path id="path" d="" />
      </svg>
      <div class="plank"></div>
      <div class="saw" id="saw">🪚</div>
      <div class="finger">✋</div>
    </div>
    <div class="meter"><div class="fill" id="fill"></div></div>
    <div class="flash" id="flash"></div>
  </div>
`;

class KkGameSaw extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" }).appendChild(
      template.content.cloneNode(true),
    );
    this.score = 0;
    this.lives = START_LIVES;
    this.timeLeft = GAME_TIME;
    this.running = false;
    this.progress = 0;
    this.lastFrame = 0;
    this.pointerX = 0;
    this.pointerY = 0;
    this.pointerActive = false;
    this.path = [];
  }

  connectedCallback() {
    this.scoreboard = this.shadowRoot.querySelector("kk-scoreboard");
    this.stage = this.shadowRoot.getElementById("stage");
    this.work = this.shadowRoot.getElementById("work");
    this.saw = this.shadowRoot.getElementById("saw");
    this.pathEl = this.shadowRoot.getElementById("path");
    this.fill = this.shadowRoot.getElementById("fill");
    this.flash = this.shadowRoot.getElementById("flash");

    this.stage.addEventListener("pointermove", (e) => this.track(e));
    this.stage.addEventListener("pointerdown", (e) => this.track(e));
    this.stage.addEventListener(
      "pointerleave",
      () => (this.pointerActive = false),
    );
    this.stage.addEventListener(
      "pointerup",
      () => (this.pointerActive = false),
    );

    this.generatePath();
    this.start();
  }

  disconnectedCallback() {
    this.stop();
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

  generatePath() {
    const points = [];
    let x = 60;
    let y = 250;
    for (let i = 0; i <= 8; i++) {
      x = 60 + i * 105;
      y = 170 + Math.sin(i * 0.8) * 80 + (i % 2 === 0 ? 18 : -18);
      points.push([x, y]);
    }
    this.path = points;
    const d = points
      .map(([px, py], i) => `${i === 0 ? "M" : "L"} ${px} ${py}`)
      .join(" ");
    this.pathEl.setAttribute("d", d);
  }

  track(e) {
    const rect = this.work.getBoundingClientRect();
    this.pointerX = ((e.clientX - rect.left) / rect.width) * 1000;
    this.pointerY = ((e.clientY - rect.top) / rect.height) * 500;
    this.pointerActive = true;
  }

  nearestDistance() {
    let min = Infinity;
    for (const [x, y] of this.path) {
      const dx = this.pointerX - x;
      const dy = this.pointerY - y;
      min = Math.min(min, Math.hypot(dx, dy));
    }
    return min;
  }

  tick(now) {
    if (!this.running) return;
    const dt = Math.min(0.033, (now - this.lastFrame) / 1000 || 0);
    this.lastFrame = now;

    if (this.pointerActive) {
      const rect = this.work.getBoundingClientRect();
      this.saw.style.left = `${Math.max(0, Math.min(rect.width, (this.pointerX / 1000) * rect.width))}px`;
      this.saw.style.top = `${Math.max(0, Math.min(rect.height, (this.pointerY / 500) * rect.height))}px`;

      const dist = this.nearestDistance();
      const good = dist < 70;
      if (good) {
        this.progress += 0.5 * dt * 60;
        this.score += 1;
        this.scoreboard.setAttribute("score", String(this.score));
      } else {
        this.progress -= 0.8 * dt * 60;
        if (Math.random() < 0.04) {
          this.lives -= 1;
          this.scoreboard.setAttribute("lives", String(this.lives));
          this.flash.className = "flash on";
          setTimeout(() => (this.flash.className = "flash"), 120);
          if (this.lives <= 0) return this.end("slip");
        }
      }
    } else {
      this.progress -= 0.3 * dt * 60;
    }

    this.progress = Math.max(0, Math.min(100, this.progress));
    this.fill.style.width = `${this.progress}%`;
    if (this.progress >= 100) return this.end("done");
    this.raf = requestAnimationFrame((t) => this.tick(t));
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
          label: `gezaagd in ${GAME_TIME - this.timeLeft}s`,
          title: reason === "slip" ? "Au, vingers!" : "Plank door!",
        },
      }),
    );
  }
}

customElements.define("kk-game-saw", KkGameSaw);
