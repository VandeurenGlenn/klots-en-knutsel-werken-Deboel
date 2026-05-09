// <kk-home> — game-selector grid.
import { GAMES } from "../games-catalog.js";

const template = document.createElement("template");
template.innerHTML = /* html */ `
  <style>
    :host {
      display: block;
      max-width: 64rem;
      width: 100%;
    }

    .intro {
      text-align: center;
      margin-bottom: 1.75rem;
    }
    .mascot {
      display: flex;
      justify-content: center;
      margin-bottom: 0.5rem;
    }
    .intro h2 {
      font-size: 1.6rem;
      margin-bottom: 0.5rem;
    }
    .intro p {
      color: #4b5563;
      max-width: 36rem;
      margin: 0 auto;
      line-height: 1.55;
    }
    .accent { color: #a85427; }

    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(13rem, 1fr));
      gap: 1rem;
    }

    .card {
      position: relative;
      background: #fff;
      border: 1px solid #ead9c9;
      border-radius: 0.85rem;
      padding: 1.25rem 1rem;
      text-align: left;
      cursor: pointer;
      font: inherit;
      color: inherit;
      transition: transform 0.15s, box-shadow 0.15s, border-color 0.15s;
      display: flex;
      flex-direction: column;
      gap: 0.4rem;
    }

    .card:hover:not([disabled]) {
      transform: translateY(-2px);
      border-color: #a85427;
      box-shadow: 0 8px 24px rgba(168, 84, 39, 0.12);
    }

    .card[disabled] {
      cursor: not-allowed;
      opacity: 0.6;
    }

    .emoji {
      font-size: 2rem;
      line-height: 1;
    }

    .title {
      font-weight: 700;
      font-size: 1.05rem;
      color: #111827;
    }

    .blurb {
      font-size: 0.85rem;
      color: #4b5563;
      line-height: 1.45;
    }

    .badge {
      position: absolute;
      top: 0.5rem;
      right: 0.5rem;
      background: #f3eee9;
      color: #a85427;
      font-size: 0.65rem;
      font-weight: 700;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      padding: 0.2rem 0.5rem;
      border-radius: 1rem;
    }
  </style>

  <div class="intro">
    <div class="mascot"><kk-robby size="180" pose="wave" say="Welkom! Help mij ne keer!"></kk-robby></div>
    <h2>Kies een mini-game met <span class="accent">Robby Deboel</span></h2>
    <p>
      Robby is heel handig, maar ook een tikkeltje onhandig. Help hem in een
      van de mini-games hieronder. Meer games volgen!
    </p>
  </div>

  <div class="grid" id="grid"></div>
`;

class KkHome extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" }).appendChild(
      template.content.cloneNode(true),
    );
  }

  connectedCallback() {
    const grid = this.shadowRoot.getElementById("grid");
    for (const game of GAMES) {
      const card = document.createElement("button");
      card.className = "card";
      card.type = "button";
      const locked = !game.tag;
      if (locked) card.setAttribute("disabled", "");
      card.innerHTML = `
        ${locked ? '<span class="badge">Binnenkort</span>' : ""}
        <span class="emoji">${game.emoji}</span>
        <span class="title">${game.title}</span>
        <span class="blurb">${game.blurb}</span>
      `;
      if (!locked) {
        card.addEventListener("click", () => {
          this.dispatchEvent(
            new CustomEvent("nav:play", {
              detail: game,
              bubbles: true,
              composed: true,
            }),
          );
        });
      }
      grid.appendChild(card);
    }
  }
}

customElements.define("kk-home", KkHome);
