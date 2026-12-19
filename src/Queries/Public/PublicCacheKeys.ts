/** Endpoint of the Code of Conduct, served as Markdown. */
export const PUBLIC_CODE_OF_CONDUCT_ENDPOINT = '/public/codeofconduct.md';

/** Endpoint of the Twitarr help text, served as Markdown. */
export const PUBLIC_HELP_TEXT_ENDPOINT = '/public/twitarrhelptext.md';

/** Endpoint of the FAQ, served as Markdown. */
export const PUBLIC_FAQ_ENDPOINT = '/public/faq.md';

/** Endpoint of a ship's `ship.json` index. */
export const getPublicShipIndexEndpoint = (shipCode: string): string => `/public/ship/${shipCode}/ship.json`;
