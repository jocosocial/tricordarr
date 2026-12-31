import {ShipCode} from '#src/Enums/ShipCode';
import {ShipCodeHelpers} from '#src/Helpers/Enums/ShipCodeHelpers';
import {
  getHalMenuSearchUrl,
  getMenuFileKind,
  getMenuFileMimeType,
  getMenuPdfFileName,
  getMenuPdfPath,
  getMenuPdfUrl,
  groupMenusByVenue,
} from '#src/Libraries/Dining/HalMenus';
import {SwiftarrClientConfigSchema} from '#src/Structs/ControllerStructs';
import type {HalMenu} from '#src/Structs/HalNavigatorStructs';

const BASE = 'https://menus.example.com/anchor/api';

const menu = (overrides: Partial<HalMenu> & {pathRef?: string; ref?: string | null} = {}): HalMenu => {
  const {pathRef = 'content/main/dining/MAIN', ref = 'ref0', ...rest} = overrides;
  return {
    id: 'id',
    name: 'Dining Room - Dinner',
    data: {meal: 'dinner', restaurant: {pathRef}, menu: ref === null ? null : {ref}},
    files: {ref0: {path: 'content/na/menu/id/abc_menu.pdf', mimeType: 'application/pdf'}},
    references: {[pathRef]: {name: 'Dining Room'}},
    ...rest,
  };
};

describe('getHalMenuSearchUrl', () => {
  it('asks for one ship with files and venues hydrated, with no double slash', () => {
    expect(getHalMenuSearchUrl(`${BASE}/`, 'na')).toBe(
      'https://menus.example.com/anchor/api/search?r=na&t=menu&hydrate=true',
    );
  });
});

describe('getMenuPdfUrl', () => {
  it('joins the base and the file path and asks for inline display', () => {
    expect(getMenuPdfUrl(BASE, menu())).toBe(
      'https://menus.example.com/anchor/api/content/na/menu/id/abc_menu.pdf?download=inline',
    );
  });

  it('is undefined when the menu has no PDF reference', () => {
    expect(getMenuPdfUrl(BASE, menu({ref: null}))).toBeUndefined();
  });

  it('is undefined when the reference points at no file', () => {
    expect(getMenuPdfUrl(BASE, menu({ref: 'ref9'}))).toBeUndefined();
    expect(getMenuPdfUrl(BASE, menu({files: undefined}))).toBeUndefined();
  });
});

describe('getMenuPdfPath and getMenuPdfFileName', () => {
  it('give the file path and its hashed last segment', () => {
    expect(getMenuPdfPath(menu())).toBe('content/na/menu/id/abc_menu.pdf');
    expect(getMenuPdfFileName(menu())).toBe('abc_menu.pdf');
  });

  it('are undefined without a PDF', () => {
    expect(getMenuPdfPath(menu({ref: null}))).toBeUndefined();
    expect(getMenuPdfFileName(menu({ref: 'ref9'}))).toBeUndefined();
  });
});

describe('getMenuFileKind', () => {
  const withFile = (mimeType: string | undefined, path = 'content/eu/menu/id/hash_sign.jpg'): HalMenu =>
    menu({files: {ref0: {path, mimeType}}});

  it.each([
    ['application/pdf', 'pdf'],
    ['image/jpeg', 'image'],
    ['image/png', 'image'],
    ['image/tiff', 'other'],
    ['image/svg+xml', 'other'],
    ['application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'other'],
  ])('treats %s as %s', (mimeType, kind) => {
    expect(getMenuFileKind(withFile(mimeType))).toBe(kind);
    expect(getMenuFileMimeType(withFile(mimeType))).toBe(mimeType);
  });

  it('guesses from the file name when the API leaves the type out', () => {
    expect(getMenuFileMimeType(withFile(undefined, 'content/na/menu/id/hash_menu.pdf'))).toBe('application/pdf');
    expect(getMenuFileKind(withFile(undefined, 'content/eu/menu/id/hash_sign.jpg'))).toBe('image');
  });

  it('is other without a file', () => {
    expect(getMenuFileKind(menu({ref: null}))).toBe('other');
    expect(getMenuFileMimeType(menu({ref: null}))).toBeUndefined();
  });
});

describe('groupMenusByVenue', () => {
  it('groups by venue, sorts venues by name and menus by name', () => {
    const grouped = groupMenusByVenue([
      menu({id: '1', name: 'B Menu', pathRef: 'content/main/dining/MAIN'}),
      menu({
        id: '2',
        name: 'Sushi',
        pathRef: 'content/main/dining/Morimoto',
        references: {'content/main/dining/Morimoto': {name: 'Morimoto by Sea'}},
      }),
      menu({id: '3', name: 'A Menu', pathRef: 'content/main/dining/MAIN'}),
    ]);
    expect(grouped.map(venue => venue.name)).toEqual(['Dining Room', 'Morimoto by Sea']);
    expect(grouped[0]?.menus.map(m => m.name)).toEqual(['A Menu', 'B Menu']);
  });

  it('keys a venue by the last segment of its path', () => {
    const grouped = groupMenusByVenue([menu({pathRef: 'content/main/dining/Pinnacle-Grill', references: undefined})]);
    expect(grouped[0]?.key).toBe('Pinnacle-Grill');
  });

  it('falls back to the last path segment when the venue was not hydrated', () => {
    const grouped = groupMenusByVenue([menu({pathRef: 'content/main/dining/Pinnacle-Grill', references: undefined})]);
    expect(grouped[0]?.name).toBe('Pinnacle-Grill');
  });

  it('is empty for no menus', () => {
    expect(groupMenusByVenue([])).toEqual([]);
  });
});

describe('getHalNavigatorCode', () => {
  it('maps the known ships to their Navigator codes', () => {
    expect(ShipCodeHelpers.getHalNavigatorCode(ShipCode.halNa)).toBe('na');
    expect(ShipCodeHelpers.getHalNavigatorCode(ShipCode.halKo)).toBe('ko');
    expect(ShipCodeHelpers.getHalNavigatorCode(ShipCode.halEd)).toBe('eu');
  });

  it('is undefined for no ship', () => {
    expect(ShipCodeHelpers.getHalNavigatorCode(undefined)).toBeUndefined();
  });

  it('accepts only a ship code the app knows from a server', () => {
    expect(ShipCodeHelpers.parse('hal-ko')).toBe(ShipCode.halKo);
    for (const value of ['hal-eu', 'eu', 'HAL-ED', '', 7, null, undefined]) {
      expect(ShipCodeHelpers.parse(value)).toBeUndefined();
    }
  });
});

describe('SwiftarrClientConfigSchema', () => {
  const config = (spec: object) => ({
    apiVersion: 'v1',
    kind: 'SwiftarrClientConfig',
    metadata: {name: 'tricordarr'},
    spec: {latestVersion: '2027.0.4', ...spec},
  });

  it('keeps the ship code', () => {
    expect(SwiftarrClientConfigSchema.parse(config({shipCode: 'hal-ko'})).spec.shipCode).toBe('hal-ko');
  });

  it('does not reject the document, and so dining menus, over a missing or bad ship code', () => {
    for (const spec of [{}, {shipCode: 'hal-zz'}, {shipCode: 7}, {shipCode: null}]) {
      expect(SwiftarrClientConfigSchema.safeParse(config(spec)).success).toBe(true);
    }
  });
});
