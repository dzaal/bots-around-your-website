# Make it cooler

Ideas are welcome, from another sound to a completely different world.

## Ideas to start with

- Faces for the bad bots: the good ones have their own already, in `drawFigure()`
- Other figures: seasons, costumes, pixel art, your own robot
- Another stage: a planet, a castle with a wall, an aquarium
- What happens at a crash: sparks, a shield that lights up, a dent
- Night mode
- Bots that meet, talk or queue
- Better sounds: twelve short recordings, six for visitors and three each for good bots and crashes, are packed as text in `RECORDINGS`
- Labels in `classic-2d` that overlap when there are many kinds

## How

1. Fork, and make a branch for one idea: `idea/aquarium`
2. Change `bots-orbit.js` and look at it with all three example files
3. Run `node tools/check.mjs`
4. Open a pull request with a screenshot or a short video

A completely different look does not have to replace `main`. It can get its own branch.

## Where is what in `bots-orbit.js`

| Part | What it does |
| --- | --- |
| `KINDS` | Name, colour and direction of every kind |
| `CONFIG` | All distances, speeds, sounds and limits in one place. Start here |
| `orbEngine()` | The simulation on the ground. Knows nothing of the screen |
| `orbGeometry()`, `orbEye()`, `orbProject()` | The camera |
| `orbSound()` | `crash()` and `talk()` |
| `orbStage()` | Draws, and handles mouse, touch and keyboard |
| `drawFigure()` | One robot or person as SVG |

`BotsOrbit.stage`, `BotsOrbit.config` and `BotsOrbit.kinds` are there to play with in the console.

## So that it can go back into RootPatrol

- Keep `BotsOrbit.draw(element, data)` and the data format. New fields are fine when they are optional
- One file, no dependencies, no requests to other servers
- Smooth with 300 figures
- Respect "reduce motion", keep it usable with a keyboard and on a phone
- Sound stays soft, starts only after a click and can be switched off
- Only use images, sounds and code that you made or that may be used under the MIT License

By opening a pull request you agree that your work is published under the MIT License.
