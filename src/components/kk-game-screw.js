// <kk-game-screw> — Schroef-snel.
// Volg de knipperende pijlen en druk de juiste toets in voordat de tijd op is.

const GAME_TIME = 25;
const START_LIVES = 3;
const DIRECTIONS = ["ArrowUp", "ArrowRight", "ArrowDown", "ArrowLeft"];
const ICONS = {
  ArrowUp: "⬆️",
  ArrowRight: "➡️",
  ArrowDown: "⬇️",
  ArrowLeft: "⬅️",
};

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
      background: linear-gradient(180deg, #fff7f0 0%, #f4ece6 56%, #e8d5c0 100%);
      user-select: none;
    }
    .hudtip {
      position: absolute; left: 50%; top: 1rem; transform: translateX(-50%);
      background: rgba(255,255,255,0.86); border: 1px solid #ead9c9;
      border-radius: 999px; padding: 0.25rem 0.7rem; color: #6b7280; font-size: 0.78rem;
      z-index: 2;
    }
    .machine {
      position: absolute; left: 50%; top: 50%; transform: translate(-50%, -42%);
      width: min(88%, 360px); display: grid; gap: 1rem; place-items: center;
    }
    .board {
      width: 100%; background: rgba(255,255,255,0.9); border: 1px solid #ead9c9;
      border-radius: 1rem; padding: 1rem; text-align: center; box-shadow: 0 12px 30px rgba(168,84,39,0.12);
    }
    .robot { font-size: 3.5rem; }
    .prompt { font-size: 3rem; line-height: 1; margin: 0.25rem 0 0.35rem; }
    .label { color: #4b5563; font-size: 0.95rem; }
    .rail {
      display: grid; grid-template-columns: repeat(4, 1fr); gap: 0.5rem; width: 100%;
    }
    .key {
      border: 1px solid #ead9c9; background: #fff; border-radius: 0.9rem; padding: 0.8rem 0.5rem;
      text-align: center; font-weight: 800; color: #a85427; font-size: 1.2rem;
      opacity: 0.55; transition: transform 0.12s, opacity 0.12s, border-color 0.12s;
    }
    .key.active {
      opacity: 1; transform: translateY(-2px); border-color: #a85427; box-shadow: 0 8px 18px rgba(168,84,39,0.12);
      background: #fff7f0;
    }
    .progress {
      width: 100%; height: 14px; background: rgba(255,255,255,0.82); border: 1px solid #ead9c9;
      border-radius: 999px; overflow: hidden;
    }
    .fill { height: 100%; width: 0%; background: linear-gradient(90deg, #a85427, #f0c419); }
    .controls {
      position: absolute; left: 1rem; right: 1rem; bottom: 1rem; display: grid; grid-template-columns: repeat(4, 1fr); gap: 0.45rem;
    }
    button {
      appearance: none; border: 1px solid #ead9c9; background: rgba(255,255,255,0.95);
      border-radius: 0.85rem; font: inherit; font-weight: 800; color: #a85427; padding: 0.7rem 0.3rem; cursor: pointer;
    }
    .flash {
      position: absolute; inset: 0; pointer-events: none; opacity: 0; transition: opacity 0.15s;
      background: rgba(22,101,52,0.12);
    }
    .flash.bad { background: rgba(185,28,28,0.16); }
    .flash.on { opacity: 1; }
  </style>

  <kk-scoreboard score="0" lives="${START_LIVES}" time="${GAME_TIME}"></kk-scoreboard>
  <div class="stage" id="stage">
    <div class="hudtip">Druk de juiste pijl om de schroef vast te zetten</div>
    <div class="machine">
      <div class="board">
        <div class="robot">🤖🔩</div>
        <div class="prompt" id="prompt">⬆️</div>
        <div class="label" id="label">Pak de juiste richting!</div>
      </div>
      <div class="progress"><div class="fill" id="fill"></div></div>
      <div class="rail" id="rail"></div>
    </div>
    <div class="controls">
      <button data-key="ArrowUp" type="button">⬆️</button>
      <button data-key="ArrowRight" type="button">➡️</button>
      <button data-key="ArrowDown" type="button">⬇️</button>
      <button data-key="ArrowLeft" type="button">⬅️</button>
    </div>
    <div class="flash" id="flash"></div>
  </div>
`;

class KkGameScrew extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" }).appendChild(
      template.content.cloneNode(true),
    );
    this.score = 0;
    this.lives = START_LIVES;
    this.timeLeft = GAME_TIME;
    this.running = false;
    this.roundTime = 0;
    this.roundMax = 1.45;
    this.current = null;
  }

  connectedCallback() {
    this.scoreboard = this.shadowRoot.querySelector("kk-scoreboard");
    this.prompt = this.shadowRoot.getElementById("prompt");
    this.label = this.shadowRoot.getElementById("label");
    this.fill = this.shadowRoot.getElementById("fill");
    this.rail = this.shadowRoot.getElementById("rail");
    this.flash = this.shadowRoot.getElementById("flash");

    this.shadowRoot.querySelectorAll("button[data-key]").forEach((button) => {
      button.addEventListener("click", () => this.hit(button.dataset.key));
    });

    this.keyHandler = (e) => {
      if (DIRECTIONS.includes(e.key)) this.hit(e.key);
    };
    window.addEventListener("keydown", this.keyHandler);

    this.renderRail();
    this.nextRound();
    this.start();
  }

  disconnectedCallback() {
    this.stop();
    window.removeEventListener("keydown", this.keyHandler);
  }

  renderRail() {
    this.rail.innerHTML = "";
    for (const dir of DIRECTIONS) {
      const key = document.createElement("div");
      key.className = "key";
      key.dataset.key = dir;
      key.textContent = ICONS[dir];
      this.rail.appendChild(key);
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
    this.raf = requestAnimationFrame((t) => this.tick(t));
  }

  stop() {
    this.running = false;
    clearInterval(this.timer);
    cancelAnimationFrame(this.raf);
    clearTimeout(this.roundTimer);
  }

  nextRound() {
    this.current = DIRECTIONS[Math.floor(Math.random() * DIRECTIONS.length)];
    this.prompt.textContent = ICONS[this.current];
    this.label.textContent = "Zoek de juiste toets!";
    this.roundTime = 0;
    this.roundMax = Math.max(0.75, 1.45 - this.score * 0.03);
    this.markActive();
  }

  markActive() {
    this.rail.querySelectorAll(".key").forEach((el) => {
      el.classList.toggle("active", el.dataset.key === this.current);
    });
  }

  tick(now) {
    if (!this.running) return;
    this.roundTime += 1 / 60;
    this.fill.style.width = `${Math.min(100, (this.roundTime / this.roundMax) * 100)}%`;
    if (this.roundTime >= this.roundMax) this.miss();
    this.raf = requestAnimationFrame((t) => this.tick(t));
  }

  hit(key) {
    if (!this.running || !this.current) return;
    if (key === this.current) {
      this.score += 1;
      this.scoreboard.setAttribute("score", String(this.score));
      this.flash.className = "flash on";
      this.label.textContent = "Goed vastgedraaid!";
      setTimeout(() => (this.flash.className = "flash"), 120);
      this.nextRound();
      return;
    }
    this.miss();
  }

  miss() {
    if (!this.running) return;
    this.lives -= 1;
    this.scoreboard.setAttribute("lives", String(this.lives));
    this.flash.className = "flash bad on";
    this.label.textContent = "Fout gereedschap!";
    setTimeout(() => (this.flash.className = "flash"), 120);
    if (this.lives <= 0) return this.end("fail");
    this.nextRound();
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
          label: `schroeven vast in ${GAME_TIME - this.timeLeft}s`,
          title: reason === "fail" ? "Schroef kwijt!" : "Alles vast!",
        },
      }),
    );
  }
}

customElements.define("kk-game-screw", KkGameScrew);
