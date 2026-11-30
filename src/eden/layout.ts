/**
 * Per-format art direction for the points that both the scenery and the narrator need:
 * the robot looks and points at exactly what is drawn there.
 */
export function layout(W: number, H: number) {
  const vertical = H > W;
  return vertical
    ? {
        vertical,
        hook: {life: {x: W * 0.285, y: H * 0.505, s: 0.84}, knowledge: {x: W * 0.725, y: H * 0.505, s: 0.84}, horizon: H * 0.43},
        trees: {life: {x: W * 0.285, y: H * 0.515, s: 0.82}, knowledge: {x: W * 0.725, y: H * 0.515, s: 0.82}, horizon: H * 0.43},
        robot: {
          hook: {x: W * 0.5, y: H * 0.705, s: 0.74},
          trees: {x: W * 0.5, y: H * 0.705, s: 0.74},
          solo: {x: W * 0.25, y: H * 0.707, s: 0.66},
          epilogue: {x: W * 0.21, y: H * 0.708, s: 0.6},
          teaser: {x: W * 0.24, y: H * 0.707, s: 0.64},
        },
        teaserTree: {x: W * 0.55, y: H * 0.605, s: 1.32},
        recap: {x: W * 0.16, y: H * 0.238, w: W * 0.68, gap: H * 0.067},
      }
    : {
        vertical,
        hook: {life: {x: W * 0.545, y: H * 0.79, s: 1.1}, knowledge: {x: W * 0.825, y: H * 0.79, s: 1.1}, horizon: H * 0.62},
        trees: {life: {x: W * 0.505, y: H * 0.755, s: 1.04}, knowledge: {x: W * 0.8, y: H * 0.755, s: 1.04}, horizon: H * 0.57},
        robot: {
          hook: {x: W * 0.19, y: H * 0.795, s: 0.92},
          trees: {x: W * 0.175, y: H * 0.795, s: 0.9},
          solo: {x: W * 0.17, y: H * 0.795, s: 0.88},
          epilogue: {x: W * 0.17, y: H * 0.795, s: 0.88},
          teaser: {x: W * 0.17, y: H * 0.795, s: 0.88},
        },
        teaserTree: {x: W * 0.64, y: H * 0.855, s: 1.42},
        recap: {x: W * 0.66, y: H * 0.13, w: W * 0.285, gap: H * 0.118},
      };
}
export type Layout = ReturnType<typeof layout>;
