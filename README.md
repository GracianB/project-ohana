<div align="center">

[![Project OHANA — an original family of heroes on Isla Hoku](assets/og/ohana-og.jpg)](https://gracianb.github.io/project-ohana/)

# PROJECT OHANA

### A hand-crafted 2D platform adventure about finding your way home.

**A growing family of heroes. Distinct ways to move and fight. One island worth exploring.**

[**PLAY IN YOUR BROWSER**](https://gracianb.github.io/project-ohana/) · [**MEET THE HEROES**](https://gracianb.github.io/project-ohana/gallery.html) · [**EXPLORE THE SOURCE**](#inside-the-project)

<br />

<img src="https://img.shields.io/badge/PLAY-IN%20YOUR%20BROWSER-35d6a5?style=for-the-badge" alt="Play in your browser" />
<img src="https://img.shields.io/badge/BUILT%20WITH-JAVASCRIPT-f4d35e?style=for-the-badge&logo=javascript&logoColor=111" alt="Built with JavaScript" />
<img src="https://img.shields.io/badge/RENDERING-CANVAS%202D-7bdff2?style=for-the-badge" alt="Canvas 2D rendering" />

</div>

---

## Welcome to Isla Hoku

OHANA is an original, browser-playable 2D platform adventure. Explore character-led worlds, master movement and combat, grow through five forms, and help a close-knit family face the forces threatening their home.

The game is being built around its heroes: each one brings a different silhouette, personality, movement specialty, combat rhythm, abilities, and themed room. OHANA is an evolving project—not a claim that the full game or multiplayer is finished.

> **The adventure is still growing.** Kilo's historical V1 design reference is [`ohana-445` / `kilo-v1.0.0`](docs/KILO-V1.md), and phase 1 recorded the selection and Claro miniboss (`ohana-452`). The remaining heroes and rooms are being delivered against the shared [character-phase checklist](docs/CHARACTER-PHASES.md). Kilo's accepted design is a compatibility reference, not an invitation to rebalance or redesign the character.

## Step into the game

The live hero art is rendered by the game's Canvas engine rather than shown through old sprite sheets or static portraits.

[**Open the interactive hero gallery**](https://gracianb.github.io/project-ohana/gallery.html) to inspect the current forms and animations.

## What makes OHANA different

- **A family of distinct heroes.** The current playable roster includes Kilo, Stitcho, Chispín, Michi, Dragón, Dino, Frita, Pizza, Yomi, Cuerno, Nácar, and IA.
- **Five forms for every hero.** Progression changes each hero's look and capabilities; it is more than a palette swap.
- **Movement with personality.** Depending on the character, find your rhythm with gliding, wall-climbing, speed, aerial movement, dives, slides, bounces, or other specialties.
- **Character-specific combat.** Close-range attacks, powers, and passives invite you to learn how each hero plays instead of relying on one universal build.
- **Rooms made for exploration.** The adventure is being developed through themed character chapters, with routes, hazards, encounters, secrets, and memorable set pieces.
- **A world that reacts.** Characters and effects are drawn with Canvas 2D; the game combines animation, combat feedback, interface, and scene presentation in the browser.
- **Made for keyboard and touch.** Play with a keyboard or use the on-screen touch controls on a compatible mobile device.
- **A story about belonging.** OHANA means family—and the heart of the adventure is making sure nobody is left behind.

## Meet the family

| Hero | A hint of their play style |
| :--- | :--- |
| **Kilo** | Ukelele, rhythm, and a graceful glide |
| **Stitcho** | Plasma, acrobatics, and wall-climbing |
| **Chispín** | Electric speed and chained attacks |
| **Michi** | A nimble, mischievous spirit with nine lives |
| **Dragón** | Wings, fire, and aerial control |
| **Dino** | Heavy hits, sturdy presence, and ground-shaking force |
| **Frita** | Fast movement and a satisfying slide |
| **Pizza** | Elastic bounces and fiery attacks |
| **Yomi** | Protective lanterns and clever movement |
| **Cuerno** | Light, momentum, and a swift dash through the air |
| **Nácar** | Bioluminescent tides, currents, and stars |
| **IA** | A curious mind built around the family's ideas |

These are starting points, not a complete guide to every ability. Discover the current designs in the [live gallery](https://gracianb.github.io/project-ohana/gallery.html); choose a hero to inspect their forms and animations.

## How to play

| Action | Keyboard |
| :--- | :--- |
| Move | **A / D** or **← / →** |
| Jump | **W**, **↑**, or **Space** |
| Drop through a platform | **S** or **↓** |
| Dash | **Shift** |
| Attack | **H** |
| Use powers | **J / K / L**; additional powers appear when available |
| Interact | **E** |
| Open the map | **M** |
| Pause | **Esc** |

Touch controls are available in the game on supported mobile browsers. Controls and unlocked abilities can vary by hero and form; the in-game help explains the current character's kit.

## Play OHANA

**No installation required:** [launch the browser game](https://gracianb.github.io/project-ohana/).

Want to run it locally?

```bash
git clone https://github.com/GracianB/project-ohana.git
cd project-ohana
npm ci
npm test
```

Serve the repository over HTTP and open `index.html` in a modern browser. ES modules need an HTTP server; opening the file directly with `file://` will not work. To run the browser end-to-end suite, install the project's Playwright browser and run:

```bash
npx playwright install chromium
npm run test:browser
```

## Inside the project

OHANA uses native JavaScript ES modules and Canvas 2D—no application bundler is required. The source is organized around the game loop, hero art, movement and combat, room/world content, persistence, interface, and browser tests.

| Area | Start here |
| :--- | :--- |
| Game entry and presentation | [`index.html`](index.html), [`game.js`](game.js) |
| Hero roster and forms | [`characters/roster.js`](characters/roster.js) |
| Canvas character renderer | [`characters/draw.js`](characters/draw.js), [`characters/art/`](characters/art/) |
| Game systems | [`systems/`](systems/) |
| Rooms and world content | [`worlds/`](worlds/), [`systems/world1-rooms.js`](systems/world1-rooms.js) |
| Current playable art | [`gallery.html`](gallery.html) |
| Development and acceptance phases | [`docs/CHARACTER-PHASES.md`](docs/CHARACTER-PHASES.md) |
| Kilo's locked V1 reference | [`docs/KILO-V1.md`](docs/KILO-V1.md) |

## Project status

The current `ohana-802` baseline contains 12 heroes, 60 forms and ten campaign seals, plus an additional underwater chapter. See the [current verification baseline](docs/CONSOLIDATION-2026-12-08.md) for the distinction between historical acceptance, current CI and pending browser/device checks. The historic Kilo design remains a compatibility reference; later user-authorized work is recorded in PROGRESS.md.

OHANA is under active development. Hero and room deliveries follow the same [phase checklist](docs/CHARACTER-PHASES.md), covering character identity, movement, combat, effects, presentation, room design, collection, minibosses, enemies, and verification. Closing Kilo's V1 scope does **not** mean the entire game's V1 or multiplayer is complete.

This README focuses on the game and how to play it. Detailed implementation notes, validation records, and historical development material belong in the linked documentation—not in a version-by-version changelog here.

## Credits and license

Created by **Gracián Baena**. OHANA is released under the [MIT License](LICENSE).

<div align="center">

### Nobody gets left behind.

[**PLAY OHANA**](https://gracianb.github.io/project-ohana/) · [**VIEW THE HERO GALLERY**](https://gracianb.github.io/project-ohana/gallery.html)

</div>
