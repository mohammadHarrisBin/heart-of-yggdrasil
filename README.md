**Play now:** https://mohammadharrisbin.github.io/heart-of-yggdrasil/

![Heart of Yggdrasil](banner.png)

# Heart of Yggdrasil

A fast retro first-person shooter in the browser. Loki has bound the heart of the World Tree to his chest. Cut through the roots of Yggdrasil, break his ward, and rip the heart out with your own hands.

Original pixel art, code and audio. No accounts, no backend, no external assets to download.

## Play

The game is live at https://mohammadharrisbin.github.io/heart-of-yggdrasil/.

To run it locally:

```bash
npm install
npm run dev
```

Open `http://localhost:5173`.

For a production build:

```bash
npm run build
npm run preview
```

The build in `dist/` can be hosted on any static host. The game loads no images, fonts or sounds from the network at runtime.

## Controls

| Desktop | |
| --- | --- |
| `W` `A` `S` `D` | Move |
| Mouse | Look |
| Click | Shoot |
| `Shift` | Sprint |
| `1` `2` | Switch weapon |
| `E` | Interact / rip the heart |
| `Esc` | Pause |

| Phone | |
| --- | --- |
| Left stick | Move |
| Right side | Drag to look |
| **FIRE** | Shoot while held. Becomes **RIP** when Loki is down |
| **SWAP** | Switch between the Rune Repeater and the World Breaker |

## The run

Three short chapters stand between you and the throne:

1. **The Rootward Path** — root stalkers and bark hounds guard the Rune of Roots. Claim it, cut down every guardian, and take the Bifrost gate.
2. **The Whispering Bough** — a two-rune chapter. The first rune opens the armoury and the World Breaker scattergun. The second opens the gate to the throne.
3. **The Throne of Loki** — three runestone wards protect Loki. Shatter all three, then destroy him. At half health he breaks into phase two, changes his attack patterns, and summons help.

Four monsters fight back with different behaviour: Root Stalkers swarm, Bark Hounds charge, Spore Ravens fly and strafe, and Rune Thralls cast bolts and teleport away when you get close.

When Loki falls, walk up and press `E` (or **RIP** on phone). The heart comes free, the World Tree shakes, and the victory screen shows your time, kills and accuracy. Die and you can retry the chapter.

## Screenshots

| Title | The Rootward Path |
| --- | --- |
| ![Title screen](screenshots/00-title.png) | ![The Rootward Path](screenshots/01-rootward-path.png) |

| The Whispering Bough | The Throne of Loki |
| --- | --- |
| ![The Whispering Bough](screenshots/02-whispering-bough.png) | ![The Throne of Loki](screenshots/03-throne-of-loki.png) |

| Rip the heart | Victory |
| --- | --- |
| ![Ripping the heart from Loki](screenshots/04-heart-rip.png) | ![Victory screen](screenshots/05-victory.png) |

| Phone title | Phone gameplay |
| --- | --- |
| ![Phone title screen](screenshots/06-phone-title.png) | ![Phone gameplay](screenshots/07-phone-gameplay.png) |

## Tech

- Vanilla JavaScript and [Vite](https://vitejs.dev/), built as a static site and deployed with GitHub Pages.
- A custom software raycasting renderer draws the levels, textures, sprites and weapon into a low-resolution pixel canvas.
- All textures, monsters, Loki, weapons, pickups and the title scene are generated in code at boot.
- Sound effects and ambience are synthesised with the Web Audio API.
- Cinzel and Silkscreen fonts are bundled from npm; no runtime requests leave the page.

## License

MIT. See [LICENSE](LICENSE).
