// <kk-scoreboard> — small HUD showing score, lives and time.
const template = document.createElement("template");
template.innerHTML = /* html */ `
  <style>
    :host {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 1rem;
      padding: 0.75rem 1rem;
      background: #fff;
      border: 1px solid #ead9c9;
      border-radius: 0.75rem;
      margin-bottom: 0.75rem;
      font-variant-numeric: tabular-nums;
    }

    .item {
      display: flex;
      flex-direction: column;
      align-items: center;
      min-width: 4.5rem;
    }

    .label {
      font-size: 0.7rem;
      text-transform: uppercase;
      letter-spacing: 0.1em;
      color: #6b7280;
    }

    .value {
      font-size: 1.4rem;
      font-weight: 700;
      color: #a85427;
    }
  </style>

  <div class="item">
    <span class="label">Score</span>
    <span class="value" id="score">0</span>
  </div>
  <div class="item">
    <span class="label">Levens</span>
    <span class="value" id="lives">❤️❤️❤️</span>
  </div>
  <div class="item">
    <span class="label">Tijd</span>
    <span class="value" id="time">30</span>
  </div>
`;

class KkScoreboard extends HTMLElement {
  static get observedAttributes() {
    return ["score", "lives", "time"];
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" }).appendChild(
      template.content.cloneNode(true),
    );
  }

  attributeChangedCallback(name, _old, value) {
    if (!this.shadowRoot) return;
    if (name === "lives") {
      const n = Math.max(0, Number(value) || 0);
      this.shadowRoot.getElementById("lives").textContent =
        "❤️".repeat(n) + "🤍".repeat(Math.max(0, 3 - n));
    } else {
      const el = this.shadowRoot.getElementById(name);
      if (el) el.textContent = value;
    }
  }
}

customElements.define("kk-scoreboard", KkScoreboard);
