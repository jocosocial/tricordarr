export interface ViewRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Whether any part of a view shows through everything that clips it. A view with no size isn't
 * showing. A clip that couldn't be measured is ignored rather than hiding what is inside it.
 */
export const isRectInView = (target: ViewRect | undefined, clips: (ViewRect | undefined)[]): boolean => {
  if (!target || !(target.width > 0) || !(target.height > 0)) {
    return false;
  }
  return clips.every(
    clip =>
      !clip ||
      !(clip.width > 0) ||
      (target.x < clip.x + clip.width &&
        target.x + target.width > clip.x &&
        target.y < clip.y + clip.height &&
        target.y + target.height > clip.y),
  );
};
