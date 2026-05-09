// <kk-robby> — Robby Deboel als South Park-mascotte.
// Foto-hoofd (transparante PNG) op een klein, mollig cartoon-lijfje met spaghetti-armpjes.
//
// Attributen:
//   size  — hoogte in pixels (default 96)
//   pose  — "idle" | "walk" | "wave" | "panic" | "think" | "cheer" (default "idle")
//   flip  — aanwezig = naar links gericht
//   say   — tekst die in een tekstballon verschijnt
//   shout — aanwezig = ballon is groter / vetter (Robby roept)
//
// Methode:
//   robby.say("Oei!", 1500)  → tekstballon met auto-verdwijnen na X ms
//   robby.blurt()            → random klus-quip

const HEAD_SRC = "assets/robby.png";

const QUIPS = [
  "Oei!",
  "Wablief?",
  "'t Is hier ne klos!",
  "Awel merci…",
  "Pas op m'n duim!",
  "Verdorie zeg!",
  "Komt goed!",
  "Eufkes vasthouden…",
  "Een hamer? Welke hamer?",
  "Da's straf hé!",
  "Ola!",
  "Tsjonge tsjonge…",
];

const template = document.createElement("template");
template.innerHTML = /* html */ `
  <style>
    :host {
      display: inline-block;
      position: relative;
      width: var(--kk-robby-w, 78px);
      height: var(--kk-robby-h, 120px);
      pointer-events: none;
      will-change: transform;
      font-family: inherit;
    }

    .figure {
      position: absolute;
      inset: 0;
      transform-origin: 50% 95%;
    }

    :host([flip]) .figure { transform: scaleX(-1); }

    /* HEAD container — South Park: hoofd is enorm t.o.v. lijfje */
    .head {
      position: absolute;
      left: 50%;
      top: 0;
      width: 100%;
      height: 85%; /* groter hoofd */
      transform: translateX(-50%);
      z-index: 2;
      animation: bob 1.8s ease-in-out infinite;
      transform-origin: 50% 100%;
      filter: drop-shadow(0 4px 3px rgba(0, 0, 0, 0.35));
    }
    /* Twee helften van dezelfde foto — bovenste helft = kop die kantelt bij praten,
       onderste helft = kin/nek die vast blijft zitten op het lijfje */
    .head .half {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: contain;
      object-position: 50% 100%;
    }
    .head .upper {
      /* volledig hoofd tonen, schouders niet */
      clip-path: inset(0 0 30% 0);
      transform-origin: 50% 100%;
      transition: transform 0.05s linear;
    }
    .head .lower {
      /* kin en klein stukje nek zichtbaar, trui blijft weg */
      clip-path: inset(75% 0 0 0);
    }
    /* Kop-kantel wanneer Robby praat (bovenste deel beweegt, onderkant blijft vast) */
    :host([say]) .head .upper,
    :host(.talking) .head .upper {
      animation: headtalk 0.18s ease-in-out infinite alternate;
    }
    :host([shout]) .head .upper {
      animation: headtalk 0.12s ease-in-out infinite alternate;
    }
    @keyframes headtalk {
      from { transform: translateY(0) scaleY(1); }
      to   { transform: translateY(-6%) scaleY(1.04); }
    }

    /* BODY */
    .body {
      position: absolute;
      left: 50%;
      bottom: 0;
      width: 100%;
      height: 58%;
      transform: translateX(-50%);
      z-index: 1;
      overflow: visible;
    }

    @keyframes bob {
      0%, 100% { transform: translateX(-50%) translateY(0) rotate(-1.5deg); }
      50%      { transform: translateX(-50%) translateY(-3px) rotate(1.5deg); }
    }

    :host([pose="walk"]) .figure { animation: walk 0.5s ease-in-out infinite; }
    @keyframes walk {
      0%, 100% { transform: rotate(-3deg) translateY(0); }
      25%      { transform: rotate(0deg)  translateY(-2px); }
      50%      { transform: rotate(3deg)  translateY(0); }
      75%      { transform: rotate(0deg)  translateY(-2px); }
    }
    :host([pose="walk"]) .leg-l { animation: legL 0.5s ease-in-out infinite; transform-origin: 38px 55px; }
    :host([pose="walk"]) .leg-r { animation: legR 0.5s ease-in-out infinite; transform-origin: 62px 55px; }
    @keyframes legL { 0%,100% { transform: rotate(15deg);} 50% { transform: rotate(-15deg);} }
    @keyframes legR { 0%,100% { transform: rotate(-15deg);} 50% { transform: rotate(15deg);} }

    :host([pose="wave"]) .arm-r { animation: wave 0.7s ease-in-out infinite; transform-origin: 78px 14px; }
    @keyframes wave {
      0%, 100% { transform: rotate(-20deg); }
      50%      { transform: rotate(-110deg); }
    }

    :host([pose="panic"]) .figure { animation: panic 0.13s linear infinite; }
    @keyframes panic {
      0%   { transform: translate(-1px, 0) rotate(-2deg); }
      25%  { transform: translate(2px, -1px) rotate(2deg); }
      50%  { transform: translate(-2px, 1px) rotate(-1deg); }
      75%  { transform: translate(1px, -1px) rotate(2deg); }
      100% { transform: translate(-1px, 0) rotate(-2deg); }
    }
    :host([pose="panic"]) .arm-l { transform: rotate(-130deg); transform-origin: 22px 14px; }
    :host([pose="panic"]) .arm-r { transform: rotate(130deg);  transform-origin: 78px 14px; }

    :host([pose="think"]) .figure { animation: think 3s ease-in-out infinite; }
    @keyframes think {
      0%,100% { transform: rotate(-1deg); }
      50%     { transform: rotate(1deg); }
    }

    :host([pose="cheer"]) .figure { animation: cheer 0.6s ease-in-out infinite; }
    @keyframes cheer {
      0%,100% { transform: translateY(0); }
      50%     { transform: translateY(-8%); }
    }
    :host([pose="cheer"]) .arm-l { transform: rotate(-150deg); transform-origin: 22px 14px; }
    :host([pose="cheer"]) .arm-r { transform: rotate(150deg);  transform-origin: 78px 14px; }

    /* SPEECH BUBBLE */
    .bubble {
      position: absolute;
      left: 50%;
      bottom: calc(100% - 12%);
      transform: translateX(-50%) scale(0);
      transform-origin: 50% 110%;
      background: #fff;
      color: #1a1a1a;
      border: 2px solid #111;
      border-radius: 0.9rem;
      padding: 0.35rem 0.6rem;
      font-size: clamp(0.7rem, calc(var(--kk-robby-h, 120px) * 0.13), 1rem);
      font-weight: 700;
      line-height: 1.1;
      white-space: nowrap;
      max-width: 14rem;
      box-shadow: 0 3px 0 #111;
      pointer-events: none;
      opacity: 0;
      transition: transform 0.2s cubic-bezier(.2,1.6,.4,1), opacity 0.15s;
      z-index: 5;
    }
    .bubble::after {
      content: "";
      position: absolute;
      left: 50%;
      bottom: -10px;
      transform: translateX(-50%);
      width: 0; height: 0;
      border: 8px solid transparent;
      border-top-color: #111;
    }
    .bubble::before {
      content: "";
      position: absolute;
      left: 50%;
      bottom: -6px;
      transform: translateX(-50%);
      width: 0; height: 0;
      border: 6px solid transparent;
      border-top-color: #fff;
      z-index: 1;
    }
    :host([say]) .bubble,
    .bubble.show {
      transform: translateX(-50%) scale(1);
      opacity: 1;
    }
    :host([shout]) .bubble {
      background: #fff3a8;
      color: #2a1a00;
      font-weight: 900;
      text-transform: uppercase;
      font-size: clamp(0.8rem, calc(var(--kk-robby-h, 120px) * 0.16), 1.3rem);
      animation: shout 0.18s ease-in-out infinite alternate;
    }
    @keyframes shout {
      from { transform: translateX(-50%) scale(1) rotate(-2deg); }
      to   { transform: translateX(-50%) scale(1.05) rotate(2deg); }
    }
  </style>

  <div class="figure">
    <div class="bubble" id="bubble"></div>
    <div class="head">
      <img class="half upper" alt="" aria-hidden="true" src="${HEAD_SRC}" />
      <img class="half lower" alt="Robby Deboel" src="${HEAD_SRC}" />
    </div>

     <svg class="body" viewBox="0 0 100 60" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMax meet">
      <!-- Romp: slank silhouet, lichte taille, hoger getekend voor betere overlap -->
      <path d="M40 10
           C 40 4, 45 0, 50 0
           C 55 0, 60 4, 60 10
           L 60 44
           C 60 52, 55 56, 50 56
           C 45 56, 40 52, 40 44 Z"
        fill="#3b6db8" stroke="#111" stroke-width="2.5" stroke-linejoin="round"/>

      <!-- Wit T-shirt onder de kraag (lager, sluit aan tegen de nek) -->
      <path d="M38 6
           C 38 2, 44 -2, 50 -2
           C 56 -2, 62 2, 62 6
           L 62 14
           L 38 14 Z"
        fill="#fff" stroke="#111" stroke-width="2" stroke-linejoin="round"/>

      <!-- Bandjes overall -->
      <path d="M36 10 L40 -4" stroke="#3b6db8" stroke-width="3.5" fill="none" stroke-linecap="round"/>
      <path d="M64 10 L60 -4" stroke="#3b6db8" stroke-width="3.5" fill="none" stroke-linecap="round"/>
      <circle cx="38" cy="12" r="2" fill="#f0c419" stroke="#111" stroke-width="0.7"/>
      <circle cx="62" cy="12" r="2" fill="#f0c419" stroke="#111" stroke-width="0.7"/>

      <!-- Steekzak met potlood -->
      <rect x="42" y="26" width="16" height="14" rx="1" fill="none" stroke="#111" stroke-width="1.4"/>
      <rect x="50" y="22" width="2" height="10" fill="#f0c419" stroke="#111" stroke-width="0.8"/>

      <!-- Linker arm — slank -->
      <g class="arm-l">
        <path d="M22 14 C 14 22, 10 32, 14 40" stroke="#3b6db8" stroke-width="5" fill="none" stroke-linecap="round"/>
        <circle cx="14" cy="40" r="3.5" fill="#fde0c8" stroke="#111" stroke-width="1.3"/>
      </g>

      <!-- Rechter arm — slank -->
      <g class="arm-r">
        <path d="M78 14 C 86 22, 90 32, 86 40" stroke="#3b6db8" stroke-width="5" fill="none" stroke-linecap="round"/>
        <circle cx="86" cy="40" r="3.5" fill="#fde0c8" stroke="#111" stroke-width="1.3"/>
      </g>

      <!-- Stokbenen -->
      <g class="leg-l">
        <rect x="34" y="55" width="8" height="5" fill="#1f3a64" stroke="#111" stroke-width="2"/>
      </g>
      <g class="leg-r">
        <rect x="58" y="55" width="8" height="5" fill="#1f3a64" stroke="#111" stroke-width="2"/>
      </g>
    </svg>
  </div>
`;

