/** The size of a card in the account switcher's row. */
export interface AccountCardSize {
  /** Width of the card. */
  width: number;
  /** Width and height of the picture on it. */
  picture: number;
}

/** Space between the cards. */
export const ACCOUNT_CARD_GAP = 12;

/** Phones get a smaller card, so that part of a third one shows and the row reads as scrollable. */
export const getAccountCardSize = (isCompact: boolean): AccountCardSize =>
  isCompact ? {width: 124, picture: 88} : {width: 168, picture: 120};

/**
 * How far to scroll the row of cards for the card at `index` to sit in the middle, or as close to it as the ends of the
 * row allow. 0 when every card fits.
 *
 * @param padding Space before the first card and after the last.
 */
export const getAccountRowOffset = ({
  index,
  count,
  cardWidth,
  viewportWidth,
  padding,
  gap = ACCOUNT_CARD_GAP,
}: {
  index: number;
  count: number;
  cardWidth: number;
  viewportWidth: number;
  padding: number;
  gap?: number;
}): number => {
  const contentWidth = padding * 2 + cardWidth * count + gap * Math.max(0, count - 1);
  const maxOffset = Math.max(0, contentWidth - viewportWidth);
  const cardCenter = padding + (cardWidth + gap) * Math.max(0, index) + cardWidth / 2;
  return Math.min(maxOffset, Math.max(0, cardCenter - viewportWidth / 2));
};
