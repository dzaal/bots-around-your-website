# How it works

What happens in the picture, and how the code does it. Everything is in one file, `bots-orbit.js`, and every number below is in `CONFIG` at the top of it.

## What happens

Your website stands in the middle: a screen, with a server behind it.

| Who | Where they come from | What they do |
| --- | --- | --- |
| Visitors | Mostly the front | Stand in front of the screen and look at the website |
| Good bots | Mostly the back | Stand behind the screen, around the server |
| Bad bots | Mostly the right | Hit the outer circle and bounce off |

Good bots do not come to look at the page, they come for what the server gives them. So everybody has their own side, and the good bots are never in the way of the visitors.

Not everybody lands in the right place. Four in ten come down on the wrong side, and walk from there: they waddle and wind their way around the website until they are where they belong. That takes about fifteen seconds.

After 25 to 90 seconds somebody has seen enough and leaves, and another one takes the place.

## The life of a figure

```
visitor or good bot:  SPAWNING > APPROACHING > (WANDERING) > DWELLING > DEPARTING
bad bot:              SPAWNING > APPROACHING > IMPACT > REBOUNDING > FADING
```

- **SPAWNING**: far away and not visible yet. It waits until the way is free
- **APPROACHING**: a bad bot flies in a straight line. The others steer
- **WANDERING**: only for who landed on the wrong side. It chooses the shorter way around, follows a lane of its own, and looks for a free place at the end
- **DWELLING**: it goes slowly to the screen or the server, until it is there or somebody is in front of it
- **DEPARTING**: it leaves on the side where it stands, never through the screen
- **IMPACT**: the frame in which the edge of a bad bot is exactly on the outer circle. The circle lights up there, and a red light burns on the servers

## Nobody touches anybody

There is no path that is worked out beforehand. Every figure looks around, many times a second:

1. **Look ahead.** Who walks sees others up to 80 pixels away, and where they will be a quarter of a second from now. It turns away to the side with the most room
2. **Keep your distance.** Who stands moves a little away from who comes too close. With few figures they stand further apart than with many
3. **Step aside.** Who stands makes room for somebody who walks past
4. **Last check.** Two who would still touch are moved apart before the picture is drawn

The screen, the server and the corner between them count as obstacles too. A grid on the floor makes sure a figure only looks at its neighbours, so 300 figures are no problem.

Bad bots stay outside, so they never meet the others inside. Before one starts, it checks that nobody crosses its line.

When it gets crowded all figures become smaller, down to about half. If there are still too many, the largest group is not drawn completely, and the line above the picture says how many are.

"Do not touch" is about the floor. You look at that floor at an angle, so one figure can still be drawn partly in front of another.

## What visitors wear

When your data has the `country` of a visitor, it wears something well known from there: a beret, a cowboy hat, a woolly hat with a bobble. About forty countries have an outfit, in `ORB_OUTFIT`. All others get their flag on the chest. Everybody stays blue.

Two rules if you add one: clothes and hats only, never a face or a body, and something people there would be happy to wear. The country is that of an address on the internet, so it does not say where somebody is really from.

## From the floor to the screen

The simulation knows a flat floor and nothing else. A camera turns that floor into the picture: a disk of 30 metres, seen from 45 metres away. That is why somebody at the front is twice as large as somebody at the back.

Turning, tilting and zooming only move the camera. Zooming is really going forward, so you end up between the figures.

A figure is a flat drawing that always faces you, like a cardboard cut-out. Its shadow lies on the floor. Everything is drawn from back to front. The screen and the words on the floor are real elements of the page, put into perspective with CSS, so they stay sharp.

## Sound

Twelve short recordings: three for good bots, three for crashes, and six for visitors, three male and three female. One is picked at random, never the same twice in a row, with a small change in pitch. You hear it from the side where it happens, and louder when you are closer. There is no sound before you click or press a key.

## What is real and what is not

One figure is one entry in your data. How many there are, what kind they are and whether they are blocked is real, if your data is. When exactly they arrive, where they walk and how long they stay is chance.

## Reduced motion

If your system asks for less motion, everybody stands in place at once and nothing moves.
