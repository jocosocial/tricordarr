import {
  getDeckPlanMaxWidth,
  getDeckRooms,
  getDeckTitle,
  getTargetScrollFraction,
  guessRegion,
  resolveTarget,
} from '#src/Libraries/ShipIndex';
import type {ShipDeck, ShipIndex, ShipLabel} from '#src/Structs/ShipStructs';

jest.mock('#src/Libraries/Logger', () => ({
  createLogger: () => ({debug: jest.fn(), info: jest.fn(), warn: jest.fn(), error: jest.fn()}),
}));

const deck = (fields: Partial<ShipDeck>): ShipDeck =>
  ({number: 2, name: null, roomStart: null, roomEnd: null, ...fields}) as unknown as ShipDeck;

describe('getDeckTitle', () => {
  it('names a deck with and without a name', () => {
    expect(getDeckTitle(deck({name: 'Lower Promenade'}))).toBe('Deck 2 - Lower Promenade');
    expect(getDeckTitle(deck({}))).toBe('Deck 2');
  });
});

describe('getDeckRooms', () => {
  it('gives the stateroom range only for a deck with staterooms', () => {
    expect(getDeckRooms(deck({roomStart: 4001, roomEnd: 4199}))).toBe('Staterooms 4001 - 4199');
    expect(getDeckRooms(deck({}))).toBeUndefined();
  });
});

describe('getDeckPlanMaxWidth', () => {
  const chromeHeight = 160;

  it('lets a portrait plan fill the width, or the cap', () => {
    expect(getDeckPlanMaxWidth({aspectRatio: 0.4, viewportHeight: 800, chromeHeight})).toBeUndefined();
    expect(getDeckPlanMaxWidth({aspectRatio: 0.4, viewportHeight: 800, chromeHeight, widthCap: 608})).toBe(608);
  });

  it('holds a landscape plan to what fits the height', () => {
    expect(getDeckPlanMaxWidth({aspectRatio: 2, viewportHeight: 400, chromeHeight})).toBe(480);
    expect(getDeckPlanMaxWidth({aspectRatio: 2, viewportHeight: 400, chromeHeight, widthCap: 300})).toBe(300);
    expect(getDeckPlanMaxWidth({aspectRatio: 2, viewportHeight: 400, chromeHeight, widthCap: 608})).toBe(480);
  });

  it('uses only the width cap before the viewport is measured or without a ratio', () => {
    expect(getDeckPlanMaxWidth({aspectRatio: 2, viewportHeight: 0, chromeHeight, widthCap: 608})).toBe(608);
    expect(getDeckPlanMaxWidth({aspectRatio: undefined, viewportHeight: 800, chromeHeight})).toBeUndefined();
  });

  it('never gives a negative width', () => {
    expect(getDeckPlanMaxWidth({aspectRatio: 2, viewportHeight: 100, chromeHeight})).toBe(0);
  });
});

describe('guessRegion', () => {
  it('reads the region after the room name', () => {
    expect(guessRegion('Lido Pool Area, Deck 9, Midship')).toBe('midship');
    expect(guessRegion('Hudson Room, Deck 3, Forward')).toBe('forward');
    expect(guessRegion('Lido Market, Deck 9, Aft')).toBe('aft');
  });

  it('ignores the room name and locations without a region', () => {
    expect(guessRegion('Aft Lounge, Deck 6')).toBeUndefined();
    expect(guessRegion('Whole Ship')).toBeUndefined();
  });
});

describe('getTargetScrollFraction', () => {
  const regions = {forward: [0.05, 0.35], midship: [0.35, 0.66], aft: [0.66, 0.97]};
  const planDeck = deck({regions} as Partial<ShipDeck>);
  const label = (y: number) => ({y}) as ShipLabel;

  it('goes to the highest label, then the region', () => {
    expect(getTargetScrollFraction({deckNumber: 2, labels: [label(0.5), label(0.4)]}, planDeck)).toBe(0.4);
    expect(getTargetScrollFraction({deckNumber: 2, region: 'midship', labels: []}, planDeck)).toBe(0.35);
  });

  it('gives nothing for a target that names only a deck', () => {
    expect(getTargetScrollFraction({deckNumber: 2, labels: []}, planDeck)).toBeUndefined();
  });
});

describe('resolveTarget', () => {
  const regions = {forward: [0.05, 0.35], midship: [0.35, 0.66], aft: [0.66, 0.97]};
  const index = {
    ship: 'na',
    decks: [deck({number: 9, regions, labels: []} as Partial<ShipDeck>)],
  } as unknown as ShipIndex;

  it('keeps the region of a location that names no venue on the map', () => {
    expect(resolveTarget(index, {location: 'Lido Pool Area, Deck 9, Midship'})).toEqual({
      deckNumber: 9,
      region: 'midship',
      labels: [],
    });
  });
});
