// <kk-game-repair> — Repareer de Boel.
// Kies snel het juiste gereedschap voor het defect. Goed antwoord = punten, fout antwoord = leven kwijt.

const GAME_TIME = 45;
const START_LIVES = 3;

const TOOLS = {
  hammer: { emoji: "🔨", label: "Hamer" },
  screwdriver: { emoji: "🪛", label: "Schroevendraaier" },
  wrench: { emoji: "🔧", label: "Steeksleutel" },
  saw: { emoji: "🪚", label: "Zaag" },
  pliers: { emoji: "🪝", label: "Tang" },
  tape: { emoji: "🩹", label: "Tape" },
};

const DEFECTS = [
  {
    icon: "🚪",
    title: "Losse deurklink",
    text: "De klink wiebelt en draait rond.",
    tool: "screwdriver",
    hint: "Een schroef zit los.",
  },
  {
    icon: "🔩",
    title: "Uitstekende bout",
    text: "Er steekt een bout half uit een plaat.",
    tool: "wrench",
    hint: "Moet vast of losgedraaid worden.",
  },
  {
    icon: "🪵",
    title: "Scheve plank",
    text: "Een plank moet op maat worden gezaagd.",
    tool: "saw",
    hint: "Zagen, niet schroeven.",
  },
  {
    icon: "🧷",
    title: "Losse kabel",
    text: "Een kabel hangt los tegen de muur.",
    tool: "tape",
    hint: "Snel vastzetten.",
  },
  {
    icon: "🪟",
    title: "Rammelend raam",
    text: "Het raampje zit met een paar schroeven scheef.",
    tool: "screwdriver",
    hint: "Schroeven vastdraaien.",
  },
  {
    icon: "🔨",
    title: "Losse spijker",
    text: "Een spijker steekt half uit de lat.",
    tool: "hammer",
    hint: "Eerst plat slaan.",
  },
  {
    icon: "🪣",
    title: "Emmergreep kapot",
    text: "Het handvat hangt nog maar aan één kant vast.",
    tool: "pliers",
    hint: "Iets vasthouden en buigen.",
  },
  {
    icon: "🚲",
    title: "Wiel wiebelt",
    text: "Een wielbout moet opnieuw strak.",
    tool: "wrench",
    hint: "Draaien met kracht.",
  },
  {
    icon: "🪚",
    title: "Te lange lat",
    text: "De lat moet korter zodat hij past.",
    tool: "saw",
    hint: "Weghalen wat te veel is.",
  },
  {
    icon: "🪛",
    title: "Schroef in de kast",
    text: "Een schroef wil maar niet dieper gaan.",
    tool: "screwdriver",
    hint: "Nog eens stevig aanzetten.",
  },
  {
    icon: "🩹",
    title: "Scheurtje in snoer",
    text: "Een klein scheurtje moet tijdelijk dicht.",
    tool: "tape",
    hint: "Even afplakken.",
  },
  {
    icon: "🔧",
    title: "Waterkraan lekt",
    text: "Een koppeling staat net niet goed.",
    tool: "wrench",
    hint: "Moer aandraaien.",
  },
];

const TOOL_ORDER = ["hammer", "screwdriver", "wrench", "saw", "pliers", "tape"];

const template = document.createElement("template");
template.innerHTML = /* html */ `
  <style>
    :host {
      display: block;
      width: 100%;
      max-width: 480px;
    }

    .stage {
      background: linear-gradient(180deg, #fff7f0 0%, #f4ece6 55%, #ead9c9 100%);
      border: 2px solid #a85427;
      border-radius: 1rem;
      overflow: hidden;
      user-select: none;
      box-shadow: 0 16px 36px rgba(168, 84, 39, 0.14);
    }

    .workbench {
      position: relative;
      padding: 1rem;
      display: grid;
      gap: 0.9rem;
    }

    .problem {
      background: rgba(255, 255, 255, 0.8);
      border: 1px solid #ead9c9;
      border-radius: 1rem;
      padding: 1rem;
      display: grid;
      gap: 0.7rem;
      text-align: center;
    }

    .icon {
      font-size: 3rem;
      line-height: 1;
    }

    .title {
      font-size: 1.2rem;
      font-weight: 800;
      color: #111827;
    }

    .text {
      color: #4b5563;
      line-height: 1.5;
    }

    .hint {
      min-height: 1.2rem;
      font-size: 0.85rem;
      color: #6b7280;
    }

    .tool-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 0.7rem;
    }

    .tool {
      appearance: none;
      border: 1px solid #ead9c9;
      background: #fff;
      border-radius: 0.9rem;
      padding: 0.8rem 0.7rem;
      font: inherit;
      cursor: pointer;
      transition: transform 0.12s, border-color 0.12s, box-shadow 0.12s, background 0.12s;
      display: flex;
      align-items: center;
      gap: 0.7rem;
      text-align: left;
      min-height: 4rem;
    }

    .tool:hover:not(:disabled) {
      transform: translateY(-2px);
      border-color: #a85427;
      box-shadow: 0 8px 18px rgba(168, 84, 39, 0.12);
    }

    .tool:disabled {
      cursor: not-allowed;
      opacity: 0.72;
    }

    .tool-icon {
      width: 2rem;
      height: 2rem;
      display: grid;
      place-items: center;
      font-size: 1.35rem;
      flex: 0 0 auto;
    }

    .tool-label {
      display: grid;
      gap: 0.08rem;
      min-width: 0;
    }

    .tool-label strong {
      color: #111827;
      font-size: 0.95rem;
    }

    .tool-label span {
      color: #6b7280;
      font-size: 0.78rem;
    }

    .feedback {
      min-height: 1.2rem;
      text-align: center;
      font-weight: 700;
      letter-spacing: 0.01em;
    }

    .feedback.good { color: #166534; }
    .feedback.bad { color: #b91c1c; }

    .flash {
      position: absolute;
      inset: 0;
      pointer-events: none;
      opacity: 0;
      transition: opacity 0.15s;
      background: rgba(168, 84, 39, 0.14);
    }
    .flash.good { background: rgba(22, 101, 52, 0.16); }
    .flash.bad { background: rgba(185, 28, 28, 0.18); }
    .flash.on { opacity: 1; }
  </style>

  <kk-scoreboard score="0" lives="${START_LIVES}" time="${GAME_TIME}"></kk-scoreboard>
  <div class="stage" id="stage">
    <div class="workbench">
      <div class="problem">
        <div class="icon" id="icon">🔧</div>
        <div class="title" id="title">Laden...</div>
        <div class="text" id="text"></div>
        <div class="hint" id="hint"></div>
      </div>

      <div class="tool-grid" id="tools"></div>
      <div class="feedback" id="feedback"></div>
    </div>
    <div class="flash" id="flash"></div>
  </div>
`;

