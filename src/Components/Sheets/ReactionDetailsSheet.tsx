import {BottomSheetModal, BottomSheetScrollView} from '@gorhom/bottom-sheet';
import React, {useMemo} from 'react';
import {StyleSheet, View} from 'react-native';
import {Text} from 'react-native-paper';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {ReactionIcon} from '#src/Components/Reactions/ReactionIcon';
import {BottomSheetSnackbarContainer} from '#src/Components/Sheets/BottomSheetSnackbarContainer';
import {UserBylineTag} from '#src/Components/Text/Tags/UserBylineTag';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {useBottomSheetModalPresentation} from '#src/Hooks/UI/useBottomSheetModalPresentation';
import type {ReactionData} from '#src/Structs/ControllerStructs';

const snapPoints = ['50%', '100%'];

interface ReactionDetailsSheetProps {
  reactions: ReactionData[];
  isPresented: boolean;
  onDismiss: () => void;
}

/** Bottom sheet listing the users behind each reaction on a post. */
export const ReactionDetailsSheet = ({reactions, isPresented, onDismiss}: ReactionDetailsSheetProps) => {
  const {theme} = useAppTheme();
  const {commonStyles, styleDefaults} = useStyles();
  const insets = useSafeAreaInsets();
  const {
    sheetRef,
    backdropComponent,
    onDismiss: handleDismiss,
  } = useBottomSheetModalPresentation(isPresented, onDismiss);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        background: {
          backgroundColor: theme.colors.surface,
        },
        handleIndicator: {
          backgroundColor: theme.colors.onSurfaceVariant,
        },
        content: {
          ...commonStyles.paddingHorizontal,
          ...commonStyles.gapSmall,
          paddingBottom: insets.bottom + styleDefaults.marginSize,
        },
        title: {
          ...commonStyles.bold,
          color: theme.colors.onBackground,
          fontSize: 18,
        },
        section: {
          ...commonStyles.flexRow,
          ...commonStyles.gapSmall,
        },
        users: {
          ...commonStyles.flex,
          gap: styleDefaults.marginSize / 4,
        },
      }),
    [commonStyles, insets.bottom, styleDefaults.marginSize, theme.colors],
  );

  return (
    <BottomSheetModal
      ref={sheetRef}
      // Gorhom makes the sheet one accessibility element by default, which hides its rows from screen
      // readers and from UI tests.
      accessible={false}
      index={0}
      snapPoints={snapPoints}
      topInset={insets.top}
      enableDynamicSizing={false}
      enablePanDownToClose={true}
      onDismiss={handleDismiss}
      containerComponent={BottomSheetSnackbarContainer}
      backdropComponent={backdropComponent}
      backgroundStyle={styles.background}
      handleIndicatorStyle={styles.handleIndicator}>
      <BottomSheetScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title} accessibilityRole={'header'}>
          Reactions
        </Text>
        {reactions.map(reaction => (
          <View key={reaction.reaction} style={styles.section}>
            <ReactionIcon reaction={reaction.reaction} size={24} />
            <View style={styles.users}>
              {reaction.users.map(user => (
                <UserBylineTag key={user.userID} user={user} />
              ))}
            </View>
          </View>
        ))}
      </BottomSheetScrollView>
    </BottomSheetModal>
  );
};
