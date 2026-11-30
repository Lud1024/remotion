import type {SceneSpec} from '../timing';

/**
 * Every scene is a pure function of these props (no hooks, no clocks, no randomness), so it
 * can be rendered frame by frame in Studio, in a render worker or in a Node test.
 */
export interface SceneProps {
  /** Unique prefix for SVG ids: two scenes coexist during a transition. */
  uid: string;
  /** Absolute episode frame. */
  f: number;
  scene: SceneSpec;
  W: number;
  H: number;
  vertical: boolean;
}
