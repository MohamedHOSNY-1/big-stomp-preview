// What the app around the game does. In the browser there is no app, so nothing happens; stage 2 shows the ad here.
export const shell = {
  /** The ad moment after a won level, behind the closed curtain. The next level waits for it.
   *  It must always end, also without an ad: whoever shows ads owns the time limit. If it fails, the game goes on. */
  between: async (level) => {},
};
