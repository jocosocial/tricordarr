import React from 'react';
import {StyleSheet, View} from 'react-native';
import {IconButton} from 'react-native-paper';

import {AppIcons} from '#src/Enums/Icons';

interface DismissibleCardProps {
  children: React.ReactNode;
  /** False leaves the card without an X. */
  canDismiss: boolean;
  onDismiss: () => void;
  testID: string;
  iconColor?: string;
}

const styles = StyleSheet.create({
  button: {
    position: 'absolute',
    top: 0,
    right: 0,
  },
});

/**
 * Wraps a Today card that has no title row of its own and lays an X over its upper right corner.
 */
export const DismissibleCard = ({children, canDismiss, onDismiss, testID, iconColor}: DismissibleCardProps) => (
  <View>
    {children}
    {canDismiss && (
      <View style={styles.button}>
        <IconButton icon={AppIcons.dismissCard} iconColor={iconColor} onPress={onDismiss} testID={testID} />
      </View>
    )}
  </View>
);
