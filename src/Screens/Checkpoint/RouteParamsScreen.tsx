import type {PropsWithChildren} from 'react';

import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import {useRouteParams} from '#src/Hooks/UI/useRouteParams';
import type {RouteParamsSchema} from '#src/Libraries/Navigation/RouteParams';
import {joinUrl} from '#src/Libraries/UrlParser';
import {SiteUIScreenBase} from '#src/Screens/SiteUI/SiteUIScreenBase';

interface Props extends PropsWithChildren {
  schema: RouteParamsSchema;
  /** The site UI page for this screen, opened when the route's params are unusable. */
  urlPath: string;
}

/**
 * Wrapper for screens that take route params. Renders its children when the params match `schema`; otherwise (a
 * link like `/forum/notauuid`, which a router without path patterns hands to the screen) shows the web UI page for the
 * same URL, as the linking config does today for an ID that is not a UUID.
 */
export const RouteParamsScreen = ({schema, urlPath, children}: Props) => {
  const result = useRouteParams(schema);
  const {serverUrl} = useSwiftarrQueryClient();

  if (!result.valid) {
    return <SiteUIScreenBase initialUrl={joinUrl(serverUrl, urlPath)} />;
  }
  return children;
};
