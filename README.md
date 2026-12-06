# Guess the Pokémon

A daily Wordle-style guessing game for the original 151 Pokémon, built with vanilla JavaScript and no build step.

![Screenshot of the game](docs/screenshot.png)

*(Screenshot to be added at `docs/screenshot.png`.)*

## Features

- **Daily puzzle**: 8 guesses, same Pokémon for everyone on the same local date, no repeats within 151 days.
- **Practice mode**: unlimited guesses against a random Pokémon, tracked separately from daily stats.
- **Hints**: the Pokémon's category after 5 wrong guesses, its silhouette after 7.
- **Hard mode** (optional): 6 guesses and no hints.
- **Stats and streaks**: win distribution, current and max streak, countdown to the next daily.
- **Shareable results** as emoji squares, via the native share sheet or the clipboard.
- **Accessible**: colorblind-safe symbols, keyboard-navigable search combobox, ARIA live announcements, reduced-motion support, light and dark mode.
- **Mobile-first**: works down to 360px wide. Progress is saved in `localStorage`.

## How to play

Guess the mystery Pokémon. Each guess reveals eight columns:

| Column | Green (✓) | Yellow (≈) | Grey |
| --- | --- | --- | --- |
| Pokémon | sprite and name | | |
| Type 1 / Type 2 | same slot matches | matches the target's other slot | no match |
| Stage | same evolution stage (Gen 1 only) | | different |
| Color | same species color | | different |
| Height / Weight | equal | within 25% | further away |
| Dex # | exact | within 10 | further away |

Height, Weight and Dex # show an arrow when not exact: ↑ means the target is higher, ↓ lower. A missing second type counts as "None" (None vs None is green).

## Difficulty tuning

`scripts/simulate.html` plays every Pokémon as the target with solver bots (a greedy "expert" and a random-consistent "casual" player) against the real `compareGuess`, across several feedback variants. A seeded RNG keeps results reproducible. Serve the repo root (see below) and open <http://localhost:8000/scripts/simulate.html>.

The feedback is very informative: a perfect-knowledge solver needs about 2.4 guesses on average (casual 2.7; with no arrows at all, 2.7 and 3.0). The bots know every stat, which humans don't, so this is an upper bound on ease. Difficulty therefore comes from player knowledge, and the hints were tuned accordingly: category after 5 wrong guesses, silhouette after 7, plus an optional Hard mode with 6 guesses and no hints.

## Tech choices

- Vanilla JavaScript with native ES modules. No build step, no dependencies.
- Pure game logic (`compare`, `daily`, `state`, `stats`, `share`, `search`) is separated from the DOM code in `src/ui/`, which keeps it easy to test.
- A tiny in-browser test runner needs no tooling.
- Data is generated from PokéAPI by `scripts/build_data.py` (standard library only) and committed.
- All paths are relative, so the site works under a sub-path.

## Run locally

```sh
python3 -m http.server 8000
```

Open <http://localhost:8000>. Tests run in the browser at <http://localhost:8000/tests/>.

## Deploy

**GitHub Pages**: Settings → Pages → deploy from branch `main` / root. `.nojekyll` is included.

**Netlify**: drag and drop the folder, or connect the repo. No build command; publish directory is the repo root.

## Project structure

```
index.html  404.html  favicon.svg  og-image.png  .nojekyll
css/styles.css
src/
  main.js        bootstrap, wires UI to game
  config.js      epoch, max guesses, hint thresholds
  storage.js     versioned localStorage with fallback
  game/          pure logic: compare, daily, state, stats, share, search
  ui/            DOM-only modules
  data/pokemon.js  generated data
scripts/build_data.py
scripts/simulate.html  difficulty simulation (solver bots)
images/pokemon/  sprites by Dex number
tests/           in-browser tests
```

## Data and credits

Pokémon data comes from [PokéAPI](https://pokeapi.co/). Regenerate it with `python3 scripts/build_data.py`.

## Disclaimer

Fan project, not affiliated with Nintendo, Game Freak, Creatures or The Pokémon Company. Pokémon and Pokémon character names are trademarks of Nintendo.

## License

MIT, see [LICENSE](LICENSE).
