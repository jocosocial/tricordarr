import React from 'react';
import {Linking} from 'react-native';
import {IconButton} from 'react-native-paper';
import {IconSource} from 'react-native-paper/lib/typescript/components/Icon';

import {useClipboard} from '#src/Hooks/UI/useClipboard';

interface LinkIconButtonProps {
  icon: IconSource;
  link?: string;
  testID: string;
}

export const LinkIconButton = (props: LinkIconButtonProps) => {
  const {setString} = useClipboard();

  if (!props.link) {
    return <></>;
  }

  return (
    <IconButton
      testID={props.testID}
      icon={props.icon}
      onPress={() => Linking.openURL(props.link as string)}
      onLongPress={() => setString(props.link as string)}
    />
  );
};
