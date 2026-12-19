import {useCallback} from 'react';
import {StyleSheet} from 'react-native';

import {AppIcon} from '#src/Components/Icons/AppIcon';
import {BaseListItem} from '#src/Components/Lists/BaseListItem';
import {useStyles} from '#src/Context/Contexts/StyleContext';

interface PreRegistrationListItemProps {
  title: string;
  iconName?: string;
  onPress: () => void;
}

export const PreRegistrationListItem = (props: PreRegistrationListItemProps) => {
  const {commonStyles} = useStyles();

  const styles = StyleSheet.create({
    title: {
      ...commonStyles.bold,
      ...commonStyles.onTwitarrButton,
    },
    item: {
      // backgroundColor: 'pink',
      ...commonStyles.paddingVerticalZero,
    },
  });

  const getIcon = useCallback(() => {
    if (props.iconName) {
      return <AppIcon icon={props.iconName} color={commonStyles.onTwitarrButton.color} />;
    }
    return undefined;
  }, [props.iconName, commonStyles.onTwitarrButton.color]);

  return (
    <BaseListItem
      style={styles.item}
      title={props.title}
      titleStyle={styles.title}
      left={getIcon}
      onPress={props.onPress}
    />
  );
};
