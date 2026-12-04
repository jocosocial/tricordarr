import React, {useCallback} from 'react';
import {Menu} from 'react-native-paper';

import {AppIcons} from '#src/Enums/Icons';
import {useServerProfile} from '#src/Hooks/Server/useServerProfile';
import {useClipboard} from '#src/Hooks/UI/useClipboard';
import {useOpenExternalUrl} from '#src/Hooks/UI/useOpenExternalUrl';

interface OpenInSchedMenuItemProps {
  closeMenu: () => void;
  eventUid: string;
}

export const OpenInSchedMenuItem = (props: OpenInSchedMenuItemProps) => {
  const serverProfile = useServerProfile();
  const openUrl = useOpenExternalUrl('Unable to open Sched in your browser.');
  const {setString} = useClipboard();

  const schedUrl = `${serverProfile.schedBaseUrl}/event/${props.eventUid}`;

  const handlePress = useCallback(() => {
    props.closeMenu();
    openUrl(schedUrl);
  }, [openUrl, props, schedUrl]);

  const handleLongPress = useCallback(() => {
    setString(schedUrl);
  }, [schedUrl, setString]);

  if (!serverProfile.schedBaseUrl) {
    return null;
  }

  return (
    <Menu.Item
      title={'Open in Sched'}
      leadingIcon={AppIcons.schedOpen}
      onPress={handlePress}
      onLongPress={handleLongPress}
    />
  );
};
