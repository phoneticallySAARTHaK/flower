/**
 * Puts a bouquet together: the carnations' surfaces, one look's marks, the shared edge strands and the Backdrop.
 * This is the one build path; the panel, the bar, the keys and the bench all go through it.
 */
import { AdditiveBlending, type Blending, Group, type Mesh, NormalBlending } from 'three/webgpu';
import { backdropLines, makeBackdrop } from './backdrop';
import { carnationSurfaces } from './carnation/bloom';
import { measure } from './surface';
import { makeStrands, strandKind, strandLines, strandQuads } from './strands';
import { uSway } from './sway';
import { type Common, type Look, type LookSettings, MAX_PRIMITIVES } from './look';
import { type V3, fmt } from './math';
import { seededRandom } from '../../experiment';

export interface Built {
  group: Group;
  /** The HUD line. Takes the settings again so a live change (size, blending) shows at once. */
  describe(common: Common, settings: LookSettings): string;
  /** Applies what needs no rebuild: the look's live settings, sway and the strands' blending. */
  applyLive(common: Common, settings: LookSettings): void;
  dispose(): void;
}

/** Rough primitive count, to refuse a look that would be too big to generate. */
export function primitives(look: Look, settings: LookSettings, common: Common): number {
  const marks = look.primitives({ marks: common.blooms * common.marksPerBloom, pixelRatio: common.pixelRatio }, settings);
  return marks + common.blooms * common.strandsPerBloom;
}

export function tooBig(look: Look, settings: LookSettings, common: Common): boolean {
  return primitives(look, settings, common) > MAX_PRIMITIVES;
}

export function buildBouquet(look: Look, settings: LookSettings, common: Common): Built {
  const random = seededRandom(7);
  const surfaces = carnationSurfaces(common.flower, common.blooms).map(measure);
  const samples: V3[] = [];
  let i = 0;
  const marks = look.build(
    {
      surfaces,
      marks: common.blooms * common.marksPerBloom,
      pixelRatio: common.pixelRatio,
      random,
      keepSample: (pos) => {
        if (i++ % 14 === 0) samples.push([pos[0], pos[1], pos[2]]);
      },
      samples,
    },
    settings,
  );

  const group = new Group();
  group.add(marks.object);
  const strands = makeStrands(surfaces, common.blooms * common.strandsPerBloom, random);
  const strandObject =
    look.strands === 'tapered' ? strandQuads(strands, common.additive) : strandLines(strands, common.additive);
  group.add(strandObject);
  const backdrop = makeBackdrop(samples, common.backdropPerBloom * common.blooms, random);
  group.add(backdropLines(backdrop));
  uSway.value = common.sway ? 1 : 0;

  return {
    group,
    describe(cur, s) {
      return (
        `${look.name}: ${marks.info(s)}, ${fmt(strands.count)} strands (${strandKind(look.strands)}` +
        `${cur.additive ? ', additive' : ''}), ${fmt(backdrop.count)} backdrop lines`
      );
    },
    applyLive(cur, s) {
      marks.applyLive?.(s);
      uSway.value = cur.sway ? 1 : 0;
      const material = (strandObject as Mesh).material as { blending: Blending; needsUpdate: boolean };
      const blending = cur.additive ? AdditiveBlending : NormalBlending;
      if (material.blending !== blending) {
        material.blending = blending;
        material.needsUpdate = true; // the blend mode is part of the compiled pipeline
      }
    },
    dispose() {
      group.traverse((o) => {
        const m = o as Mesh;
        m.geometry?.dispose();
        (m.material as { dispose?: () => void } | undefined)?.dispose?.();
      });
      marks.dispose?.();
    },
  };
}
