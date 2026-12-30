import {ShipCode} from '#src/Enums/ShipCode';

/**
 * Ship name for a ship code.
 */
const getLabel = (code?: ShipCode): string => {
  switch (code) {
    case ShipCode.halEd:
      return 'Eurodam';
    case ShipCode.halKo:
      return 'Koningsdam';
    case ShipCode.halNa:
      return 'Nieuw Amsterdam';
    default:
      return 'Unknown';
  }
};

/**
 * All known ship codes.
 */
const all: ShipCode[] = [ShipCode.halEd, ShipCode.halKo, ShipCode.halNa];

/**
 * The ship code a server sent, or undefined when it sent none that the app knows.
 */
const parse = (value: unknown): ShipCode | undefined => all.find(code => code === value);

/**
 * The lower-case ship code the Holland America Navigator API uses for a ship, or undefined for a ship it does not
 * know (the API serves no ship names, so this is kept by hand).
 */
const getHalNavigatorCode = (code?: ShipCode): string | undefined => {
  switch (code) {
    case ShipCode.halEd:
      return 'eu';
    case ShipCode.halKo:
      return 'ko';
    case ShipCode.halNa:
      return 'na';
    default:
      return undefined;
  }
};

/**
 * Labels, Navigator codes, parsing and the list of known ship codes.
 */
export const ShipCodeHelpers = {
  getLabel,
  getHalNavigatorCode,
  parse,
  all,
} as const;
