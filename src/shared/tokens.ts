/** SHALÓM series identity. Scenes extend these colours but never replace the brand anchors. */
export const BRAND = {
  deepBlue: '#07101c',
  leaf: '#244c3e',
  gold: '#f4c66f',
  ivory: '#fff5dd',
  black: '#000000',
} as const;

export const FONT = 'Bahnschrift, "DIN Alternate", "Roboto Condensed", Arial, sans-serif';
export const FONT_SIGNATURE = '"Arial Black", Arial, sans-serif';

/** Safe areas. Vertical keeps clear of the interface drawn by Reels, Shorts and TikTok. */
export const safeArea = (width: number, height: number) =>
  height > width
    ? {side: width * 0.085, top: height * 0.095, captionBottom: height * 0.175}
    : {side: width * 0.06, top: height * 0.075, captionBottom: height * 0.065};
