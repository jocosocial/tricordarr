import {getAccountCardSize, getAccountRowOffset} from '#src/Libraries/Layout/AccountCards';

const row = {cardWidth: 100, gap: 10, padding: 20};

describe('account switcher row', () => {
  it('uses a smaller card on phones', () => {
    expect(getAccountCardSize(true).width).toBeLessThan(getAccountCardSize(false).width);
  });

  it('does not scroll when every card fits', () => {
    expect(getAccountRowOffset({...row, index: 2, count: 3, viewportWidth: 800})).toBe(0);
  });

  it('stays at the start for the first card', () => {
    expect(getAccountRowOffset({...row, index: 0, count: 8, viewportWidth: 390})).toBe(0);
  });

  it('puts a card from the middle of the row in the middle of the sheet', () => {
    // The fourth card spans 350 to 450, so its center is 400.
    expect(getAccountRowOffset({...row, index: 3, count: 8, viewportWidth: 390})).toBe(400 - 195);
  });

  it('stops at the end for the last card', () => {
    // 20 + 8 * 100 + 7 * 10 + 20 = 910 wide.
    expect(getAccountRowOffset({...row, index: 7, count: 8, viewportWidth: 390})).toBe(910 - 390);
  });

  it('stays at the start when no card is current', () => {
    expect(getAccountRowOffset({...row, index: -1, count: 8, viewportWidth: 390})).toBe(0);
  });
});
