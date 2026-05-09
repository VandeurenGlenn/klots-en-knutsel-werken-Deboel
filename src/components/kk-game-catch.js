// <kk-game-catch> — Robby Deboel laat z'n gereedschap vallen, jij vangt het op.
const W = 480;
const H = 600;
const GAME_TIME = 30; // seconden

const ITEMS = {
  hammer: { emoji: "🔨", points: 1, good: true },
  screwdriver: { emoji: "🪛", points: 2, good: true },
  wrench: { emoji: "🔧", points: 2, good: true },
  saw: { emoji: "🪚", points: 3, good: true },
  bolt: { emoji: "🔩", points: 3, good: true },
  paint: { emoji: "🪣", points: 4, good: true },
  bee: { emoji: "🪰", points: 0, good: false }, // wesp alternatief
  trap: { emoji: "🪤", points: 0, good: false },
};

const template = document.createElement("template");
template.innerHTML = /* html */ `
  <style>
    :host {
      display: block;
      width: ${W}px;
      max-width: 100%;
    }

    .stage {
      position: relative;
      width: 100%;
      aspect-ratio: ${W} / ${H};
      background: linear-gradient(180deg, #fff7f0 0%, #f4ece6 60%, #e8d5c0 100%);
      border: 2px solid #a85427;
      border-radius: 1rem;
      overflow: hidden;
      touch-action: none;
      cursor: none;
      user-select: none;
    }

    .scaffold {
      position: absolute;
      top: 56px;
      left: 0;
      right: 0;
      height: 10px;
      background: repeating-linear-gradient(
        90deg,
        #8b4620 0 18px,
        #6b3417 18px 22px
      );
      box-shadow: 0 2px 0 rgba(0, 0, 0, 0.2);
    }

    .robby {
      position: absolute;
      top: -10px;
      transform: translate(-50%, 0) scaleX(1);
      pointer-events: none;
      filter: drop-shadow(0 1px 1px rgba(0, 0, 0, 0.25));
    }

    .robby.flip { transform: translate(-50%, 0) scaleX(-1); }

    .robby.wobble { animation: wobble 0.35s ease-in-out; }

    @keyframes wobble {
      0%, 100% { transform: translate(-50%, 0) rotate(0); }
      25% { transform: translate(-50%, 0) rotate(-12deg); }
      75% { transform: translate(-50%, 0) rotate(12deg); }
    }

    .item {
      position: absolute;
      font-size: 30px;
      line-height: 1;
      transform: translate(-50%, -50%);
      will-change: top, left;
      pointer-events: none;
    }

    .item.bad { filter: drop-shadow(0 0 6px rgba(185, 28, 28, 0.6)); }

    .basket {
      position: absolute;
      bottom: 10px;
      font-size: 56px;
      line-height: 1;
      transform: translate(-50%, 0);
      pointer-events: none;
      filter: drop-shadow(0 2px 3px rgba(168, 84, 39, 0.4));
    }

    .floating {
      position: absolute;
      transform: translate(-50%, -50%);
      font-weight: 700;
      pointer-events: none;
      animation: rise 0.8s ease-out forwards;
      font-size: 1rem;
    }

    .floating.plus { color: #a85427; }
    .floating.minus { color: #b91c1c; }

    @keyframes rise {
      to {
        transform: translate(-50%, -150%);
        opacity: 0;
      }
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

  <kk-scoreboard score="0" lives="3" time="${GAME_TIME}"></kk-scoreboard>
  <div class="stage" id="stage" tabindex="0" aria-label="Speelveld">
    <div class="scaffold"></div>
    <div class="robby" id="robby"><kk-robby size="96" pose="walk"></kk-robby></div>
    <div class="basket" id="basket">🧰</div>
    <div class="flash" id="flash"></div>
  </div>
`;

