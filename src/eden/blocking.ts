/**
 * Staging shared by picture and sound. Walk plans are expressed in stride cycles, so the
 * footfall frames are identical in both formats and the mix can place each step exactly.
 */
import type {WalkPlan} from '../shared/characters/gait';

export interface Markers {
  [name: string]: number;
}

export function namingWalks(M: Markers): Record<'sheep' | 'deer' | 'lion' | 'elephant' | 'fox', WalkPlan> {
  return {
    sheep: {from: M.llevo - 6, to: M.llevo + 70, strides: 4},
    deer: {from: M.llevo + 4, to: M.animalesCampo + 56, strides: 4},
    lion: {from: M.llevo + 16, to: M.aves + 34, strides: 4},
    fox: {from: M.animalesCampo - 8, to: M.aves + 22, strides: 5},
    elephant: {from: M.llevo - 10, to: M.nombre - 4, strides: 3},
  };
}

export function namingHops(M: Markers) {
  return [
    {from: M.animalesCampo + 6, length: 15},
    {from: M.animalesCampo + 28, length: 15},
    {from: M.animalesCampo + 50, length: 15},
    {from: M.nombre + 40, length: 14},
  ];
}

/** Landing frames of the birds that arrive at «las aves del cielo». */
export const birdLandings = (M: Markers) => [M.aves + 22, M.aves + 34, M.aves + 49];

/** Golden naming rings, one animal after another, from the word «nombre». */
export const namingRings = (M: Markers) => [M.nombre - 2, M.nombre + 8, M.nombre + 18];

/** Digging strokes of the work scene (the frame where the hands bite into the soil). */
export function digStrokes(M: Markers) {
  const out: number[] = [];
  for (let f = M.responsabilidad + 24; f <= M.guardar - 6; f += 13) out.push(f);
  return out;
}

/** Slow steps of the couple in the sunset walk. */
export const coupleWalk = (M: Markers): WalkPlan => ({from: M.unaSola - 112, to: M.desnudos + 18, strides: 4});
