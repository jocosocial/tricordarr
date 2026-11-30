import React, {useCallback} from 'react';
import {Menu} from 'react-native-paper';

import {useConfig} from '#src/Context/Contexts/ConfigContext';
import {AppIcons} from '#src/Enums/Icons';
import {useClipboard} from '#src/Hooks/UI/useClipboard';
import {useOpenExternalUrl} from '#src/Hooks/UI/useOpenExternalUrl';

interface OpenInSchedMenuItemProps {
  closeMenu: () => void;
  eventUid: string;
}

export const OpenInSchedMenuItem = (props: OpenInSchedMenuItemProps) => {
  const {appConfig} = useConfig();
  const openUrl = useOpenExternalUrl('Unable to open Sched in your browser.');
  const {setString} = useClipboard();

  const schedUrl = `${appConfig.schedBaseUrl}/event/${props.eventUid}`;

  const handlePress = useCallback(() => {
    props.closeMenu();
    openUrl(schedUrl);
  }, [openUrl, props, schedUrl]);

  const handleLongPress = useCallback(() => {
    setString(schedUrl);
  }, [schedUrl, setString]);

  if (!appConfig.schedBaseUrl) {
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