class KkRobby extends HTMLElement {
  static get observedAttributes() {
    return ["size", "say"];
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" }).appendChild(
      template.content.cloneNode(true),
    );
    this._bubbleTimer = null;
  }

  connectedCallback() {
    this.bubbleEl = this.shadowRoot.getElementById("bubble");
    this.applySize();
    this.applySay();
  }

  attributeChangedCallback(name) {
    if (!this.isConnected) return;
    if (name === "size") this.applySize();
    if (name === "say") this.applySay();
  }

  applySize() {
    const size = Number(this.getAttribute("size")) || 96;
    this.style.setProperty("--kk-robby-h", `${size}px`);
    this.style.setProperty("--kk-robby-w", `${Math.round(size * 0.55)}px`);
  }

  applySay() {
    const text = this.getAttribute("say");
    if (text != null && this.bubbleEl) {
      this.bubbleEl.textContent = text;
    }
  }

  /** Toon een tijdelijke tekstballon. ms=0 → blijft staan tot clearSay(). */
  say(text, ms = 1800) {
    if (!this.bubbleEl) return;
    clearTimeout(this._bubbleTimer);
    this.bubbleEl.textContent = text;
    this.bubbleEl.classList.add("show");
    this.classList.add("talking");
    if (ms > 0) {
      this._bubbleTimer = setTimeout(() => this.clearSay(), ms);
    }
  }

  /** Roep iets random uit Robby's catalogus van klusspreuken. */
  blurt(ms = 1500) {
    this.say(QUIPS[Math.floor(Math.random() * QUIPS.length)], ms);
  }

  clearSay() {
    if (!this.bubbleEl) return;
    this.bubbleEl.classList.remove("show");
    this.classList.remove("talking");
    this.removeAttribute("say");
  }
}

customElements.define("kk-robby", KkRobby);
