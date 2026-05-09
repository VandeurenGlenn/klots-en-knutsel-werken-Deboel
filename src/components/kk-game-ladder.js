// <kk-game-ladder> — Wankele Ladder.
// Houd Robby in balans door links/rechts te sturen en de ladder recht te houden.

const GAME_TIME = 30;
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
      background:
        radial-gradient(circle at 50% 35%, rgba(255,255,255,0.9) 0 18%, transparent 19%),
        linear-gradient(180deg, #fff7f0 0%, #f4ece6 62%, #e8d5c0 100%);
      user-select: none;
      touch-action: none;
    }

    .wall {
      position: absolute;
      inset: auto 0 0 0;
      height: 42%;
      background:
        linear-gradient(180deg, rgba(168,84,39,0.08), rgba(168,84,39,0.02)),
        repeating-linear-gradient(
          0deg,
          #d8b894 0 28px,
          #cfaa7b 28px 30px
        );
      border-top: 2px solid rgba(168,84,39,0.25);
    }

    .ladder-wrap {
      position: absolute;
      left: 50%;
      bottom: 16%;
      width: 230px;
      height: 350px;
      transform: translateX(-50%);
      transform-origin: 50% 100%;
      transition: transform 0.05s linear;
    }

    .ladder {
      position: absolute;
      inset: 0;
      font-size: 18rem;
      display: grid;
      place-items: center;
      filter: drop-shadow(0 10px 10px rgba(0,0,0,0.15));
    }

    .robby {
      position: absolute;
      left: 50%;
      top: 8%;
      transform: translateX(-50%);
      filter: drop-shadow(0 6px 8px rgba(0,0,0,0.18));
      pointer-events: none;
    }

    .controls {
      position: absolute;
      left: 1rem;
      right: 1rem;
      bottom: 1rem;
      display: flex;
      justify-content: space-between;
      gap: 0.75rem;
    }

    button {
      appearance: none;
      border: 1px solid #ead9c9;
      background: rgba(255,255,255,0.94);
      color: #a85427;
      border-radius: 0.9rem;
      font: inherit;
      font-weight: 800;
      padding: 0.9rem 1rem;
      min-width: 5.5rem;
      cursor: pointer;
    }

    .meter {
      position: absolute;
      left: 50%;
      top: 1rem;
      transform: translateX(-50%);
      width: min(84%, 340px);
      background: rgba(255,255,255,0.88);
      border: 1px solid #ead9c9;
      border-radius: 999px;
      overflow: hidden;
      height: 16px;
      box-shadow: inset 0 1px 2px rgba(0,0,0,0.08);
    }
    .fill {
      height: 100%;
      width: 50%;
      background: linear-gradient(90deg, #a85427, #f0c419);
      transform-origin: 50% 50%;
    }
    .center {
      position: absolute;
      inset: 0;
      border-left: 2px dashed rgba(168,84,39,0.45);
      width: 0;
      left: 50%;
    }

    .tip {
      position: absolute;
      top: 2.2rem;
      left: 50%;
      transform: translateX(-50%);
      color: #6b7280;
      font-size: 0.8rem;
      background: rgba(255,255,255,0.8);
      padding: 0.2rem 0.55rem;
      border-radius: 999px;
    }
  </style>

  <kk-scoreboard score="0" lives="${START_LIVES}" time="${GAME_TIME}"></kk-scoreboard>
  <div class="stage" id="stage" tabindex="0" aria-label="Wankele ladder game">
    <div class="meter"><div class="fill" id="fill"></div><div class="center"></div></div>
    <div class="tip">Houd de ladder recht met links/rechts of de knoppen</div>
    <div class="wall"></div>
    <div class="ladder-wrap" id="wrap">
      <div class="ladder">🪜</div>
      <div class="robby"><kk-robby size="78" pose="think"></kk-robby></div>
    </div>
    <div class="controls">
      <button id="left" type="button">← Links</button>
      <button id="right" type="button">Rechts →</button>
    </div>
  </div>
`;

class KkGameLadder extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" }).appendChild(
      template.content.cloneNode(true),
    );
    this.timeLeft = GAME_TIME;
    this.lives = START_LIVES;
    this.score = 0;
    this.running = false;
    this.angle = 0;
    this.velocity = 0;
    this.pressed = 0;
    this.lastFrame = 0;
  }

  connectedCallback() {
    this.scoreboard = this.shadowRoot.querySelector("kk-scoreboard");
    this.stage = this.shadowRoot.getElementById("stage");
    this.wrap = this.shadowRoot.getElementById("wrap");
    this.fill = this.shadowRoot.getElementById("fill");
    this.leftBtn = this.shadowRoot.getElementById("left");
    this.rightBtn = this.shadowRoot.getElementById("right");

    const down = (dir) => {
      this.pressed = dir;
      this.stage.focus();
    };
    const up = () => {
      this.pressed = 0;
    };

    this.leftBtn.addEventListener("pointerdown", () => down(-1));
    this.rightBtn.addEventListener("pointerdown", () => down(1));
    this.leftBtn.addEventListener("pointerup", up);
    this.rightBtn.addEventListener("pointerup", up);
    this.leftBtn.addEventListener("pointerleave", up);
    this.rightBtn.addEventListener("pointerleave", up);

    this.keyDown = (e) => {
      if (e.key === "ArrowLeft") this.pressed = -1;
      if (e.key === "ArrowRight") this.pressed = 1;
    };
    this.keyUp = (e) => {
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") this.pressed = 0;
    };
    window.addEventListener("keydown", this.keyDown);
    window.addEventListener("keyup", this.keyUp);

    this.start();
  }

  disconnectedCallback() {
    this.stop();
    window.removeEventListener("keydown", this.keyDown);
    window.removeEventListener("keyup", this.keyUp);
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.lastFrame = performance.now();
    this.timer = setInterval(() => {
      this.timeLeft -= 1;
      this.score += 1;
      this.scoreboard.setAttribute("time", String(this.timeLeft));
      this.scoreboard.setAttribute("score", String(this.score));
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
    const dt = Math.min(0.033, (now - this.lastFrame) / 1000 || 0);
    this.lastFrame = now;

    const gravity = 36;
    const steering = this.pressed * 75;
    this.velocity += (steering - this.angle * gravity) * dt;
    this.velocity *= Math.pow(0.84, dt * 60);
    this.angle += this.velocity * dt;

    const wobble = Math.abs(this.angle);
    this.fill.style.width = `${Math.max(0, Math.min(100, 50 + wobble * 3))}%`;
    this.wrap.style.transform = `translateX(-50%) rotate(${this.angle}deg)`;

    if (wobble > 22) {
      this.lives -= 1;
      this.scoreboard.setAttribute("lives", String(this.lives));
      this.angle *= 0.45;
      this.velocity *= -0.3;
      if (this.lives <= 0) return this.end("fall");
    }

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
          label: `balans in ${GAME_TIME - this.timeLeft}s`,
          title:
            reason === "fall"
              ? "Robby is van de ladder!"
              : "Nog recht gehouden!",
        },
      }),
    );
  }
}

customElements.define("kk-game-ladder", KkGameLadder);
