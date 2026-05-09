// <kk-game-bees> — Bijen vliegen naar Robby. Klik ze weg!
const W = 480;
const H = 600;

const template = document.createElement("template");
template.innerHTML = /* html */ `
  <style>
    :host { display: block; width: ${W}px; max-width: 100%; }

    .stage {
      position: relative;
      width: 100%;
      aspect-ratio: ${W} / ${H};
      background:
        radial-gradient(circle at 50% 50%, #fff7f0 0%, #f4ece6 60%, #d8b894 100%);
      border: 2px solid #a85427;
      border-radius: 1rem;
      overflow: hidden;
      touch-action: manipulation;
      user-select: none;
      cursor: crosshair;
    }

    .robby {
      position: absolute;
      left: 50%;
      top: 50%;
      transform: translate(-50%, -50%);
      pointer-events: none;
      filter: drop-shadow(0 2px 2px rgba(0, 0, 0, 0.25));
      transition: transform 0.1s;
    }
    .robby.hit { animation: shake 0.25s; }

    @keyframes shake {
      0%, 100% { transform: translate(-50%, -50%); }
      25% { transform: translate(-58%, -50%) rotate(-8deg); }
      75% { transform: translate(-42%, -50%) rotate(8deg); }
    }

    .bee {
      position: absolute;
      font-size: 28px;
      transform: translate(-50%, -50%);
      cursor: pointer;
      will-change: top, left;
      filter: drop-shadow(0 0 4px rgba(168, 84, 39, 0.4));
    }

    .splat {
      position: absolute;
      transform: translate(-50%, -50%);
      font-weight: 700;
      color: #a85427;
      pointer-events: none;
      animation: rise 0.5s ease-out forwards;
    }
    @keyframes rise {
      to { transform: translate(-50%, -150%); opacity: 0; }
    }

    .flash {
      position: absolute;
      inset: 0;
      background: rgba(185, 28, 28, 0.25);
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.15s;
    }
    .flash.on { opacity: 1; }
  </style>

  <kk-scoreboard score="0" lives="3" time="0"></kk-scoreboard>
  <div class="stage" id="stage" aria-label="Speelveld">
    <div class="robby" id="robby"><kk-robby size="112" pose="panic"></kk-robby></div>
    <div class="flash" id="flash"></div>
  </div>
`;

class KkGameBees extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" }).appendChild(
      template.content.cloneNode(true),
    );
    this.score = 0;
    this.lives = 3;
    this.time = 0;
    this.bees = []; // {el, x, y, vx, vy}
    this.spawnEvery = 1.0;
    this.spawnAccum = 0;
    this.lastFrame = 0;
    this.running = false;
  }

  connectedCallback() {
    this.scoreboard = this.shadowRoot.querySelector("kk-scoreboard");
    this.stage = this.shadowRoot.getElementById("stage");
    this.robby = this.shadowRoot.getElementById("robby");
    this.flash = this.shadowRoot.getElementById("flash");

    this.start();
  }

  disconnectedCallback() {
    this.running = false;
    cancelAnimationFrame(this.rafId);
    clearInterval(this.tickTimer);
  }

  start() {
    this.running = true;
    this.lastFrame = performance.now();
    this.rafId = requestAnimationFrame((t) => this.tick(t));
    this.tickTimer = setInterval(() => {
      this.time += 1;
      this.scoreboard.setAttribute("time", String(this.time));
    }, 1000);
  }

  end() {
    if (!this.running) return;
    this.running = false;
    cancelAnimationFrame(this.rafId);
    clearInterval(this.tickTimer);
    for (const b of this.bees) b.el.remove();
    this.bees = [];
    this.dispatchEvent(
      new CustomEvent("game:end", {
        bubbles: true,
        composed: true,
        detail: {
          score: this.score,
          label: `wespen in ${this.time}s`,
          title: "De wespen wonnen!",
        },
      }),
    );
  }

  ratio() {
    return (this.stage.getBoundingClientRect().width || W) / W;
  }

  spawn(difficulty) {
    const edge = Math.floor(Math.random() * 4);
    let x, y;
    if (edge === 0) {
      x = Math.random() * W;
      y = -10;
    } else if (edge === 1) {
      x = W + 10;
      y = Math.random() * H;
    } else if (edge === 2) {
      x = Math.random() * W;
      y = H + 10;
    } else {
      x = -10;
      y = Math.random() * H;
    }

    const cx = W / 2,
      cy = H / 2;
    const dx = cx - x,
      dy = cy - y;
    const dist = Math.hypot(dx, dy) || 1;
    const speed = 60 + Math.random() * 40 + difficulty * 20;
    const vx = (dx / dist) * speed;
    const vy = (dy / dist) * speed;

    const el = document.createElement("div");
    el.className = "bee";
    el.textContent = "🪰"; // wesp alternatief
    el.addEventListener("pointerdown", (e) => {
      e.stopPropagation();
      this.swat(bee);
    });
    this.stage.appendChild(el);
    const bee = { el, x, y, vx, vy };
    this.bees.push(bee);
  }

  swat(bee) {
    const i = this.bees.indexOf(bee);
    if (i < 0) return;
    this.bees.splice(i, 1);
    const x = bee.x,
      y = bee.y;
    bee.el.remove();
    this.score += 1;
    this.scoreboard.setAttribute("score", String(this.score));

    const splat = document.createElement("div");
    splat.className = "splat";
    splat.textContent = "+1";
    const r = this.ratio();
    splat.style.left = `${x * r}px`;
    splat.style.top = `${y * r}px`;
    this.stage.appendChild(splat);
    setTimeout(() => splat.remove(), 500);
  }

  tick(now) {
    if (!this.running) return;
    const dt = Math.min(0.05, (now - this.lastFrame) / 1000);
    this.lastFrame = now;

    const difficulty = 1 + this.time / 20;
    this.spawnAccum += dt;
    if (this.spawnAccum >= this.spawnEvery / difficulty) {
      this.spawnAccum = 0;
      this.spawn(difficulty);
    }

    const r = this.ratio();
    const cx = W / 2,
      cy = H / 2;
    for (let i = this.bees.length - 1; i >= 0; i--) {
      const b = this.bees[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.el.style.left = `${b.x * r}px`;
      b.el.style.top = `${b.y * r}px`;

      if (Math.hypot(b.x - cx, b.y - cy) < 26) {
        this.bees.splice(i, 1);
        b.el.remove();
        this.lives -= 1;
        this.scoreboard.setAttribute("lives", String(this.lives));
        this.robby.classList.remove("hit");
        void this.robby.offsetWidth;
        this.robby.classList.add("hit");
        const robbyEl = this.robby.querySelector("kk-robby");
        if (robbyEl) {
          const stings = ["Auw!", "Een bij!", "Aaai!", "Niet steken!", "Help!"];
          robbyEl.setAttribute("shout", "");
          robbyEl.say(stings[Math.floor(Math.random() * stings.length)], 900);
          setTimeout(() => robbyEl.removeAttribute("shout"), 900);
        }
        this.flash.classList.add("on");
        setTimeout(() => this.flash.classList.remove("on"), 150);
        if (this.lives <= 0) return this.end();
      }
    }

    this.rafId = requestAnimationFrame((t) => this.tick(t));
  }
}

customElements.define("kk-game-bees", KkGameBees);
