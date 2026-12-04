import React from 'react';
import {IconButton} from 'react-native-paper';
import type {IconSource} from 'react-native-paper/lib/typescript/components/Icon';

import {useClipboard} from '#src/Hooks/UI/useClipboard';
import {useOpenExternalUrl} from '#src/Hooks/UI/useOpenExternalUrl';

interface LinkIconButtonProps {
  icon: IconSource;
  link?: string;
  testID: string;
}

export const LinkIconButton = (props: LinkIconButtonProps) => {
  const openUrl = useOpenExternalUrl();
  const {setString} = useClipboard();

  if (!props.link) {
    return <></>;
  }

  return (
    <IconButton
      testID={props.testID}
      icon={props.icon}
      onPress={() => openUrl(props.link as string)}
      onLongPress={() => setString(props.link as string)}
    />
  );
};
