# Robby Deboel — Handig maar onhandig! 🛠️

Een verzameling browser mini-games voor **Klots en Knutsel Werken Deboel**,
rond het personage **Robby Deboel**: heel handig, maar ook een tikkeltje
onhandig. De startpagina is een **game-selector** met alle mini-games.

## Stack

- **Vanilla JavaScript** — geen frameworks, geen build step
- **Native Web Components** (Custom Elements + Shadow DOM)
- ES modules direct geladen vanuit `src/`

## Spelen

Open `index.html` via een lokale webserver (modules werken niet via `file://`):

```bash
npm start          # statische server in deze map
# of
npx serve .
```

## Deploy naar GitHub Pages

Er staat een workflow in [.github/workflows/deploy-pages.yml](.github/workflows/deploy-pages.yml)
die de site automatisch publiceert op GitHub Pages bij push naar `main`.

1. Ga in GitHub naar `Settings` → `Pages`.
2. Zet `Source` op `GitHub Actions`.
3. Push naar `main` of start de workflow handmatig via `Actions`.

## Mini-games

Speelbaar:

| Emoji | Titel | Element | Korte beschrijving |
|---|---|---|---|
| 🧰 | Vang de Boel | `<kk-game-catch>` | Vang vallend gereedschap, vermijd bijen/muizenvallen |
| 🔨 | Whack-a-Spijker | `<kk-game-whack>` | Sla spijkers plat, vermijd vingers |
| 🧠 | Gereedschapsmemory | `<kk-game-memory>` | Vind alle gereedschapsparen |
| 🐝 | Bijenpaniek | `<kk-game-bees>` | Klik bijen weg voor ze Robby raken |

Binnenkort (placeholder cards op home): Repareer de Boel, Wankele Ladder,
Bouw de Muur, Schroef-snel, Klusronde, Zaag-de-plank, Verf-mors.

## Architectuur

| Element | Bestand | Doel |
|---|---|---|
| `<kk-app>` | `src/components/kk-app.js` | Router: home ↔ game |
| `<kk-home>` | `src/components/kk-home.js` | Game-selector grid |
| `<kk-shell>` | `src/components/kk-shell.js` | Wrapper: game-over overlay, opnieuw / terug |
| `<kk-scoreboard>` | `src/components/kk-scoreboard.js` | Generieke HUD |
| `<kk-game-*>` | `src/components/kk-game-*.js` | Eén element per mini-game |

Catalogus van games staat in `src/games-catalog.js`.

### Events tussen componenten

- `nav:play` (detail = game-object) — `<kk-home>` → `<kk-app>`
- `nav:home` — `<kk-shell>` (back-knop) → `<kk-app>`
- `game:end` (detail `{ score, label?, title? }`) — game → `<kk-shell>` (overlay)

Alle events bubbelen door Shadow DOM heen (`bubbles: true, composed: true`).

### Een nieuwe mini-game toevoegen

1. Maak `src/components/kk-game-<id>.js` met een Custom Element dat `game:end`
   dispatcht wanneer het spel afgelopen is.
2. Importeer het bestand in `src/main.js`.
3. Voeg een entry toe aan `src/games-catalog.js` met `tag: "kk-game-<id>"`.

## Brand

Accentkleur: `#a85427` (Dimac).
