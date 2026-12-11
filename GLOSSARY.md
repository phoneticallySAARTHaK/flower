# flower

Realistic carnation bouquets made entirely in code, pictured as Stills that should pass for photographs. The work began as an embroidered-thread look taken from an existing coded lily bouquet, the Original.

## The work

**Original**:
The coded Stargazer-lily bouquet shown in the source screencast. It's where the thread look came from: a reference, not a target to match.
_Avoid_: the video, the reference, the demo

## The bouquet

**Bouquet**:
The whole composed piece: blooms, filler, buds and leaves on stems that meet at one root.
_Avoid_: scene, flower (for the whole piece)

**Bloom**:
One main flower head (a carnation) placed in a bouquet, given by a centre, a facing direction, a size, and a state (open, wilting, or bud).
_Avoid_: flower, head

**Filler**:
The small secondary flowers around a bouquet's blooms, such as the purple asters.
_Avoid_: accent flowers, daisies

**Cone**:
The paper cone a bouquet sits in.
_Avoid_: wrap, sleeve, wrapper

**Root**:
The single point where every stem in a bouquet meets.
_Avoid_: base, origin

**Variant**:
A bouquet preset modelled on one reference photo, such as Odd-red or Orange: its blooms, colours and arrangement.
_Avoid_: look, style, theme

**Thread look**:
The embroidered appearance the Dots and Stitches Looks aim for: fibrous fuzzy edges, speckled markings and fine strands.
_Avoid_: fur, glow, particle effect

## Pictures

**Still**:
The finished picture of a bouquet, made slowly by simulating light, from a fixed camera.
_Avoid_: final render, screenshot, hero shot

**Preview**:
The fast live view of a bouquet, used while adjusting settings. It approximates the Still.
_Avoid_: real-time render, sandbox view

**Blind test**:
The realism pass test: shuffled pairs of crops, one from a Still and one from a real photo. A Still passes when the judge can't reliably tell which is real.
_Avoid_: A/B test, Turing test

## Swappable modules

**Species**:
Everything that makes a carnation a carnation rather than an aster: its bloom, bud, wilting variant, leaf shape, stem character, and palette.
_Avoid_: flower type, plant, variety

**Arrangement**:
Where each bloom, filler, bud and leaf sits in a bouquet, and where its root is.
_Avoid_: layout, composition, scene

**Renderer**:
What turns a bouquet into a picture: drawn live in a Look for the Preview, or by simulating light for a Still.
_Avoid_: shader, stitch style, engine

**Look**:
One swappable way the Preview draws a bouquet's surfaces. There are three: **Dots** (small square marks scattered over each petal), **Stitches** (short strips laid along each petal) and **Solid mesh** (each petal as one smooth surface with the markings painted on). Each look is its own module, and the Control panel switches between them while the bouquet runs.
_Avoid_: variant, style, technique

**Backdrop**:
The faint grey threads strung horizontally behind the bouquet, between points on its surfaces that sit at the same height.
_Avoid_: connections, background lines, CONN

**Motion**:
How the bouquet sways and turns over time.
_Avoid_: animation, physics

## Around the modules

**Control panel**:
The in-page panel for changing settings while the bouquet runs. It has one section per swappable module, and each module brings its own section.
_Avoid_: GUI, settings menu, debug panel

**Petal toolkit**:
Shared building blocks for species whose blooms are petals arranged around a centre (carnation, aster, tulip, rose, daisy). Species of any other shape bring their own generator.
_Avoid_: generic flower, base species
