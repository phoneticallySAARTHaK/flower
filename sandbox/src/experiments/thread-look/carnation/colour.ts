/**
 * A façade for the carnation's colours: the petal pattern registry (`patterns/`) and the palette the
 * green parts share. Code that draws petals imports {@link petalColor}; the panel and the URL read
 * {@link PETAL_PATTERNS} for their names and order.
 */
export { PETAL_PATTERNS, petalColor } from './patterns';
export { CALYX_DARK, CALYX_LIGHT, GLAUCOUS, TOOTH_TINT } from './patterns/palette';
