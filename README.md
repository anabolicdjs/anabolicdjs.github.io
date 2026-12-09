# nexus-deluxe-site

The website for Nexus Deluxe, custom firmware for the CDJ-2000NXS, and Nexus Uplink, a small box
that brings streaming to every CDJ on the LINK network. For now a coming soon page with the
features of both.

Plain static HTML, CSS and JavaScript: no build step, no framework, no fonts or scripts from
anywhere else. To work on it, serve the folder:

```bash
python3 -m http.server 8000
```

and open http://localhost:8000.

## Deploying

`.github/workflows/pages.yml` publishes the repository root to GitHub Pages on every push to
`master`. In the repository's settings on GitHub, set Pages > Build and deployment > Source to
GitHub Actions once.

The site then lives at `https://<owner>.github.io/<repo>/`. For now the page assumes
`https://asmgecko.github.io/nexus-deluxe-site/`. That address must change once the domain or
the repository is final. It sits in `index.html` (canonical, `og:url`, `og:image`,
`twitter:image` and the JSON-LD), `robots.txt` and `sitemap.xml`, so replace it in one go:

```bash
grep -rl 'asmgecko.github.io/nexus-deluxe-site' . --exclude-dir=.git \
  | xargs sed -i '' 's#https://asmgecko.github.io/nexus-deluxe-site/#https://new.example/#g'
```

### A domain of its own

When a domain is chosen:

1. Add a file `CNAME` to the root holding only the domain, e.g. `nexusdeluxe.example`.
2. Point the domain at GitHub Pages: a `CNAME` record to `<owner>.github.io` for a subdomain,
   or the four `A` records GitHub lists for an apex domain.
3. Set the same domain under Settings > Pages > Custom domain and turn on Enforce HTTPS.
4. Replace the github.io address everywhere with the command above.

## Layout

| Path | What |
|---|---|
| `index.html` | the one page |
| `css/site.css` | all styling |
| `js/site.js` | the moving waveform and wave lines in the hero, the segment displays, reveals, the screen switches and the header link of the product in view |
| `img/` | the logo and mark from `nexus-deluxe/docs/brand`, favicons and manifest icons, the social card `og.png` |
| `img/nexus-uplink-dark.svg` | the Uplink wordmark: the Deluxe logo with UPLINK in the same letterforms |
| `img/nexus-uplink-box.svg` | the Uplink box, drawn; the booth at the top of the Uplink section is inline in `index.html` |
| `site.webmanifest` | name, icons and theme colour for browsers and home screens |
| `img/screens/` | deck screens from the emulator |
| `tools/cachebust.py` | run by the deploy: adds `?v=<hash>` to every css, js and image link, so a change shows without a hard refresh |

The hero waveform is drawn in the browser from a made-up track, so it is no recording of
anyone's music. Animations stop while the tab is hidden or the part is off screen, and the Pause key under
the waveform stops them all. With reduced motion asked for, the page draws one still frame
and shows everything at once.

## Search and sharing

The title, description, Open Graph and Twitter card tags and the JSON-LD (`WebSite`, a
`SoftwareApplication` for Nexus Deluxe and a `Product` for Nexus Uplink) are in the head of
`index.html`. Keep them in step with the features
and keep the page free of anything that reads as official or endorsed by Pioneer DJ or
AlphaTheta. The social card `img/og.png` (1200 by 630) is rendered from `img/og-source.html`:

```bash
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --hide-scrollbars \
  --window-size=1200,630 --screenshot=img/og.png "file://$PWD/img/og-source.html"
pngquant --quality=80-95 --force --ext .png img/og.png
```

## Screenshots

Every screen in `img/screens/` is a real screenshot from the emulator running a Nexus Deluxe
build (`harness/` in the firmware repository), 480 by 255 pixels. On wide
windows the page shows them at exactly 1x (the spotlights) or 2x (the hero) with
`image-rendering: pixelated`, so they stay crisp; on narrow ones they scale smoothly. They are
our own output; never put Pioneer firmware bytes or artwork here.

The deck screens come from a copy of a stick with four tracks analysed by rekordbox (Antoon,
Froukje, Pegassi and The Funkmoore Brothers), with stems made by `tools/stems.py` for the WAV
and hot cue A of No Go Zone given a colour and the name DROP.

| File | Shows |
|---|---|
| `hero.png` | the full build with the wide waveform: RGB, PHRASES, CUE COLORS, LEFT PLAYHEAD, BEAT NUMBERS, THEME BLACK |
| `theme-light.png` | the same screen on THEME LIGHT |
| `wave-blue.png`, `wave-rgb.png`, `wave-3band.png` | WAVE COLOR |
| `stems.png` | the stems panel with the vocals down |
| `phrases.png`, `cues.png` | PHRASES and CUE COLORS |
| `jump.png`, `ahead.png`, `bpm.png`, `phase.png` | JUMP 4, LEFT PLAYHEAD with BEAT NUMBERS, the BPM to two decimals, PHASE METER TYPE 2 next to a tempo master |
| `stacked.png` | PHASE METER TYPE 3 on a second deck, in RGB, with No Go Zone playing on the master |
| `browse.png`, `preview.png` | the track list with key and BPM, and with PREVIEW WAVEFORM in RGB |
| `utility.png` | the end of UTILITY |
| `start.png` | the start screen without a track |

Shrink new ones before adding them (`brew install pngquant`):

```bash
cd img/screens && for f in *.png; do pngquant --quality=85-100 --speed 1 --force --ext .png "$f"; done
```
