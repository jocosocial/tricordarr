/**
 * Ship codes used by the map-extractor tool and served by Swiftarr at
 * /public/ship/<code>/. A server names its ship with `spec.shipCode` in its
 * tricordarr.json, and only a code listed here is accepted.
 */
export enum ShipCode {
  halEd = 'hal-ed',
  halKo = 'hal-ko',
  halNa = 'hal-na',
}
