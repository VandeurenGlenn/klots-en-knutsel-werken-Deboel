// <kk-app> — top-level router: 'home' (selector) of 'game' (gekozen mini-game).
import { GAMES } from "../games-catalog.js";

const template = document.createElement("template");
template.innerHTML = /* html */ `
  <style>
    :host {
      display: block;
      min-height: 100vh;
      background: linear-gradient(180deg, #fff 0%, #f4ece6 100%);
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      color: #111827;
    }

    header {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      padding: 1rem 1.5rem;
      border-bottom: 1px solid #ead9c9;
      background: #fff;
      position: sticky;
      top: 0;
      z-index: 5;
    }

    .logo {
      width: 2rem;
      height: 2rem;
      background: #a85427;
      color: #fff;
      border-radius: 0.5rem;
      display: grid;
      place-items: center;
      font-weight: 700;
      font-size: 0.85rem;
    }

    .header-robby {
      width: 36px;
      height: 44px;
      display: inline-flex;
      align-items: flex-end;
    }

    h1 {
      font-size: 1.05rem;
      font-weight: 600;
      flex: 1;
    }

    .back {
      font: inherit;
      cursor: pointer;
      background: transparent;
      border: 1px solid #ead9c9;
      color: #a85427;
      padding: 0.4rem 0.85rem;
      border-radius: 0.5rem;
      font-weight: 500;
      transition: background 0.15s;
    }
    .back:hover { background: #f9efe6; }
    .back[hidden] { display: none; }

    main {
      display: grid;
      place-items: center;
      padding: 2rem 1rem 3rem;
    }

    footer {
      text-align: center;
      padding: 1rem;
      font-size: 0.8rem;
      color: #6b7280;
    }
  </style>

  <header>
    <div class="logo">KK</div>
    <kk-robby class="header-robby" size="40" pose="idle"></kk-robby>
    <h1 id="title">Robby Deboel — Handig maar onhandig!</h1>
    <button class="back" id="back" hidden>← Overzicht</button>
  </header>

  <main id="main"></main>

  <footer>© Klots en Knutsel Werken Deboel</footer>
`;

class KkApp extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" }).appendChild(
      template.content.cloneNode(true),
    );
    this.view = "home";
    this.currentGame = null;
  }

  connectedCallback() {
    this.main = this.shadowRoot.getElementById("main");
    this.titleEl = this.shadowRoot.getElementById("title");
    this.backBtn = this.shadowRoot.getElementById("back");

    this.backBtn.addEventListener("click", () => this.goHome());
    this.addEventListener("nav:play", (e) => this.playGame(e.detail));
    this.addEventListener("nav:home", () => this.goHome());

    this.goHome();
  }

  goHome() {
    this.view = "home";
    this.currentGame = null;
    this.titleEl.textContent = "Robby Deboel — Handig maar onhandig!";
    this.backBtn.hidden = true;
    this.main.innerHTML = "";
    this.main.appendChild(document.createElement("kk-home"));
  }

  playGame(game) {
    if (!game || !game.tag) return;
    this.view = "game";
    this.currentGame = game;
    this.titleEl.textContent = `${game.emoji}  ${game.title}`;
    this.backBtn.hidden = false;
    this.main.innerHTML = "";

    const shell = document.createElement("kk-shell");
    shell.dataset.gameId = game.id;
    shell.dataset.gameTag = game.tag;
    shell.dataset.gameTitle = game.title;
    this.main.appendChild(shell);
  }
}

customElements.define("kk-app", KkApp);
