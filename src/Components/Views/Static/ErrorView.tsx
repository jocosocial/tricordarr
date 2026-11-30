import React, {useMemo} from 'react';
import {StyleSheet, View} from 'react-native';
import {Text} from 'react-native-paper';

import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {AppIcon} from '#src/Components/Icons/AppIcon';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {AppIcons} from '#src/Enums/Icons';

interface ErrorViewProps {
  refreshing: boolean;
  onRefresh: () => void;
  /** Replaces the default "Something went wrong" text. */
  message?: string;
  /** When given, shows a Retry button that calls it; disabled while `refreshing`. */
  onRetry?: () => void;
}

/**
 * Full-screen error state for a screen that has no data to show. Pull-to-refresh retries, and an
 * optional Retry button does the same for users who do not discover the gesture.
 */
export const ErrorView = (props: ErrorViewProps) => {
  const {commonStyles} = useStyles();
  const styles = useMemo(
    () =>
      StyleSheet.create({
        outerContainer: {
          ...commonStyles.flex,
          ...commonStyles.justifyCenter,
          ...commonStyles.alignItemsCenter,
        },
        innerContainer: {
          ...commonStyles.justifyCenter,
          ...commonStyles.alignItemsCenter,
        },
        contentContainer: {
          ...commonStyles.marginVerticalSmall,
        },
      }),
    [commonStyles],
  );
  return (
    <AppView>
      <ScrollingContentView
        isStack={true}
        refreshControl={<AppRefreshControl refreshing={props.refreshing} onRefresh={props.onRefresh} />}>
        <View style={styles.outerContainer}>
          <View style={styles.innerContainer}>
            <View style={styles.contentContainer}>
              <AppIcon icon={AppIcons.error} size={150} />
            </View>
            <View style={styles.contentContainer}>
              <Text>{props.message ?? 'Something went wrong'}</Text>
            </View>
            {props.onRetry && (
              <View style={styles.contentContainer}>
                <PrimaryActionButton
                  buttonText={'Retry'}
                  onPress={props.onRetry}
                  disabled={props.refreshing}
                  isLoading={props.refreshing}
                  testID={'error-view-retry-button'}
                />
              </View>
            )}
          </View>
        </View>
      </ScrollingContentView>
    </AppView>
  );
};