class KkGameRepair extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" }).appendChild(
      template.content.cloneNode(true),
    );
    this.score = 0;
    this.lives = START_LIVES;
    this.timeLeft = GAME_TIME;
    this.running = false;
    this.busy = false;
    this.deck = [];
    this.current = null;
  }

  connectedCallback() {
    this.scoreboard = this.shadowRoot.querySelector("kk-scoreboard");
    this.stage = this.shadowRoot.getElementById("stage");
    this.iconEl = this.shadowRoot.getElementById("icon");
    this.titleEl = this.shadowRoot.getElementById("title");
    this.textEl = this.shadowRoot.getElementById("text");
    this.hintEl = this.shadowRoot.getElementById("hint");
    this.toolsEl = this.shadowRoot.getElementById("tools");
    this.feedbackEl = this.shadowRoot.getElementById("feedback");
    this.flashEl = this.shadowRoot.getElementById("flash");

    this.renderTools();
    this.resetDeck();
    this.nextProblem();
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
  }

  stop() {
    this.running = false;
    clearInterval(this.timer);
    clearTimeout(this.advanceTimer);
  }

  resetDeck() {
    this.deck = [...DEFECTS].sort(() => Math.random() - 0.5);
  }

  nextProblem() {
    if (!this.deck.length) this.resetDeck();
    this.current = this.deck.pop();
    this.iconEl.textContent = this.current.icon;
    this.titleEl.textContent = this.current.title;
    this.textEl.textContent = this.current.text;
    this.hintEl.textContent = this.current.hint;
    this.feedbackEl.textContent = "";
    this.feedbackEl.className = "feedback";
    this.busy = false;
    this.setButtonsDisabled(false);
  }

  renderTools() {
    this.toolsEl.innerHTML = "";
    for (const key of TOOL_ORDER) {
      const tool = TOOLS[key];
      const button = document.createElement("button");
      button.type = "button";
      button.className = "tool";
      button.innerHTML = `
        <span class="tool-icon">${tool.emoji}</span>
        <span class="tool-label">
          <strong>${tool.label}</strong>
          <span>Kies dit gereedschap</span>
        </span>
      `;
      button.addEventListener("click", () => this.choose(key));
      this.toolsEl.appendChild(button);
    }
  }

  setButtonsDisabled(disabled) {
    for (const button of this.toolsEl.querySelectorAll("button")) {
      button.disabled = disabled;
    }
  }

  choose(toolKey) {
    if (this.busy || !this.running || !this.current) return;
    this.busy = true;
    this.setButtonsDisabled(true);

    const correct = toolKey === this.current.tool;
    if (correct) {
      this.score += 1;
      this.scoreboard.setAttribute("score", String(this.score));
      this.feedbackEl.textContent = "Gerepareerd!";
      this.feedbackEl.className = "feedback good";
      this.flash("good");
    } else {
      this.lives -= 1;
      this.scoreboard.setAttribute("lives", String(this.lives));
      this.feedbackEl.textContent = `Fout: ${TOOLS[this.current.tool].label} nodig.`;
      this.feedbackEl.className = "feedback bad";
      this.flash("bad");
      if (this.lives <= 0) {
        this.advanceTimer = setTimeout(() => this.end("crash"), 450);
        return;
      }
    }

    this.advanceTimer = setTimeout(() => {
      this.nextProblem();
    }, 700);
  }

  flash(kind) {
    this.flashEl.className = `flash ${kind} on`;
    setTimeout(() => (this.flashEl.className = "flash"), 180);
  }

  end(reason) {
    if (!this.running) return;
    this.stop();
    const titles = {
      time: "Tijd om!",
      crash: "Nog meer schade!",
    };
    this.dispatchEvent(
      new CustomEvent("game:end", {
        bubbles: true,
        composed: true,
        detail: {
          score: this.score,
          label: `gerepareerd in ${GAME_TIME - this.timeLeft}s`,
          title: titles[reason] || "Klusje geklaard!",
        },
      }),
    );
  }
}

customElements.define("kk-game-repair", KkGameRepair);
