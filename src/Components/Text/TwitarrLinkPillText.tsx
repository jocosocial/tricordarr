import React from 'react';

import {LinkPillText} from '#src/Components/Text/LinkPillText';
import {useLinkTitle} from '#src/Hooks/UI/useLinkTitle';

interface TwitarrLinkPillTextProps {
  url: string;
  icon: string;
  fallbackLabel: string;
}

/**
 * The pill shown for a Twitarr link in post text. Labelled with the target's title when the query cache
 * already knows it, otherwise with the generic label for that kind of link.
 */
export const TwitarrLinkPillText = ({url, icon, fallbackLabel}: TwitarrLinkPillTextProps) => {
  const title = useLinkTitle(url);
  return <LinkPillText icon={icon} label={title ?? fallbackLabel} />;
};
