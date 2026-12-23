import React, {useEffect} from 'react';
import {StyleSheet, View} from 'react-native';
import {Button} from 'react-native-paper';

import {useSelection} from '#src/Context/Contexts/SelectionContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {SelectionActions} from '#src/Context/Reducers/SelectionReducer';
import {AppIcons} from '#src/Enums/Icons';
import {createLogger} from '#src/Libraries/Logger';
import {useIsShown} from '#src/Navigation/Split/useIsShown';
import type {SegmentedButtonType} from '#src/Types';
import type {Selectable} from '#src/Types/Selectable';

const logger = createLogger('SelectionButtons.tsx');

interface SelectionButtonsProps {
  items?: Selectable[];
}

export const SelectionButtons = ({items = []}: SelectionButtonsProps) => {
  const {commonStyles} = useStyles();
  const {theme} = useAppTheme();
  // Shown, not focused: in a split view the list's own selection must survive a chat open beside it.
  const isFocused = useIsShown();
  const {dispatchSelectedItems, setEnableSelection, selectedItems} = useSelection();

  const styles = StyleSheet.create({
    container: {
      ...commonStyles.paddingHorizontal,
      ...commonStyles.surfaceVariant,
      ...commonStyles.flexRow,
      ...commonStyles.justifyCenter,
      ...commonStyles.minHeightLarge,
      ...commonStyles.alignItemsCenter,
      minHeight: 56,
    },
  });

  const buttons: SegmentedButtonType[] = [
    {
      value: 'all',
      label: 'All',
      icon: AppIcons.selectAll,
    },
    {
      value: 'inverse',
      label: 'Inverse',
      icon: AppIcons.selectInverse,
    },
    {
      value: 'none',
      label: 'None',
      icon: AppIcons.selectNone,
    },
    {
      value: 'cancel',
      label: 'Cancel',
      icon: AppIcons.cancel,
    },
  ];

  const onValueChange = (value: string) => {
    switch (value) {
      case 'none':
        dispatchSelectedItems({
          type: SelectionActions.clear,
        });
        break;
      case 'all':
        dispatchSelectedItems({
          type: SelectionActions.set,
          items: items,
        });
        break;
      case 'inverse':
        const inverted = items.filter(allItem => !selectedItems.some(selectedItem => selectedItem.id === allItem.id));
        dispatchSelectedItems({
          type: SelectionActions.set,
          items: inverted,
        });
        break;
      case 'cancel':
        dispatchSelectedItems({
          type: SelectionActions.clear,
        });
        setEnableSelection(false);
        break;
    }
  };

  useEffect(() => {
    if (!isFocused) {
      logger.debug('Focus has been lost, clearing selection.');
      dispatchSelectedItems({
        type: SelectionActions.clear,
      });
      setEnableSelection(false);
    }
  }, [dispatchSelectedItems, isFocused, setEnableSelection]);

  return (
    <View style={styles.container}>
      {buttons.map((button, index) => (
        <Button
          key={index}
          testID={`selection${button.label}-button`}
          icon={button.icon}
          mode={'text'}
          style={button.style}
          textColor={theme.colors.onBackground}
          onPress={() => onValueChange(button.value)}>
          {button.label}
        </Button>
      ))}
    </View>
  );
};
