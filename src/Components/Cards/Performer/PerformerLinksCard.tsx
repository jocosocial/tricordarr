import React from 'react';

import {NavigationListItem} from '#src/Components/Lists/Items/NavigationListItem';
import {RowGroup} from '#src/Components/Lists/RowGroup';
import {AppIcons} from '#src/Enums/Icons';
import {useClipboard} from '#src/Hooks/UI/useClipboard';
import {useOpenExternalUrl} from '#src/Hooks/UI/useOpenExternalUrl';
import type {PerformerData} from '#src/Structs/ControllerStructs';

interface PerformerLinksCardProps {
  data: PerformerData;
}

/** The performer's pages elsewhere. A long press copies the address. Nothing when there are none. */
export const PerformerLinksCard = ({data}: PerformerLinksCardProps) => {
  const openUrl = useOpenExternalUrl();
  const {setString} = useClipboard();
  const links = [
    {title: 'Website', icon: AppIcons.webview, url: data.website, testID: 'performerWebsite-button'},
    {title: 'X', icon: AppIcons.twitter, url: data.xURL, testID: 'performerTwitter-button'},
    {title: 'Facebook', icon: AppIcons.facebook, url: data.facebookURL, testID: 'performerFacebook-button'},
    {title: 'Instagram', icon: AppIcons.instagram, url: data.instagramURL, testID: 'performerInstagram-button'},
    {title: 'YouTube', icon: AppIcons.youtube, url: data.youtubeURL, testID: 'performerYoutube-button'},
  ].flatMap(({url, ...link}) => (url ? [{...link, url}] : []));

  if (links.length === 0) {
    return null;
  }

  return (
    <RowGroup title={'Links'}>
      {links.map(({title, icon, url, testID}) => (
        <NavigationListItem
          key={title}
          title={title}
          icon={icon}
          testID={testID}
          onPress={() => openUrl(url)}
          onLongPress={() => setString(url)}
        />
      ))}
    </RowGroup>
  );
};
