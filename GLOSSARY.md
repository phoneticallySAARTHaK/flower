# flower

Procedural flowers in an embroidered-thread look, starting with carnations. The look comes from an existing coded lily bouquet, the Original.

## The work

**Original**:
The coded Stargazer-lily bouquet shown in the source screencast. It's where the thread look came from: a reference, not a target to match.
_Avoid_: the video, the reference, the demo

## The bouquet

**Bouquet**:
The whole composed piece: blooms, buds and leaves on stems that meet at one root.
_Avoid_: scene, flower (for the whole piece)

**Bloom**:
One flower head placed in a bouquet, given by a centre, a facing direction, a size, and a state (open, wilting, or bud).
_Avoid_: flower, head

**Root**:
The single point where every stem in a bouquet meets.
_Avoid_: base, origin

**Thread look**:
The embroidered appearance every Look aims for: fibrous fuzzy edges, speckled markings and fine strands.
_Avoid_: fur, glow, particle effect

## Swappable modules

**Species**:
Everything that makes a bouquet a lily rather than a carnation: its bloom, bud, wilting variant, leaf shape, stem character, and palette.
_Avoid_: flower type, plant, variety

**Arrangement**:
Where each bloom, bud and leaf sits in a bouquet, and where its root is.
_Avoid_: layout, composition, scene

**Renderer**:
The module that draws a bouquet on screen in the chosen Look.
_Avoid_: shader, stitch style, engine

**Look**:
One swappable way the Renderer draws a bouquet's surfaces. There are three: **Dots** (small square marks scattered over each petal), **Stitches** (short strips laid along each petal; the default) and **Solid mesh** (each petal as one smooth surface with the markings painted on). Each look is its own module, and the Control panel switches between them while the bouquet runs.
_Avoid_: variant, style, technique

**Backdrop**:
The faint grey threads strung horizontally behind the bouquet, between points on its surfaces that sit at the same height.
_Avoid_: connections, background lines, CONN

**Motion**:
How the bouquet sways and turns over time.
_Avoid_: animation, physics

**Soundtrack**:
Optional background music that plays alongside the bouquet. It doesn't react to the bouquet or drive it.
_Avoid_: audio, music module

## Around the modules

**Control panel**:
The in-page panel for changing settings while the bouquet runs. It has one section per swappable module, and each module brings its own section.
_Avoid_: GUI, settings menu, debug panel

**Petal toolkit**:
Shared building blocks for species whose blooms are petals arranged around a centre (lily, carnation, tulip, rose, daisy). Species of any other shape bring their own generator.
_Avoid_: generic flower, base species
