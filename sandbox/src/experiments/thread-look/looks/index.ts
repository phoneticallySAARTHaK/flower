/**
 * The registry: every look the page offers, in the order the switcher bar and the arrow keys step through.
 * Adding a look is one new file in this folder plus one line here.
 */
import type { Look } from '../look';
import dots from './dots';
import mesh from './mesh';
import stitches from './stitches';

export const LOOKS: Look[] = [dots, stitches, mesh];

/** The look shown when the URL doesn't name one. */
export const DEFAULT_LOOK = 'stitches';
