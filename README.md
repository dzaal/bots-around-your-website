# Bots around your website

Every visitor and every bot on your website is a small figure. People and good bots walk in and stroll about. Bad bots fly at your website and bounce off with a zap. Zoom in and you walk between them, and hear them meow.

![The animation](docs/preview.webp)

One file, no dependencies, no build step, nothing is asked from the network.

## Try it

```
git clone https://github.com/dzaal/bots-around-your-website
cd bots-around-your-website
npx serve
```

- `index.html`: the animation with three sets of example data, and a switch that lets the numbers change
- `versions.html`: every version since the first 2D one, side by side with the same data

Click for sound, drag to turn and tilt, click and scroll to move forward, drag with the right button to go higher or lower, double-click to go back.

## Use it

```html
<div id="orbit"></div>
<script src="bots-orbit.js"></script>
<script>
  fetch('data/example.json').then(r => r.json()).then(data => BotsOrbit.draw(document.getElementById('orbit'), data));
</script>
```

Call `BotsOrbit.draw()` again with new data whenever you have it. Nothing restarts: some figures leave, others arrive.

## The data

```json
{
  "site": "shop.example",
  "period": "The last five minutes",
  "screenshot": "data/screenshot.svg",
  "figures": [
    {"kind": "visitors", "requests": 23},
    {"kind": "search", "name": "Googlebot", "country": "US", "requests": 12},
    {"kind": "password_guessers", "country": "BR", "requests": 41, "blocked": true}
  ]
}
```

| Field | Meaning |
| --- | --- |
| `site` | Name below the monitor |
| `figures` | One entry per visitor or bot. An empty list shows the empty stage |
| `figures[].kind` | See below |
| `figures[].requests` | Number of requests, 1 when left out |
| `figures[].name`, `country` | Shown when you point at the figure. `country` is a two-letter code |
| `figures[].blocked` | `true`: gets a red cross, and bounces off whatever its kind |
| `figures[].id` | Optional. A figure with the same `id` stays the same figure after an update |
| `period`, `screenshot`, `total` | Optional: a line above the picture, an image on the monitor, the number on the monitor |
| `flags` | Optional: folder with the flags, `flags/` when left out |
| `language`, `texts` | Optional: `"nl"` and `{"Search engines": "Zoekmachines"}` |

**Come in:** `visitors`, `search`, `ai_search`, `ai_user`, `ai_training`, `seo`, `social`, `service`.
**Bounce off:** `password_guessers`, `tool`, `headless`, `imitation`, `library`, `empty`, `other`.

**Privacy:** what you put in the data can be read by everybody who opens the page. Leave IP addresses out, and be careful with the country of people: on a small website that can be one known person.

`flags/` holds only the flags of the example data. Get the others from [flag-icons](https://github.com/lipis/flag-icons).

## Versions and branches

This animation comes from RootPatrol, a security extension for Plesk. The history here was rebuilt from its real versions and has the dates on which they were made. Every version is a tag.

| Branch | What it is |
| --- | --- |
| `main` | 3D with camera, sound and kittens |
| `hamsters` | Good bots squeak like hamsters |
| `beeps` | Good bots beep like a virtual pet |
| `3d-silent` | 3D without sound |
| `classic-2d` | The last 2D version, in SVG |

## Make it cooler

Please do. See [CONTRIBUTING.md](CONTRIBUTING.md). Good ideas can end up in RootPatrol itself.

MIT License. The flags are from flag-icons, also MIT.
