/**
 * The flowers the bottom bar steps through, each modelled on one of the reference photos
 * (reference/local/carnations/). A variant is a starting point: the Carnation panel still changes it,
 * and the URL keeps only what differs from it. A new variant is a file next to this one plus one line
 * in `VARIANTS`; append it, so the bar's order stays stable.
 */
import { dustyRoseVariant } from './dusty-rose';
import { gardenVariant } from './garden';
import { nightOpenVariant } from './night-open';
import { nightRimVariant } from './night-rim';
import { oddRedVariant } from './odd-red';
import { orangeVariant } from './orange';
import { picoteeVariant } from './picotee';
import { redVariant } from './red';
import { whiteRedVariant } from './white-red';
import type { Variant } from './type';

export type { Variant } from './type';
export { type Light, LIGHT_PARAMS, LIGHT_RANGES } from './light';

export const VARIANTS: Variant[] = [
  redVariant,
  whiteRedVariant,
  orangeVariant,
  oddRedVariant,
  picoteeVariant,
  dustyRoseVariant,
  gardenVariant,
  nightRimVariant,
  nightOpenVariant,
];

export const DEFAULT_VARIANT = VARIANTS[0].key;

export function variantOf(key: string): Variant {
  return VARIANTS.find((v) => v.key === key) ?? VARIANTS[0];
}
