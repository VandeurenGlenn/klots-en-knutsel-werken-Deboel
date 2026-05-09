// <kk-game-memory> — Klassieke memory met gereedschap-emoji's.
const TOOLS = ["🔨", "🪛", "🔧", "🪚", "🔩", "🪣", "🧰", "🪜"];
const PAIRS = TOOLS.length; // 8 paren = 16 kaarten = 4x4

const template = document.createElement("template");
template.innerHTML = /* html */ `
  <style>
    :host { display: block; width: 480px; max-width: 100%; }

    .hud {
      display: flex;
      justify-content: space-between;
      gap: 1rem;
      padding: 0.75rem 1rem;
      background: #fff;
      border: 1px solid #ead9c9;
      border-radius: 0.75rem;
      margin-bottom: 0.75rem;
      font-variant-numeric: tabular-nums;
    }
    .hud .item { display: flex; flex-direction: column; align-items: center; min-width: 4.5rem; }
    .hud .label { font-size: 0.7rem; text-transform: uppercase; letter-spacing: 0.1em; color: #6b7280; }
    .hud .value { font-size: 1.4rem; font-weight: 700; color: #a85427; }

    .grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 0.5rem;
      background: #fff7f0;
      border: 2px solid #a85427;
      border-radius: 1rem;
      padding: 0.75rem;
    }

    .card {
      aspect-ratio: 1;
      perspective: 600px;
      cursor: pointer;
    }
    .card.matched { cursor: default; }

    .inner {
      position: relative;
      width: 100%;
      height: 100%;
      transform-style: preserve-3d;
      transition: transform 0.4s;
    }
    .card.flipped .inner,
    .card.matched .inner { transform: rotateY(180deg); }

    .face {
      position: absolute;
      inset: 0;
      display: grid;
      place-items: center;
      backface-visibility: hidden;
      border-radius: 0.6rem;
      font-size: 2rem;
      user-select: none;
    }

    .front {
      background: #a85427;
      color: #fff;
      font-weight: 700;
    }

    .back {
      background: #fff;
      border: 2px solid #ead9c9;
      transform: rotateY(180deg);
    }

    .card.matched .back { border-color: #a85427; background: #fdf3ea; }
  </style>

  <div class="hud">
    <div class="item"><span class="label">Pogingen</span><span class="value" id="moves">0</span></div>
    <div class="item"><span class="label">Tijd</span><span class="value" id="time">0</span></div>
    <div class="item"><span class="label">Paren</span><span class="value" id="pairs">0/${PAIRS}</span></div>
  </div>
  <div class="grid" id="grid"></div>
`;

class KkGameMemory extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" }).appendChild(
      template.content.cloneNode(true),
    );
    this.cards = []; // {el, value, matched}
    this.flipped = []; // currently open cards
    this.busy = false;
    this.moves = 0;
    this.matched = 0;
    this.time = 0;
    this.running = false;
  }

  connectedCallback() {
    this.movesEl = this.shadowRoot.getElementById("moves");
    this.timeEl = this.shadowRoot.getElementById("time");
    this.pairsEl = this.shadowRoot.getElementById("pairs");
    const grid = this.shadowRoot.getElementById("grid");

    const deck = [...TOOLS, ...TOOLS]
      .map((v) => ({ v, r: Math.random() }))
      .sort((a, b) => a.r - b.r)
      .map((x) => x.v);

    for (const value of deck) {
      const card = document.createElement("div");
      card.className = "card";
      card.innerHTML = `
        <div class="inner">
          <div class="face front">?</div>
          <div class="face back">${value}</div>
        </div>
      `;
      const obj = { el: card, value, matched: false };
      card.addEventListener("click", () => this.flip(obj));
      grid.appendChild(card);
      this.cards.push(obj);
    }

    this.running = true;
    this.timer = setInterval(() => {
      this.time += 1;
      this.timeEl.textContent = String(this.time);
    }, 1000);
  }

  disconnectedCallback() {
    this.running = false;
    clearInterval(this.timer);
  }

  flip(card) {
    if (this.busy || card.matched) return;
    if (this.flipped.includes(card)) return;
    card.el.classList.add("flipped");
    this.flipped.push(card);
    if (this.flipped.length < 2) return;

    this.moves += 1;
    this.movesEl.textContent = String(this.moves);

    const [a, b] = this.flipped;
    if (a.value === b.value) {
      a.matched = b.matched = true;
      a.el.classList.add("matched");
      b.el.classList.add("matched");
      this.flipped = [];
      this.matched += 1;
      this.pairsEl.textContent = `${this.matched}/${PAIRS}`;
      if (this.matched === PAIRS) this.win();
    } else {
      this.busy = true;
      setTimeout(() => {
        a.el.classList.remove("flipped");
        b.el.classList.remove("flipped");
        this.flipped = [];
        this.busy = false;
      }, 700);
    }
  }

  win() {
    if (!this.running) return;
    this.running = false;
    clearInterval(this.timer);
    // Score: lager = beter. Toon pogingen.
    this.dispatchEvent(
      new CustomEvent("game:end", {
        bubbles: true,
        composed: true,
        detail: {
          score: this.moves,
          label: `pogingen in ${this.time}s`,
          title: "Alle paren gevonden!",
        },
      }),
    );
  }
}

customElements.define("kk-game-memory", KkGameMemory);
