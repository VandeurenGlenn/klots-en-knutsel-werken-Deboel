// <kk-game-trailer> — Hapert Hysterie!
// Robby rijdt met de Ford Trail Edition en een slingerende Hapert-aanhanger.
// Ontwijk kegels & putten, houd je lading binnenboord.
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
      background: #5a8a3a; /* gras */
      border: 2px solid #a85427;
      border-radius: 1rem;
      overflow: hidden;
      touch-action: none;
      user-select: none;
      cursor: none;
    }

    .road {
      position: absolute;
      top: 0; bottom: 0;
      left: 12%; right: 12%;
      background: #2a2a2a;
      box-shadow:
        inset 6px 0 0 #c9c1ad,
        inset -6px 0 0 #c9c1ad;
    }

    /* Witte stippellijn in het midden, beweegt met de "snelheid" */
    .lanes {
      position: absolute;
      top: 0; bottom: 0;
      left: 50%;
      width: 6px;
      transform: translateX(-50%);
      background: repeating-linear-gradient(
        180deg,
        #fff 0 28px,
        transparent 28px 64px
      );
      will-change: background-position;
    }

    .obstacle {
      position: absolute;
      font-size: 30px;
      transform: translate(-50%, -50%);
      will-change: top, left;
      pointer-events: none;
      filter: drop-shadow(0 1px 1px rgba(0, 0, 0, 0.4));
    }

    .truck, .trailer, .crafter {
      position: absolute;
      transform-origin: 50% 50%;
      pointer-events: none;
      will-change: transform, left, top;
      filter: drop-shadow(0 3px 3px rgba(0, 0, 0, 0.4));
      z-index: 2;
    }

    .truck { width: 70px; height: 110px; z-index: 3; }
    .trailer { width: 70px; height: 90px; z-index: 2; }
    .crafter { width: 88px; height: 126px; z-index: 0; }

    .truck svg, .trailer svg { width: 100%; height: 100%; display: block; overflow: visible; }
    .crafter svg { width: 100%; height: 100%; display: block; overflow: visible; }

    /* Robby's hoofd in de cabine */
    .driver {
      position: absolute;
      left: 50%;
      top: 18%;
      width: 38%;
      aspect-ratio: 1;
      transform: translateX(-50%);
      object-fit: contain;
      z-index: 2;
      pointer-events: none;
    }

    .cargo-flying {
      position: absolute;
      font-size: 26px;
      transform: translate(-50%, -50%);
      pointer-events: none;
      will-change: top, left, transform;
    }

    .floating {
      position: absolute;
      transform: translate(-50%, -50%);
      font-weight: 700;
      pointer-events: none;
      animation: rise 0.7s ease-out forwards;
      font-size: 0.95rem;
    }
    .floating.minus { color: #fecaca; }
    .floating.plus { color: #fef3c7; }
    @keyframes rise {
      to { transform: translate(-50%, -180%); opacity: 0; }
    }

    .flash {
      position: absolute;
      inset: 0;
      background: rgba(185, 28, 28, 0.3);
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.15s;
    }
    .flash.on { opacity: 1; }

    .hud-extra {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 1rem;
      padding: 0.5rem 0.85rem;
      background: #fff;
      border: 1px solid #ead9c9;
      border-radius: 0.6rem;
      margin-top: 0.5rem;
      font-size: 0.8rem;
      color: #4b5563;
    }
    .hud-extra strong { color: #a85427; font-variant-numeric: tabular-nums; }

    .drive-controls {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 0.5rem;
      margin-top: 0.5rem;
    }
    .drive-controls button {
      font: inherit;
      cursor: pointer;
      border-radius: 0.65rem;
      padding: 0.55rem 0.75rem;
      font-weight: 800;
      border: 1px solid #ead9c9;
      background: #fff;
      color: #a85427;
    }
    .drive-controls button:active,
    .drive-controls button.active {
      background: #f9efe6;
      border-color: #a85427;
    }

    .sway-bar {
      position: relative;
      flex: 1;
      height: 8px;
      background: #f3eee9;
      border-radius: 4px;
      overflow: hidden;
      max-width: 12rem;
    }
    .sway-fill {
      position: absolute;
      left: 50%;
      top: 0; bottom: 0;
      width: 0;
      transform: translateX(-50%);
      background: linear-gradient(90deg, #fbbf24, #ef4444);
      border-radius: 4px;
      transition: width 0.05s linear;
    }
  </style>

  <kk-scoreboard score="0" lives="3" time="0"></kk-scoreboard>
  <div class="stage" id="stage" tabindex="0" aria-label="Speelveld">

    <div class="road"></div>
    <div class="lanes" id="lanes"></div>
    <div class="trailer" id="trailer">
      <svg viewBox="0 0 70 90" xmlns="http://www.w3.org/2000/svg">
        <!-- Dissel naar voor -->
        <rect x="33" y="-2" width="4" height="14" fill="#1a1a1a"/>
        <circle cx="35" cy="0" r="3" fill="#444" stroke="#111" stroke-width="1"/>
        <!-- Wielen -->
        <rect x="-2" y="38" width="10" height="22" rx="2" fill="#1a1a1a"/>
        <rect x="62" y="38" width="10" height="22" rx="2" fill="#1a1a1a"/>
        <!-- Bak (Hapert: blauw met gele rand) -->
        <rect x="4" y="12" width="62" height="76" rx="3" fill="#1d4a8a" stroke="#111" stroke-width="2"/>
        <rect x="4" y="12" width="62" height="76" rx="3" fill="none" stroke="#f0c419" stroke-width="2" stroke-dasharray="0"/>
        <!-- Houten vloer / lading visueel -->
        <rect x="8" y="16" width="54" height="68" rx="1" fill="#a8743a"/>
        <line x1="8"  y1="30" x2="62" y2="30" stroke="#7a522a" stroke-width="1"/>
        <line x1="8"  y1="50" x2="62" y2="50" stroke="#7a522a" stroke-width="1"/>
        <line x1="8"  y1="70" x2="62" y2="70" stroke="#7a522a" stroke-width="1"/>
        <!-- Gereedschap dat uit de bak steekt -->
        <text x="18" y="36" font-size="14">🔨</text>
        <text x="38" y="42" font-size="14">🪚</text>
        <text x="22" y="62" font-size="14">🔩</text>
        <text x="40" y="72" font-size="14">🪣</text>
        <!-- HAPERT label -->
        <text x="35" y="86" font-size="6" font-weight="700" text-anchor="middle" fill="#f0c419" font-family="system-ui, sans-serif">HAPERT</text>
      </svg>
    </div>
    <div class="crafter" id="crafter">
      <svg viewBox="0 0 86 126" xmlns="http://www.w3.org/2000/svg">
        <rect x="7" y="10" width="72" height="106" rx="8" fill="#0f1114" stroke="#111" stroke-width="2"/>
        <rect x="12" y="16" width="62" height="18" rx="4" fill="#1b1f24"/>
        <rect x="15" y="18" width="10" height="5" rx="1.5" fill="#b9c5d6"/>
        <rect x="61" y="18" width="10" height="5" rx="1.5" fill="#b9c5d6"/>
        <rect x="15" y="40" width="56" height="38" rx="4" fill="#0b0d10" stroke="#2a2f36" stroke-width="1.2"/>
        <rect x="19" y="45" width="48" height="20" rx="3" fill="#11161b"/>
        <rect x="19" y="69" width="48" height="5" rx="2.5" fill="#20252b"/>
        <rect x="14" y="80" width="58" height="24" rx="3" fill="#15181d" stroke="#2a2f36" stroke-width="1"/>
        <rect x="12" y="86" width="12" height="20" rx="2" fill="#090b0d"/>
        <rect x="62" y="86" width="12" height="20" rx="2" fill="#090b0d"/>
        <circle cx="26" cy="112" r="7" fill="#1b1b1b" stroke="#000" stroke-width="1.2"/>
        <circle cx="60" cy="112" r="7" fill="#1b1b1b" stroke="#000" stroke-width="1.2"/>
        <circle cx="26" cy="112" r="2.8" fill="#777"/>
        <circle cx="60" cy="112" r="2.8" fill="#777"/>
        <text x="43" y="60" font-size="10" font-weight="900" text-anchor="middle" fill="#e5e7eb" font-family="system-ui, sans-serif">VW</text>
        <text x="43" y="96" font-size="8" font-weight="900" text-anchor="middle" fill="#aeb7c2" font-family="system-ui, sans-serif">Crafter L5</text>
      </svg>
    </div>
    <div class="truck" id="truck">
      <svg viewBox="0 0 70 110" xmlns="http://www.w3.org/2000/svg">
        <!-- Wielen -->
        <rect x="-2"  y="22" width="10" height="20" rx="2" fill="#1a1a1a"/>
        <rect x="62" y="22" width="10" height="20" rx="2" fill="#1a1a1a"/>
        <rect x="-2"  y="68" width="10" height="20" rx="2" fill="#1a1a1a"/>
        <rect x="62" y="68" width="10" height="20" rx="2" fill="#1a1a1a"/>
        <!-- Carrosserie (Ford Oxford White) -->
        <rect x="4" y="4" width="62" height="104" rx="6" fill="#f4f4f0" stroke="#111" stroke-width="2"/>
        <!-- Motorkap -->
        <rect x="6" y="6" width="58" height="22" rx="4" fill="#e8e6df"/>
        <!-- Koplampen -->
        <rect x="8"  y="6" width="10" height="5" rx="1.5" fill="#fff7c2" stroke="#111" stroke-width="0.6"/>
        <rect x="52" y="6" width="10" height="5" rx="1.5" fill="#fff7c2" stroke="#111" stroke-width="0.6"/>
        <!-- Grille met FORD letters -->
        <rect x="18" y="6" width="34" height="6" rx="1" fill="#1a1a1a" stroke="#111" stroke-width="0.6"/>
        <text x="35" y="11" font-size="5" font-weight="800" text-anchor="middle" fill="#dfe7f2" font-family="system-ui, sans-serif">FORD</text>
        <!-- Cabine met voorruit -->
        <rect x="8" y="30" width="54" height="34" rx="4" fill="#cfcdc6" stroke="#111" stroke-width="1.5"/>
        <path d="M10 32 L60 32 L56 44 L14 44 Z" fill="#7ec0ee" opacity="0.85"/>
        <!-- Laadbak -->
        <rect x="8" y="66" width="54" height="40" rx="3" fill="#e8e6df" stroke="#111" stroke-width="1.2"/>
        <rect x="12" y="70" width="46" height="32" rx="2" fill="#bdbbb4"/>
        <!-- Trekhaak -->
        <rect x="33" y="106" width="4" height="6" fill="#1a1a1a"/>
        <circle cx="35" cy="112" r="3" fill="#444" stroke="#111" stroke-width="1"/>
        <!-- Trail Edition badge -->
        <rect x="22" y="96" width="26" height="6" rx="1" fill="#a85427"/>
        <text x="35" y="100.5" font-size="4.5" font-weight="800" text-anchor="middle" fill="#fff" font-family="system-ui, sans-serif">TRAIL EDITION</text>
      </svg>
      <!-- Robby aan het stuur, gewoon als afbeelding -->
      <img class="driver" alt="Robby aan het stuur" src="assets/robby.png" />
    </div>
    <div class="flash" id="flash"></div>
  </div>
  <div class="hud-extra">
    <span>Lading: <strong id="cargo">5</strong>/5</span>
    <span>Slinger</span>
    <div class="sway-bar"><div class="sway-fill" id="swayFill"></div></div>
    <span>Snelheid: <strong id="speed">0</strong> km/u</span>
  </div>
  <div class="drive-controls">
    <button id="gasBtn" type="button">Gas</button>
    <button id="brakeBtn" type="button">Rem</button>
  </div>
`;

const ROBBY_HIT_QUOTES = [
  "Amai diene hadk ni gezien",
  "doeme, wa was da",
  "Amai, ne camion",
  "Ja lap weer een deuk",
];

const ROBBY_CARGO_QUOTES = [
  "Die zien we niet meer terug",
  "Da's weg",
  "Dju menne radio",
  "Is die remorque nu leeg of halunicineer ik",
];

class KkGameTrailer extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" }).appendChild(
      template.content.cloneNode(true),
    );

    this.score = 0; // afgelegde meters
    this.lives = 3; // botsingen die je overleeft
    this.time = 0;
    this.cargo = 5; // gereedschap in de bak
    this.speedKmh = 60;

    // Truck-positie (logische px)
    this.truckX = W / 2;
    this.targetX = W / 2;
    this.truckY = H - 90;
    this.crafterX = W / 2;
    this.crafterPathT = 0;

    // Trailer hangt met scharnier achter de truck. We modelleren als
    // een staaf met lengte L; de trailer-achterkant 'slingert' door snelheid
    // en stuuracties. We bewaren een offset-X (zijwaartse verplaatsing) en
    // velocity vx (in dezelfde "logische px / s").
    this.trailerOffset = 0;
    this.trailerVel = 0;
    this.lastTruckX = W / 2;

    this.obstacles = []; // {el, x, y, type}
    this.flyingCargo = []; // {el, x, y, vx, vy, rot, vrot, emoji}

    this.spawnAccum = 0;
    this.spawnEvery = 1.1;
    this.lastFrame = 0;
    this.running = false;
    this.keys = { left: false, right: false };
    this.drive = { accel: false, brake: false };
    this.crafterGap = 118;
    this.deviationTimer = 0;
    this.crafterSlow = 0;

    this.flashUntil = 0;
    this._lastRenderAt = 0;
    this._frameInterval = 1000 / 60;
    this._ratio = 1;

    this.audioCtx = null;
    this.audioUnlocked = false;
    this.engineOsc = null;
    this.engineGain = null;
    this.engineLfo = null;
    this.engineLfoGain = null;
  }

  connectedCallback() {
    this.scoreboard = this.shadowRoot.querySelector("kk-scoreboard");
    this.stage = this.shadowRoot.getElementById("stage");
    this.truck = this.shadowRoot.getElementById("truck");
    this.trailer = this.shadowRoot.getElementById("trailer");
    this.crafter = this.shadowRoot.getElementById("crafter");
    this.lanes = this.shadowRoot.getElementById("lanes");
    this.flash = this.shadowRoot.getElementById("flash");
    this.cargoEl = this.shadowRoot.getElementById("cargo");
    this.speedEl = this.shadowRoot.getElementById("speed");
    this.swayFill = this.shadowRoot.getElementById("swayFill");
    this.gasBtn = this.shadowRoot.getElementById("gasBtn");
    this.brakeBtn = this.shadowRoot.getElementById("brakeBtn");

    // Mascotte naast de Ford voor tekstballonnen en animatie
    // Geen extra mascotte, alleen tekstballon en geluid
    this.robby = null;
    // Maak een tekstballon naast de truck
    this.speechBubble = document.createElement("div");
    this.speechBubble.style.position = "absolute";
    this.speechBubble.style.left = "calc(50% - 90px)";
    this.speechBubble.style.top = "120px";
    this.speechBubble.style.zIndex = "20";
    this.speechBubble.style.background = "#fff";
    this.speechBubble.style.border = "2px solid #111";
    this.speechBubble.style.borderRadius = "0.9rem";
    this.speechBubble.style.padding = "0.35rem 0.6rem";
    this.speechBubble.style.fontWeight = "700";
    this.speechBubble.style.fontSize = "1rem";
    this.speechBubble.style.boxShadow = "0 3px 0 #111";
    this.speechBubble.style.opacity = "0";
    this.speechBubble.style.transition = "opacity 0.2s";
    this.shadowRoot.appendChild(this.speechBubble);

    this.scoreboard.setAttribute("lives", String(this.lives));
    this.cargoEl.textContent = String(this.cargo);
    this._ratio = this.ratio();

    this.onKeyDown = (e) => this.handleKey(e, true);
    this.onKeyUp = (e) => this.handleKey(e, false);
    this.onPointer = (e) => this.handlePointer(e);
    this.onAudioUnlock = () => this.unlockAudio();
    this.onGasDown = () => {
      this.drive.accel = true;
      this.updateDriveButtons();
    };
    this.onGasUp = () => {
      this.drive.accel = false;
      this.updateDriveButtons();
    };
    this.onBrakeDown = () => {
      this.drive.brake = true;
      this.updateDriveButtons();
    };
    this.onBrakeUp = () => {
      this.drive.brake = false;
      this.updateDriveButtons();
    };

    this.stage.addEventListener("pointermove", this.onPointer);
    this.stage.addEventListener("pointerdown", this.onPointer);
    this.stage.addEventListener("pointerdown", this.onAudioUnlock);
    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("keydown", this.onAudioUnlock);
    window.addEventListener("keyup", this.onKeyUp);
    this.onResize = () => {
      this._ratio = this.ratio();
    };
    window.addEventListener("resize", this.onResize);
    this.gasBtn.addEventListener("pointerdown", this.onGasDown);
    this.gasBtn.addEventListener("pointerup", this.onGasUp);
    this.gasBtn.addEventListener("pointerleave", this.onGasUp);
    this.brakeBtn.addEventListener("pointerdown", this.onBrakeDown);
    this.brakeBtn.addEventListener("pointerup", this.onBrakeUp);
    this.brakeBtn.addEventListener("pointerleave", this.onBrakeUp);

    this.stage.focus();
    this.start();
  }

  disconnectedCallback() {
    this.running = false;
    cancelAnimationFrame(this.rafId);
    clearInterval(this.tickTimer);
    window.removeEventListener("keydown", this.onKeyDown);
    window.removeEventListener("keydown", this.onAudioUnlock);
    window.removeEventListener("keyup", this.onKeyUp);
    window.removeEventListener("resize", this.onResize);
    this.stage?.removeEventListener("pointerdown", this.onAudioUnlock);
    this.gasBtn?.removeEventListener("pointerdown", this.onGasDown);
    this.gasBtn?.removeEventListener("pointerup", this.onGasUp);
    this.gasBtn?.removeEventListener("pointerleave", this.onGasUp);
    this.brakeBtn?.removeEventListener("pointerdown", this.onBrakeDown);
    this.brakeBtn?.removeEventListener("pointerup", this.onBrakeUp);
    this.brakeBtn?.removeEventListener("pointerleave", this.onBrakeUp);
    this.stopEngineSound();
    if (this.audioCtx && this.audioCtx.state !== "closed") {
      this.audioCtx.close();
    }
    this.audioCtx = null;
    this.audioUnlocked = false;
  }

  start() {
    this.running = true;
    this.lastFrame = performance.now();
    this._lastRenderAt = this.lastFrame;
    this.rafId = requestAnimationFrame((t) => this.tick(t));
    this.tickTimer = setInterval(() => {
      this.time += 1;
      this.scoreboard.setAttribute("time", String(this.time));
    }, 1000);
  }

  end(reason) {
    if (!this.running) return;
    this.running = false;
    this.stopEngineSound();
    cancelAnimationFrame(this.rafId);
    clearInterval(this.tickTimer);
    for (const o of this.obstacles) o.el.remove();
    for (const f of this.flyingCargo) f.el.remove();
    this.obstacles = [];
    this.flyingCargo = [];

    const titles = {
      crash: "BAM! Stuk gereden!",
      lostCargo: "Aanhanger leeg!",
      lostCrafter: "Crafter uit beeld!",
    };
    this.dispatchEvent(
      new CustomEvent("game:end", {
        bubbles: true,
        composed: true,
        detail: {
          score: Math.floor(this.score),
          label: `meter in ${this.time}s`,
          title: titles[reason] || "Ritje voorbij",
        },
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
    } else if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") {
      this.drive.accel = down;
      this.updateDriveButtons();
      e.preventDefault();
    } else if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") {
      this.drive.brake = down;
      this.updateDriveButtons();
      e.preventDefault();
    }
  }

  updateDriveButtons() {
    this.gasBtn?.classList.toggle("active", !!this.drive.accel);
    this.brakeBtn?.classList.toggle("active", !!this.drive.brake);
  }

  handlePointer(e) {
    const rect = this.stage.getBoundingClientRect();
    const ratio = W / rect.width;
    const x = (e.clientX - rect.left) * ratio;
    // Beperk binnen baan
    this.targetX = Math.max(W * 0.18, Math.min(W * 0.82, x));
  }

  ratio() {
    return (this.stage.getBoundingClientRect().width || W) / W;
  }

  ensureAudioContext() {
    if (this.audioCtx) return this.audioCtx;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    this.audioCtx = new AudioContextClass();
    return this.audioCtx;
  }

  unlockAudio() {
    const ctx = this.ensureAudioContext();
    if (!ctx) return;
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    this.audioUnlocked = true;
    this.startEngineSound();
  }

  startEngineSound() {
    const ctx = this.ensureAudioContext();
    if (!ctx || !this.audioUnlocked || this.engineOsc) return;
    if (ctx.state !== "running") return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();

    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(62, ctx.currentTime);
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);

    lfo.type = "triangle";
    lfo.frequency.setValueAtTime(13, ctx.currentTime);
    lfoGain.gain.setValueAtTime(3, ctx.currentTime);

    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);
    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    lfo.start();

    this.engineOsc = osc;
    this.engineGain = gain;
    this.engineLfo = lfo;
    this.engineLfoGain = lfoGain;
  }

  updateEngineSound() {
    const ctx = this.audioCtx;
    if (!ctx || !this.audioUnlocked || ctx.state !== "running") return;
    if (!this.engineOsc) this.startEngineSound();
    if (!this.engineOsc || !this.engineGain || !this.engineLfoGain) return;

    const now = ctx.currentTime;
    const speedNorm = Math.max(0, Math.min(1, this.speedKmh / 138));
    const accelBoost = this.drive.accel ? 1 : 0;
    const brakeDamp = this.drive.brake ? 0.8 : 1;
    const targetFreq = (52 + speedNorm * 88 + accelBoost * 12) * brakeDamp;
    const targetVol =
      Math.max(0.008, 0.01 + speedNorm * 0.03 + accelBoost * 0.006) * brakeDamp;
    const targetVibe = 2 + speedNorm * 4;

    this.engineOsc.frequency.setTargetAtTime(targetFreq, now, 0.06);
    this.engineGain.gain.setTargetAtTime(targetVol, now, 0.08);
    this.engineLfoGain.gain.setTargetAtTime(targetVibe, now, 0.09);
  }

  stopEngineSound() {
    const ctx = this.audioCtx;
    if (!ctx) return;

    const now = ctx.currentTime;
    if (this.engineGain) {
      this.engineGain.gain.setTargetAtTime(0.0001, now, 0.05);
    }
    if (this.engineOsc) {
      try {
        this.engineOsc.stop(now + 0.12);
      } catch {}
      this.engineOsc.disconnect();
    }
    if (this.engineLfo) {
      try {
        this.engineLfo.stop(now + 0.12);
      } catch {}
      this.engineLfo.disconnect();
    }
    this.engineLfoGain?.disconnect();
    this.engineGain?.disconnect();

    this.engineOsc = null;
    this.engineGain = null;
    this.engineLfo = null;
    this.engineLfoGain = null;
  }

  playRobbyBeep(preset = "hit") {
    const ctx = this.ensureAudioContext();
    if (!ctx || !this.audioUnlocked) return;
    if (ctx.state !== "running") return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    if (preset === "cargo") {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(330, now + 0.16);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.05, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    } else {
      osc.type = "square";
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.exponentialRampToValueAtTime(180, now + 0.1);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.07, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
    }

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  spawn(difficulty) {
    const types = [
      { emoji: "🚧", kind: "cone" },
      { emoji: "🚧", kind: "cone" },
      { emoji: "🕳️", kind: "hole" },
      { emoji: "🪨", kind: "rock" },
    ];
    const t = types[Math.floor(Math.random() * types.length)];

    const el = document.createElement("div");
    el.className = "obstacle";
    el.textContent = t.emoji;
    this.stage.appendChild(el);

    const x = W * 0.2 + Math.random() * (W * 0.6);
    this.obstacles.push({ el, x, y: -30, type: t.kind });
  }

  spawnCargoFly(originX, originY, dirSign) {
    const tools = ["🔨", "🪛", "🔧", "🪚", "🪣", "🔩", "🧰"];
    const emoji = tools[Math.floor(Math.random() * tools.length)];
    const el = document.createElement("div");
    el.className = "cargo-flying";
    el.textContent = emoji;
    this.stage.appendChild(el);

    this.flyingCargo.push({
      el,
      x: originX,
      y: originY,
      vx: dirSign * (140 + Math.random() * 90),
      vy: -120 - Math.random() * 80,
      rot: 0,
      vrot: (Math.random() - 0.5) * 600,
      emoji,
    });
  }

  showFloater(x, y, text, kind) {
    const r = this.ratio();
    const el = document.createElement("div");
    el.className = `floating ${kind}`;
    el.textContent = text;
    el.style.left = `${x * r}px`;
    el.style.top = `${y * r}px`;
    this.stage.appendChild(el);
    setTimeout(() => el.remove(), 700);
  }

  flashStage() {
    this.flash.classList.add("on");
    setTimeout(() => this.flash.classList.remove("on"), 150);
  }

  tick(now) {
    if (!this.running) return;
    if (now - this._lastRenderAt < this._frameInterval) {
      this.rafId = requestAnimationFrame((t) => this.tick(t));
      return;
    }
    this._lastRenderAt = now;
    const dt = Math.min(0.05, (now - this.lastFrame) / 1000);
    this.lastFrame = now;

    const difficulty = 1 + this.time / 25;

    // Snelheid reageert op gas/rem, met een zachte cruise-control als je niets doet.
    if (this.drive.accel) this.speedKmh += 52 * dt;
    if (this.drive.brake) this.speedKmh -= 78 * dt;
    if (!this.drive.accel && !this.drive.brake) {
      this.speedKmh += (66 - this.speedKmh) * 0.45 * dt;
    }
    this.speedKmh = Math.max(0, Math.min(138, this.speedKmh));
    this.updateEngineSound();
    this.speedEl.textContent = String(Math.floor(this.speedKmh));
    // Logische "scroll"-snelheid in px/s (gaat van ~180 tot ~420)
    const scrollSpeed = 120 + this.speedKmh * 2;

    // Crafter L5 rijdt voorop op een ideaal pad. Robby moet hem volgen.
    this.crafterPathT += dt;
    const idealX =
      W / 2 +
      Math.sin(this.crafterPathT * 0.9) * 58 +
      Math.sin(this.crafterPathT * 0.37) * 24;
    const clampedIdealX = Math.max(W * 0.22, Math.min(W * 0.78, idealX));

    // Crafter kijkt vooruit en ontwijkt objecten rond zijn ideale lijn.
    const predictedCrafterY = this.truckY - this.crafterGap;
    let avoidShift = 0;
    for (const o of this.obstacles) {
      if (!o) continue;
      const dy = o.y - predictedCrafterY;
      if (dy < -220 || dy > 90) continue;
      const dxToCrafter = o.x - this.crafterX;
      if (Math.abs(dxToCrafter) > 90) continue;
      const proximity = (70 - Math.abs(dy)) / 70;
      const push = 38 + 34 * Math.max(0, proximity);
      avoidShift += (dxToCrafter > 0 ? -1 : 1) * push;
    }
    avoidShift = Math.max(-96, Math.min(96, avoidShift));
    const crafterTargetX = Math.max(
      W * 0.22,
      Math.min(W * 0.78, clampedIdealX + avoidShift),
    );
    this.crafterX += (crafterTargetX - this.crafterX) * Math.min(1, dt * 7.2);

    // Relatieve afstand langs Y: als Robby trager is, loopt de Crafter uit beeld.
    if (this.crafterSlow > 0)
      this.crafterSlow = Math.max(0, this.crafterSlow - dt);
    const crafterSpeedKmh =
      (74 + Math.min(26, this.time * 0.45)) * (this.crafterSlow > 0 ? 0.58 : 1);
    this.crafterGap += (crafterSpeedKmh - this.speedKmh) * 1.25 * dt;
    this.crafterGap = Math.max(52, Math.min(H + 120, this.crafterGap));

    // Truck input
    const steer = 480;
    this.lastTruckX = this.truckX;
    if (this.keys.left || this.keys.right) {
      const dir = (this.keys.right ? 1 : 0) - (this.keys.left ? 1 : 0);
      this.truckX = Math.max(
        W * 0.18,
        Math.min(W * 0.82, this.truckX + dir * steer * dt),
      );
      this.targetX = this.truckX;
    } else {
      this.truckX += (this.targetX - this.truckX) * Math.min(1, dt * 10);
    }
    const truckDx = (this.truckX - this.lastTruckX) / Math.max(0.0001, dt);

    // Trailer als slinger (1D langs X). De truck is het scharnier.
    // Veerkracht trekt de aanhanger terug naar 0 offset, demping remt.
    // Bij hoge snelheid wordt het systeem instabieler (lagere demping).
    const k = 18; // veer
    const damping = Math.max(1.4, 4 - this.speedKmh / 50); // demping
    // Stuurbeweging duwt de trailer (Newton 3)
    const steerImpulse = -truckDx * 0.45;
    this.trailerVel +=
      (-k * this.trailerOffset - damping * this.trailerVel) * dt;
    this.trailerVel += steerImpulse * dt * 6;
    this.trailerOffset += this.trailerVel * dt;

    // Maximaal afzwaaien
    const maxOffset = 70;
    if (this.trailerOffset > maxOffset) {
      this.trailerOffset = maxOffset;
      this.trailerVel *= -0.4;
    }
    if (this.trailerOffset < -maxOffset) {
      this.trailerOffset = -maxOffset;
      this.trailerVel *= -0.4;
    }

    // Slinger-meter
    const swayPct = Math.min(1, Math.abs(this.trailerOffset) / maxOffset);
    this.swayFill.style.width = `${swayPct * 100}%`;

    // Bij sterke slinger valt er lading uit
    if (
      Math.abs(this.trailerOffset) > maxOffset * 0.78 &&
      this.cargo > 0 &&
      now > (this._lastCargoLoss || 0) + 450
    ) {
      this._lastCargoLoss = now;
      this.cargo -= 1;
      this.cargoEl.textContent = String(this.cargo);
      const trailerY = this.truckY + 90;
      const trailerLogicalX = this.truckX + this.trailerOffset;
      this.spawnCargoFly(
        trailerLogicalX,
        trailerY,
        this.trailerOffset > 0 ? 1 : -1,
      );
      this.showFloater(trailerLogicalX, trailerY - 20, "-1 lading", "minus");
      // Laat Robby iets zeggen bij ladingverlies
      const quote =
        ROBBY_CARGO_QUOTES[
          Math.floor(Math.random() * ROBBY_CARGO_QUOTES.length)
        ];
      this.showSpeechBubble(quote);
      this.playRobbyBeep("cargo");
      if (this.cargo <= 0) return this.end("lostCargo");
    }

    // Plaats truck + trailer
    const r = this._ratio;
    this.truck.style.left = `${(this.truckX - 35) * r}px`;
    this.truck.style.top = `${(this.truckY - 55) * r}px`;
    this.truck.style.width = `${70 * r}px`;
    this.truck.style.height = `${110 * r}px`;
    // Lichte rol op de truck door stuur
    const truckRot = Math.max(-15, Math.min(15, truckDx * 0.04));
    this.truck.style.transform = `rotate(${truckRot}deg)`;

    const trailerLogicalX = this.truckX + this.trailerOffset;
    const trailerY = this.truckY + 90;
    this.trailer.style.left = `${(trailerLogicalX - 35) * r}px`;
    this.trailer.style.top = `${(trailerY - 45) * r}px`;
    this.trailer.style.width = `${70 * r}px`;
    this.trailer.style.height = `${90 * r}px`;
    // Hoek van de aanhanger volgt de hoek van de dissel (truck → trailer)
    const dx = trailerLogicalX - this.truckX;
    const dy = trailerY - this.truckY;
    const angleDeg = (Math.atan2(dx, -dy) * 180) / Math.PI;
    this.trailer.style.transform = `rotate(${angleDeg}deg)`;

    const crafterY = this.truckY - this.crafterGap;
    const crafterRot = Math.max(-6, Math.min(6, truckDx * 0.018));
    this.crafter.style.left = `${(this.crafterX - 44) * r}px`;
    this.crafter.style.top = `${(crafterY - 62) * r}px`;
    this.crafter.style.width = `${88 * r}px`;
    this.crafter.style.height = `${126 * r}px`;
    this.crafter.style.transform = `rotate(${crafterRot}deg)`;

    // Volgdiscipline: te ver afwijken van de Crafter-lijn kost leven.
    const deviation = Math.abs(this.truckX - this.crafterX);
    if (deviation > 98) {
      this.deviationTimer += dt;
    } else {
      this.deviationTimer = Math.max(0, this.deviationTimer - dt * 2.4);
    }
    if (this.deviationTimer > 1.35) {
      this.deviationTimer = 0;
      this.handleHit(null);
      this.showSpeechBubble("Ik wijk te ver af!");
    }

    // Als de Crafter uit beeld bovenaan verdwijnt, is de missie mislukt.
    if (crafterY < -80) return this.end("lostCrafter");

    // Achtergrondscroll
    const laneOffset =
      (this._laneScroll = (this._laneScroll || 0) + scrollSpeed * dt) % 64;
    this.lanes.style.backgroundPosition = `0 ${laneOffset}px`;

    // Score = afgelegde meters (1 logische px ≈ 0.05 m bij benadering)
    this.score += scrollSpeed * dt * 0.06;
    this.scoreboard.setAttribute("score", String(Math.floor(this.score)));

    // Spawn obstakels
    this.spawnAccum += dt;
    if (this.spawnAccum >= this.spawnEvery / difficulty) {
      this.spawnAccum = 0;
      this.spawn(difficulty);
    }

    // Update obstakels
    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const o = this.obstacles[i];
      if (!o || !o.el) {
        this.obstacles.splice(i, 1);
        continue;
      }
      o.y += scrollSpeed * dt;
      o.el.style.left = `${o.x * r}px`;
      o.el.style.top = `${o.y * r}px`;

      // Botsing met truck
      if (
        Math.abs(o.x - this.truckX) < 28 &&
        Math.abs(o.y - this.truckY) < 28
      ) {
        this.handleHit(o);
        o.el.remove();
        this.obstacles.splice(i, 1);
        continue;
      }
      // Botsing met trailer (zachter)
      if (
        Math.abs(o.x - trailerLogicalX) < 22 &&
        Math.abs(o.y - trailerY) < 22
      ) {
        // Geeft een flinke duw aan de slinger
        this.trailerVel += (o.x < trailerLogicalX ? 1 : -1) * 200;
        this.flashStage();
        o.el.remove();
        this.obstacles.splice(i, 1);
        continue;
      }

      // Botsing met Crafter (leider mag niet door objecten heen)
      if (Math.abs(o.x - this.crafterX) < 24 && Math.abs(o.y - crafterY) < 28) {
        this.crafterSlow = 1.1;
        this.crafterGap += 18;
        this.showFloater(
          this.crafterX,
          crafterY - 20,
          "Crafter geraakt",
          "minus",
        );
        this.flashStage();
        o.el.remove();
        this.obstacles.splice(i, 1);
        continue;
      }

      if (o.y > H + 40) {
        o.el.remove();
        this.obstacles.splice(i, 1);
      }
    }

    // Update vliegende lading
    for (let i = this.flyingCargo.length - 1; i >= 0; i--) {
      const f = this.flyingCargo[i];
      f.vy += 600 * dt;
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.rot += f.vrot * dt;
      f.el.style.left = `${f.x * r}px`;
      f.el.style.top = `${f.y * r}px`;
      f.el.style.transform = `translate(-50%, -50%) rotate(${f.rot}deg)`;
      if (f.y > H + 60 || f.x < -40 || f.x > W + 40) {
        f.el.remove();
        this.flyingCargo.splice(i, 1);
      }
    }

    this.rafId = requestAnimationFrame((t) => this.tick(t));
  }

  handleHit(o) {
    this.lives -= 1;
    this.scoreboard.setAttribute("lives", String(this.lives));
    this.flashStage();
    // Een klap zet de slinger ook in beweging
    this.trailerVel += (Math.random() - 0.5) * 250;
    this.showFloater(this.truckX, this.truckY - 30, "BAM!", "minus");
    // Laat Robby iets roepen
    const quote =
      ROBBY_HIT_QUOTES[Math.floor(Math.random() * ROBBY_HIT_QUOTES.length)];
    this.showSpeechBubble(quote);
    this.playRobbyBeep("hit");
    if (this.lives <= 0) return this.end("crash");
  }

  showSpeechBubble(text) {
    this.speechBubble.textContent = text;
    this.speechBubble.style.opacity = "1";
    clearTimeout(this._speechTimer);
    this._speechTimer = setTimeout(() => {
      this.speechBubble.style.opacity = "0";
    }, 1800);
  }
}

customElements.define("kk-game-trailer", KkGameTrailer);
