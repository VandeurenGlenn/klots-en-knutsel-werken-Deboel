// <kk-shell> — wrapper around a game element. Toont game-over overlay bij 'game:end'.
const template = document.createElement("template");
template.innerHTML = /* html */ `
  <style>
    :host {
      display: block;
      position: relative;
      width: 100%;
      max-width: 480px;
    }

    .overlay {
      position: absolute;
      inset: 0;
      display: none;
      place-items: center;
      background: rgba(255, 247, 240, 0.92);
      backdrop-filter: blur(4px);
      border-radius: 1rem;
      z-index: 10;
      padding: 1rem;
    }
    .overlay[open] { display: grid; }

    .panel {
      background: #fff;
      border: 1px solid #ead9c9;
      border-radius: 1rem;
      padding: 2rem;
      text-align: center;
      box-shadow: 0 10px 30px rgba(168, 84, 39, 0.15);
      max-width: 22rem;
    }

    .panel h3 {
      font-size: 1.4rem;
      margin-bottom: 0.5rem;
    }

    .panel .score {
      font-size: 2.5rem;
      font-weight: 700;
      color: #a85427;
      margin: 0.75rem 0 0.25rem;
    }
    .panel .label {
      font-size: 0.75rem;
      color: #6b7280;
      text-transform: uppercase;
      letter-spacing: 0.1em;
      margin-bottom: 1.25rem;
    }

    .actions {
      display: flex;
      gap: 0.5rem;
      justify-content: center;
      flex-wrap: wrap;
    }

    button {
      font: inherit;
      cursor: pointer;
      border-radius: 0.55rem;
      padding: 0.65rem 1.15rem;
      font-weight: 600;
      border: none;
      transition: background 0.15s, transform 0.15s;
    }
    button:active { transform: scale(0.97); }

    .primary { background: #a85427; color: #fff; }
    .primary:hover { background: #8b4620; }

    .secondary {
      background: transparent;
      color: #a85427;
      border: 1px solid #a85427;
    }
    .secondary:hover { background: #f9efe6; }
  </style>

  <!-- geen zwevende mascotte meer, Robby zit nu in de Ford zelf -->
  <div id="slot"></div>
  <div class="overlay" id="overlay">
    <div class="panel">
      <h3 id="ovTitle">Klaar!</h3>
      <div class="score" id="ovScore">0</div>
      <div class="label" id="ovLabel">score</div>
      <div class="actions">
        <button class="primary" id="again">Opnieuw</button>
        <button class="secondary" id="home">← Overzicht</button>
      </div>
    </div>
  </div>
`;

class KkShell extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" }).appendChild(
      template.content.cloneNode(true),
    );
  }

  connectedCallback() {
    this.slotEl = this.shadowRoot.getElementById("slot");
    this.overlay = this.shadowRoot.getElementById("overlay");
    this.ovScore = this.shadowRoot.getElementById("ovScore");
    this.ovLabel = this.shadowRoot.getElementById("ovLabel");
    this.ovTitle = this.shadowRoot.getElementById("ovTitle");

    this.shadowRoot
      .getElementById("again")
      .addEventListener("click", () => this.mountGame());
    this.shadowRoot.getElementById("home").addEventListener("click", () => {
      this.dispatchEvent(
        new CustomEvent("nav:home", { bubbles: true, composed: true }),
      );
    });

    this.addEventListener("game:end", (e) => this.showOverlay(e.detail || {}));
    this.mountGame();
  }

  mountGame() {
    this.overlay.removeAttribute("open");
    this.slotEl.innerHTML = "";
    const tag = this.dataset.gameTag;
    if (!tag) return;
    // Geef de game toegang tot de Robby-mascotte
    const game = document.createElement(tag);
    game.robby = this.shadowRoot.getElementById("gameRobby");
    this.slotEl.appendChild(game);
  }

  showOverlay(detail) {
    const { score, label = "score", title } = detail;
    this.ovTitle.textContent = title ?? "Klusje geklaard!";
    this.ovLabel.textContent = label;
    this.ovScore.textContent = score == null ? "—" : String(score);
    this.overlay.setAttribute("open", "");
  }
}

customElements.define("kk-shell", KkShell);
