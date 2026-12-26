import React, {memo} from 'react';
import {StyleSheet, View} from 'react-native';
import {Card, Text} from 'react-native-paper';

import {AppIcon} from '#src/Components/Icons/AppIcon';
import {APIImage} from '#src/Components/Images/APIImage';
import {ScheduleItemHighlightView} from '#src/Components/Views/Schedule/ScheduleItemHighlightView';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {AppIcons} from '#src/Enums/Icons';
import type {PerformerHeaderData} from '#src/Structs/ControllerStructs';

interface PerformerHeaderCardProps {
  header: PerformerHeaderData;
  /** Called with this card's header when tapped. Should be a stable reference (the card is memoized). */
  onPress: (header: PerformerHeaderData) => void;
  /** The performer is open in the pane beside the grid, so the card is marked. */
  isOpen?: boolean;
}

/**
 * Name and photo card for a performer. A performer without a photo shows a user icon placeholder so the card
 * stays the same size as one with a photo. What a tap does is up to the caller.
 */
const PerformerHeaderCardInternal = ({header, onPress, isOpen = false}: PerformerHeaderCardProps) => {
  const {commonStyles} = useStyles();
  const {theme} = useAppTheme();

  const styles = StyleSheet.create({
    cardContent: {
      ...commonStyles.flexColumn,
      ...commonStyles.alignItemsCenter,
      ...commonStyles.justifyCenter,
    },
    image: {
      width: 120,
      height: 120,
      ...commonStyles.roundedBorder,
    },
    placeholder: {
      width: 120,
      height: 120,
      ...commonStyles.roundedBorder,
      ...commonStyles.alignItemsCenter,
      ...commonStyles.justifyCenter,
      backgroundColor: theme.colors.surfaceVariant,
    },
    body: {
      ...commonStyles.flex,
      ...commonStyles.flexColumn,
    },
    title: {
      ...commonStyles.bold,
      ...commonStyles.paddingBottomSmall,
      textAlign: 'center',
      alignSelf: 'stretch',
    },
  });

  return (
    <View>
      <Card onPress={() => onPress(header)}>
        <Card.Content style={styles.cardContent}>
          <Text style={styles.title}>{header.name}</Text>
          {header.photo ? (
            <APIImage
              style={styles.image}
              path={header.photo}
              mode={'image'}
              disableTouch={true}
              staticSize={'thumb'}
            />
          ) : (
            <View style={styles.placeholder}>
              <AppIcon icon={AppIcons.user} size={64} color={theme.colors.onSurfaceVariant} />
            </View>
          )}
        </Card.Content>
      </Card>
      {isOpen && <ScheduleItemHighlightView variant={'open'} />}
    </View>
  );
};

export const PerformerHeaderCard = memo(PerformerHeaderCardInternal);
