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
 * Labels and the list of known ship codes.
 */
export const ShipCodeHelpers = {
  getLabel,
  all,
} as const;