class KkGameCatch extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" }).appendChild(
      template.content.cloneNode(true),
    );

    this.score = 0;
    this.lives = 3;
    this.timeLeft = GAME_TIME;

    this.basketX = W / 2;
    this.targetX = W / 2;

    this.robbyX = W / 2;
    this.robbyDir = 1;
    this.robbySpeed = 90;
    this.dropTimer = 0;
    this.dropEvery = 1.0;

    this.items = [];
    this.lastFrame = 0;
    this.running = false;
    this.keys = { left: false, right: false };
  }

  connectedCallback() {
    this.scoreboard = this.shadowRoot.querySelector("kk-scoreboard");
    this.stage = this.shadowRoot.getElementById("stage");
    this.basket = this.shadowRoot.getElementById("basket");
    this.robby = this.shadowRoot.getElementById("robby");
    this.flash = this.shadowRoot.getElementById("flash");

    this.placeBasket();
    this.placeRobby();

    this.onPointer = (e) => this.handlePointer(e);
    this.onKeyDown = (e) => this.handleKey(e, true);
    this.onKeyUp = (e) => this.handleKey(e, false);

    this.stage.addEventListener("pointermove", this.onPointer);
    this.stage.addEventListener("pointerdown", this.onPointer);
    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("keyup", this.onKeyUp);

    this.stage.focus();
    this.start();
  }

  disconnectedCallback() {
    this.running = false;
    cancelAnimationFrame(this.rafId);
    clearInterval(this.timerId);
    window.removeEventListener("keydown", this.onKeyDown);
    window.removeEventListener("keyup", this.onKeyUp);
  }

  start() {
    this.running = true;
    this.lastFrame = performance.now();
    this.rafId = requestAnimationFrame((t) => this.tick(t));
    this.timerId = setInterval(() => {
      this.timeLeft -= 1;
      this.scoreboard.setAttribute("time", String(this.timeLeft));
      if (this.timeLeft <= 0) this.end();
    }, 1000);
  }

  end() {
    if (!this.running) return;
    this.running = false;
    cancelAnimationFrame(this.rafId);
    clearInterval(this.timerId);
    this.dispatchEvent(
      new CustomEvent("game:end", {
        bubbles: true,
        composed: true,
        detail: { score: this.score },
      }),
    );
  }

  handleKey(e, down) {
    if (e.key === "ArrowLeft") {
      this.keys.left = down;
      e.preventDefault();
    } else if (e.key === "ArrowRight") {
      this.keys.right = down;
      e.preventDefault();
    }
  }

  handlePointer(e) {
    const rect = this.stage.getBoundingClientRect();
    const ratio = W / rect.width;
    const x = (e.clientX - rect.left) * ratio;
    this.targetX = Math.max(40, Math.min(W - 40, x));
  }

  ratio() {
    return (this.stage.getBoundingClientRect().width || W) / W;
  }

  placeBasket() {
    this.basket.style.left = `${this.basketX * this.ratio()}px`;
  }

  placeRobby() {
    this.robby.style.left = `${this.robbyX * this.ratio()}px`;
    this.robby.classList.toggle("flip", this.robbyDir < 0);
  }

  tick(now) {
    if (!this.running) return;
    const dt = Math.min(0.05, (now - this.lastFrame) / 1000);
    this.lastFrame = now;

    const elapsed = GAME_TIME - this.timeLeft;
    const difficulty = 1 + elapsed / 25;

    const speed = 520;
    if (this.keys.left || this.keys.right) {
      const dir = (this.keys.right ? 1 : 0) - (this.keys.left ? 1 : 0);
      this.basketX = Math.max(
        40,
        Math.min(W - 40, this.basketX + dir * speed * dt),
      );
      this.targetX = this.basketX;
    } else {
      this.basketX += (this.targetX - this.basketX) * Math.min(1, dt * 12);
    }
    this.placeBasket();

    this.robbyX += this.robbyDir * this.robbySpeed * difficulty * dt;
    if (this.robbyX < 30) {
      this.robbyX = 30;
      this.robbyDir = 1;
    }
    if (this.robbyX > W - 30) {
      this.robbyX = W - 30;
      this.robbyDir = -1;
    }
    this.placeRobby();

    this.dropTimer += dt;
    if (this.dropTimer >= this.dropEvery / difficulty) {
      this.dropTimer = 0;
      this.dropFromRobby(difficulty);
      if (Math.random() < 0.2) this.robbyDir *= -1;
    }

    const r = this.ratio();
    const basketTopY = H - 60;
    const catchHalf = 38;

    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i];
      it.y += it.vy * dt;
      it.x += it.vx * dt;
      it.vy += 30 * dt;
      it.el.style.left = `${it.x * r}px`;
      it.el.style.top = `${it.y * r}px`;

      const caught =
        it.y >= basketTopY &&
        it.y <= basketTopY + 30 &&
        Math.abs(it.x - this.basketX) <= catchHalf;

      if (caught) {
        this.collect(it);
        it.el.remove();
        this.items.splice(i, 1);
      } else if (it.y > H + 30) {
        it.el.remove();
        this.items.splice(i, 1);
      }
    }

    this.rafId = requestAnimationFrame((t) => this.tick(t));
  }

  dropFromRobby(difficulty) {
    const badChance = Math.min(0.28, 0.12 + (difficulty - 1) * 0.12);
    let key;
    if (Math.random() < badChance) {
      key = Math.random() < 0.6 ? "bee" : "trap";
    } else {
      const goods = [
        "hammer",
        "hammer",
        "screwdriver",
        "wrench",
        "saw",
        "bolt",
        "paint",
      ];
      key = goods[Math.floor(Math.random() * goods.length)];
    }

    const def = ITEMS[key];
    const el = document.createElement("span");
    el.className = "item" + (def.good ? "" : " bad");
    el.textContent = def.emoji;
    this.stage.appendChild(el);

    this.robby.classList.remove("wobble");
    void this.robby.offsetWidth;
    this.robby.classList.add("wobble");

    this.items.push({
      el,
      key,
      x: this.robbyX,
      y: 70,
      vx: (Math.random() - 0.5) * 60,
      vy: 140 + Math.random() * 60,
    });
  }

  collect(item) {
    const def = ITEMS[item.key];
    const robbyEl = this.robby.querySelector("kk-robby");
    if (def.good) {
      this.score += def.points;
      this.scoreboard.setAttribute("score", String(this.score));
      this.showFloater(item.x, `+${def.points}`, "plus");
      if (robbyEl && Math.random() < 0.35) robbyEl.say("Top!", 900);
    } else {
      this.lives -= 1;
      this.scoreboard.setAttribute("lives", String(this.lives));
      this.showFloater(item.x, "Au!", "minus");
      this.flashStage();
      if (robbyEl)
        robbyEl.say(item.key === "bee" ? "Een wesp!" : "Aaaaai!", 1100);
      if (this.lives <= 0) this.end();
    }
  }

  showFloater(x, text, kind) {
    const r = this.ratio();
    const el = document.createElement("div");
    el.className = `floating ${kind}`;
    el.textContent = text;
    el.style.left = `${x * r}px`;
    el.style.top = `${(H - 80) * r}px`;
    this.stage.appendChild(el);
    setTimeout(() => el.remove(), 800);
  }

  flashStage() {
    this.flash.classList.add("on");
    setTimeout(() => this.flash.classList.remove("on"), 150);
  }
}

customElements.define("kk-game-catch", KkGameCatch);
