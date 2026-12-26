# Bots around your website

Every visitor and every bot on your website is a small figure. People gather in front of the screen, good bots behind it at the server, whose lights flash when somebody arrives. Who lands on the wrong side waddles around to the right one, and nobody bumps into anybody. Bad bots fly at your website and bounce off with a zap. Zoom in and you walk between them, and hear them.

![The animation](docs/preview.webp)

One file, no dependencies, no build step, nothing is asked from the network.

## How it started

I build server software. This picture began as a question about my own servers: who are all these visitors, and how many of them are people?

**Understand them.** The answer was in the access logs, in thousands of lines nobody reads. So I wrote software that reads them every five minutes, for every website on the server.

**Give them a name.** A search engine is not a password guesser, and an AI crawler is not a customer. Every bot got a category: search, AI, SEO, social media, monitoring, attack tools, fake browsers. Some lie about who they are, so a "Googlebot" has to prove it.

**Follow them in time.** One request says little. A pattern says a lot: who comes back every night, who asks for hundreds of pages that do not exist, who tries one password after another.

**Hunt them.** Once you can recognise the bad ones, you can stop them: show them a human check, or block them on the whole server.

That became the Bot Blocker in RootPatrol. It had charts and tables, and they were right, but you could not *see* what was going on. So I drew it: your website in the middle, the good ones walking in, the bad ones hitting the wall. The first version was flat, with square heads. Then they got faces, a floor to walk on, a camera, and sound. Now the people watch the screen, and the good bots gather around a server with flashing lights.

The hunting stays in RootPatrol. The picture is for everybody.

How it works, from the walking to the camera, is in [HOW-IT-WORKS.md](HOW-IT-WORKS.md).

## Try it

```
git clone https://github.com/dzaal/bots-around-your-website
cd bots-around-your-website
npx serve
```

- `index.html`: the animation with three sets of example data, and a switch that lets the numbers change
- `versions.html`: every version since the first 2D one, side by side with the same data

Click for sound, drag to turn and tilt, click and scroll to move forward, drag with the right button to go higher or lower, double-click to go back. The space bar pauses everything, so you can point at a bot in flight.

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
| `figures[].name`, `country` | Shown when you point at the figure. `country` is a two-letter code; a visitor wears something from there |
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

The history here was rebuilt from its real versions and has the dates on which they were made. Every version is a tag.

| Branch | What it is |
| --- | --- |
| `main` | 3D with camera, sound and a server with lights |
| `hamsters` | Good bots squeak like hamsters |
| `beeps` | Good bots beep like a virtual pet |
| `3d-silent` | 3D without sound |
| `classic-2d` | The last 2D version, in SVG |

## Make it cooler

Please do. See [CONTRIBUTING.md](CONTRIBUTING.md). Good ideas can end up in RootPatrol itself.

## RootPatrol for Plesk

Do you run a Plesk server? Then you can see your own bots in this picture, and do something about them.

- **Bot Blocker**: finds request floods, password guessers, vulnerability scanners, fake search engines and aggressive crawlers. It starts in log-only mode, so nobody is blocked until you say so
- **Malware hunting**: scans files and databases, checks WordPress against the official checksums, and puts findings in quarantine
- **Uptime Monitor**: checks your websites, sends a mail when one goes down, and gives each its own status page
- **Reputation**: shows which security vendors flag a domain, and helps you to get it delisted

[See what RootPatrol does](https://microscience.nl/rootpatrol/) · [Bot Blocker](https://microscience.nl/rootpatrol/bot-blocker/) · [Download for Plesk](https://github.com/dzaal/RootPatrol-for-Plesk/releases/latest)

## License

MIT License. The flags are from flag-icons, also MIT.
