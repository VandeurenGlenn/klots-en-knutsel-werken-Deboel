// <kk-game-platform> — Klusronde.
// Spring over planken terwijl Robby automatisch vooruit rent.

const W = 480;
const H = 600;
const GAME_TIME = 35;
const START_LIVES = 3;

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
      background:
        linear-gradient(180deg, #fff7f0 0%, #f4ece6 55%, #ead9c9 100%);
      user-select: none;
      touch-action: none;
    }
    .sky { position: absolute; inset: 0 0 auto 0; height: 34%; background: radial-gradient(circle at 40% 45%, rgba(255,255,255,0.85) 0 9%, transparent 10%), radial-gradient(circle at 70% 25%, rgba(255,255,255,0.75) 0 7%, transparent 8%); }
    .track {
      position: absolute; left: 0; right: 0; bottom: 0; height: 40%;
      background: linear-gradient(180deg, rgba(90,138,58,0.18), rgba(90,138,58,0.28));
      border-top: 2px solid rgba(168,84,39,0.2);
      overflow: hidden;
    }
    .groundline { position: absolute; left: 0; right: 0; top: 50%; height: 6px; background: repeating-linear-gradient(90deg, #2a2a2a 0 22px, #c9c1ad 22px 28px); opacity: 0.45; }
    .robby {
      position: absolute; left: 18%; bottom: 16%; transform: translate(-50%, 0);
      filter: drop-shadow(0 4px 6px rgba(0,0,0,0.2));
      z-index: 4;
    }
    .runner { font-size: 4rem; position: absolute; left: 0; bottom: 0; }
    .plank {
      position: absolute; width: 3.2rem; height: 0.8rem; border-radius: 999px;
      background: linear-gradient(180deg, #a8743a, #7a522a); box-shadow: inset 0 2px 0 rgba(255,255,255,0.18);
      bottom: 16%; right: -120px; transform: translateY(0);
    }
    .plank.big { width: 4.4rem; height: 1rem; }
    .plank.small { width: 2.5rem; }
    .hudtip {
      position: absolute; left: 50%; top: 1rem; transform: translateX(-50%);
      background: rgba(255,255,255,0.86); border: 1px solid #ead9c9; border-radius: 999px; padding: 0.25rem 0.7rem;
      color: #6b7280; font-size: 0.78rem; z-index: 2;
    }
    .jump {
      position: absolute; left: 1rem; right: 1rem; bottom: 1rem; display: flex; justify-content: center;
    }
    button {
      font: inherit; cursor: pointer; border-radius: 0.9rem; padding: 0.9rem 1.15rem; font-weight: 800;
      border: 1px solid #ead9c9; background: rgba(255,255,255,0.95); color: #a85427; min-width: 7rem;
    }
    .flash {
      position: absolute; inset: 0; opacity: 0; pointer-events: none; transition: opacity 0.15s;
      background: rgba(185,28,28,0.14);
    }
    .flash.on { opacity: 1; }
  </style>

  <kk-scoreboard score="0" lives="${START_LIVES}" time="${GAME_TIME}"></kk-scoreboard>
  <div class="stage" id="stage">
    <div class="sky"></div>
    <div class="hudtip">Spatie of tik om te springen over losse planken</div>
    <div class="track">
      <div class="groundline"></div>
      <div class="robby" id="robby"><kk-robby size="84" pose="walk"></kk-robby></div>
      <div class="jump"><button id="jump" type="button">Spring</button></div>
    </div>
    <div class="flash" id="flash"></div>
  </div>
`;

class KkGamePlatform extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" }).appendChild(
      template.content.cloneNode(true),
    );
    this.score = 0;
    this.lives = START_LIVES;
    this.timeLeft = GAME_TIME;
    this.running = false;
    this.jumping = false;
    this.jumpY = 0;
    this.jumpV = 0;
    this.speed = 170;
    this.spawnTimer = 0;
    this.planks = [];
  }

  connectedCallback() {
    this.scoreboard = this.shadowRoot.querySelector("kk-scoreboard");
    this.stage = this.shadowRoot.getElementById("stage");
    this.robby = this.shadowRoot.getElementById("robby");
    this.jumpBtn = this.shadowRoot.getElementById("jump");
    this.flash = this.shadowRoot.getElementById("flash");

    this.jumpBtn.addEventListener("click", () => this.jump());
    this.keyHandler = (e) => {
      if (e.key === " " || e.key === "ArrowUp") {
        e.preventDefault();
        this.jump();
      }
    };
    window.addEventListener("keydown", this.keyHandler);

    this.stage.addEventListener("pointerdown", () => this.jump());
    this.start();
  }

  disconnectedCallback() {
    this.stop();
    window.removeEventListener("keydown", this.keyHandler);
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.lastFrame = performance.now();
    this.timer = setInterval(() => {
      this.timeLeft -= 1;
      this.score += 1;
      this.speed += 2;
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
    clearTimeout(this.spawnHandle);
  }

  jump() {
    if (!this.running || this.jumping) return;
    this.jumping = true;
    this.jumpV = -560;
  }

  spawnPlank() {
    const el = document.createElement("div");
    const type =
      Math.random() < 0.35 ? "big" : Math.random() < 0.5 ? "small" : "";
    el.className = `plank ${type}`.trim();
    const laneY = 22 + Math.random() * 16;
    el.style.bottom = `${laneY}%`;
    this.stage.querySelector(".track").appendChild(el);
    this.planks.push({ el, x: W + 30, type, hit: false, laneY });
  }

  tick(now) {
    if (!this.running) return;
    const dt = Math.min(0.033, (now - this.lastFrame) / 1000 || 0);
    this.lastFrame = now;

    this.spawnTimer += dt;
    const spawnEvery = Math.max(0.75, 1.65 - this.score * 0.02);
    if (this.spawnTimer >= spawnEvery) {
      this.spawnTimer = 0;
      this.spawnPlank();
    }

    if (this.jumping) {
      this.jumpV += 1500 * dt;
      this.jumpY += this.jumpV * dt;
      if (this.jumpY >= 0) {
        this.jumpY = 0;
        this.jumping = false;
        this.jumpV = 0;
      }
    }
    this.robby.style.transform = `translate(-50%, ${-this.jumpY}px)`;

    const robbyX =
      this.robby.getBoundingClientRect().left +
      this.robby.getBoundingClientRect().width / 2;
    const trackRect = this.stage
      .querySelector(".track")
      .getBoundingClientRect();

    for (let i = this.planks.length - 1; i >= 0; i--) {
      const plank = this.planks[i];
      plank.x -= this.speed * dt;
      plank.el.style.left = `${plank.x}px`;
      if (!plank.hit) {
        const plankCenter = trackRect.left + plank.x;
        const withinX = plankCenter > robbyX - 26 && plankCenter < robbyX + 26;
        const lowJump = this.jumpY < 16;
        if (withinX && lowJump) {
          plank.hit = true;
          this.lives -= 1;
          this.scoreboard.setAttribute("lives", String(this.lives));
          this.flash.className = "flash on";
          setTimeout(() => (this.flash.className = "flash"), 120);
          if (this.lives <= 0) return this.end("crash");
        }
      }
      if (plank.x < -80) {
        plank.el.remove();
        this.planks.splice(i, 1);
      }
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
          label: `meters gelopen in ${GAME_TIME - this.timeLeft}s`,
          title: reason === "crash" ? "Robby valt bijna!" : "Ronde uitgelopen!",
        },
      }),
    );
  }
}

customElements.define("kk-game-platform", KkGamePlatform);
