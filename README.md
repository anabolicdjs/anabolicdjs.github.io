# site

The website of AnabolicDJs, for Infinity, custom firmware for the CDJ-2000NXS, and HyperLink, software that brings your own music and
Bluetooth audio to classic CDJs over LINK. For now a coming soon page with the features
of both.

Plain static HTML, CSS and JavaScript: no build step, no framework, no fonts or scripts from
anywhere else. To work on it, serve the folder:

```bash
python3 -m http.server 8000
```

and open http://localhost:8000.

## Deploying

The site lives at https://anabolicdjs.github.io/, from the repository `anabolicdjs/anabolicdjs.github.io` on
GitHub (the remote `github`; `kirovair` on git.kirovair.nl is the private mirror).
`.github/workflows/pages.yml` publishes the repository root to GitHub Pages on every push to
`master`. In the repository's settings on GitHub, set Pages > Build and deployment > Source to
GitHub Actions once.

The address sits in `index.html` (canonical, `og:url`, `og:image`, `twitter:image` and the
JSON-LD), `robots.txt` and `sitemap.xml`. For a domain of its own later, add a `CNAME` file
holding only the domain, point the domain at GitHub Pages, set it under Settings > Pages >
Custom domain with Enforce HTTPS, and replace the address everywhere:

```bash
grep -rl 'anabolicdjs.github.io' . --exclude-dir=.git \
  | xargs sed -i '' 's#https://anabolicdjs.github.io/#https://new.example/#g'
```

## Layout

| Path | What |
|---|---|
| `index.html` | the one page |
| `css/site.css` | all styling |
| `js/site.js` | the moving waveform and wave lines in the hero, the segment displays, reveals, the screen switches and the header link of the product in view |
| `img/` | the logo and mark from `infinity-firmware/docs/brand`, favicons and manifest icons, the social card `og.png` |
| `img/hyperlink-dark.svg` | the HyperLink wordmark, in the letterforms of the Infinity logo |
| `img/hyperlink-box.svg` | the HyperLink box, drawn; the booth at the top of the HyperLink section is inline in `index.html` |
| `site.webmanifest` | name, icons and theme colour for browsers and home screens |
| `img/screens/` | deck screens from the emulator |
| `tools/cachebust.py` | run by the deploy: adds `?v=<hash>` to every css, js and image link, so a change shows without a hard refresh |
| `tools/compare.py` | the compare table's rows with the source of every cell; run it after a change and it rewrites the table in `index.html` |

The hero waveform is drawn in the browser from a made-up track, so it is no recording of
anyone's music. Animations stop while the tab is hidden or the part is off screen, and the Pause key under
the waveform stops them all. With reduced motion asked for, the page draws one still frame
and shows everything at once.

## Search and sharing

The title, description, Open Graph and Twitter card tags and the JSON-LD (`WebSite`, a
`SoftwareApplication` for Infinity and a `SoftwareApplication` for HyperLink) are in the head of
`index.html`. Keep them in step with the features
and keep the page free of anything that reads as official or endorsed by Pioneer DJ or
AlphaTheta. The social card `img/og.png` (1200 by 630) is rendered from `img/og-source.html`:

```bash
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --hide-scrollbars \
  --window-size=1200,630 --screenshot=img/og.png "file://$PWD/img/og-source.html"
pngquant --quality=80-95 --force --ext .png img/og.png
```

## Screenshots

Every screen in `img/screens/` is a real screenshot from the emulator running an Infinity
build (`harness/` in the firmware repository), 480 by 255 pixels. On wide
windows the page shows them at exactly 1x (the spotlights) or 2x (the hero) with
`image-rendering: pixelated`, so they stay crisp; on narrow ones they scale smoothly. They are
our own output; never put Pioneer firmware bytes or artwork here.

The deck screens come from a copy of a stick with four tracks analysed by rekordbox (Antoon,
Froukje, Pegassi and The Funkmoore Brothers), with stems from OverCue Desktop and
the hot cues given colours and names (DROP, BREAK, DROP 2).

| File | Shows |
|---|---|
| `hero.png` | the full build with the wide waveform: RGB, PHRASES, CUE COLORS, LEFT PLAYHEAD, BEAT NUMBERS |
| `theme-night.png` | the same screen on THEME NIGHT |
| `theme-day.png` | the same screen on THEME DAY |
| `wave-blue.png`, `wave-rgb.png`, `wave-3band.png` | WAVE COLOR |
| `stems.png`, `stems-instrumental.png`, `stems-acapella.png` | the stems panel with all stems on, the vocal off and only the vocal, in RGB |
| `phrases.png`, `cues.png`, `banks.png` | PHRASES, CUE COLORS, and HOT CUE BANKS with D to F on the pads |
| `jump.png`, `ahead.png`, `bpm.png` | JUMP 4, LEFT PLAYHEAD with BEAT NUMBERS, the BPM to two decimals |
| `phase-stock.png`, `phase.png`, `stacked.png` | PHASE METER TYPE 1, 2 and 3 on a second deck next to a tempo master playing No Go Zone, in RGB |
| `browse.png`, `preview.png` | the track list with key and BPM, and with PREVIEW WAVEFORM in RGB |
| `utility.png` | Infinity's rows in UTILITY |
| `start.png` | the start screen without a track |

Shrink new ones before adding them (`brew install pngquant`):

```bash
cd img/screens && for f in *.png; do pngquant --quality=85-100 --speed 1 --force --ext .png "$f"; done
```
