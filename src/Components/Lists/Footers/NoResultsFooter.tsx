import React from 'react';
import {StyleSheet, View} from 'react-native';
import {Divider, Text} from 'react-native-paper';

import {FlexCenteredContentView} from '#src/Components/Views/Content/FlexCenteredContentView';
import {useStyles} from '#src/Context/Contexts/StyleContext';

interface NoResultsFooterProps {
  /** What to say when the list is empty. Defaults to "No Results". */
  text?: string;
}

/**
 * Footer shown under an empty list.
 */
export const NoResultsFooter = ({text = 'No Results'}: NoResultsFooterProps) => {
  const {commonStyles} = useStyles();

  const styles = StyleSheet.create({
    innerContainer: {
      ...commonStyles.paddingHorizontal,
      ...commonStyles.overscroll,
    },
    outerContainer: {
      ...commonStyles.paddingTop,
    },
  });

  return (
    <View style={styles.outerContainer}>
      <Divider bold={true} />
      <View style={styles.innerContainer}>
        <FlexCenteredContentView>
          <Text variant={'labelMedium'}>{text}</Text>
        </FlexCenteredContentView>
      </View>
    </View>
  );
};
