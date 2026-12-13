/** The single rewrite table: shared by `+native-intent` (external URLs) and the in-app link opener (Q6). */
export const rewriteLink = (input: string): string => {
  let path = input;
  // A full URL -> its path + query. For a universal link (https) the host is dropped; for the custom scheme
  // `tricordarr://forum/x` the "host" is really the first path segment (a gotcha), so it stays.
  const m = path.match(/^([a-z][a-z0-9+.-]*):\/\/([^/?#]*)([^]*)$/i);
  if (m) {
    path = /^https?$/i.test(m[1]) ? m[3] || '/' : `/${m[2]}${m[3]}`;
  }
  // An account prefix like /u/<name>/... (stand-in for the app's account-scoped links)
  path = path.replace(/^\/account\/[^/]+(?=\/)/, '');
  // Aliases: /fez -> /lfg, /twarrt style renames.
  path = path.replace(/^\/fez(?=\/|$)/, '/lfg');
  path = path.replace(/^\/seamail\/forum(?=\/)/, '/forum');
  return path;
};
