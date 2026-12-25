import React, {type ReactNode, useMemo} from 'react';
import {StyleSheet, View} from 'react-native';
import {Text} from 'react-native-paper';

import {UserAboutCard} from '#src/Components/Cards/UserProfile/UserAboutCard';
import {UserProfileCard} from '#src/Components/Cards/UserProfile/UserProfileCard';
import {UserBylineTag} from '#src/Components/Text/Tags/UserBylineTag';
import {ColumnsView} from '#src/Components/Views/Content/ColumnsView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {UserProfileAvatar} from '#src/Components/Views/UserProfileAvatar';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {usePageSpace} from '#src/Hooks/Layout/usePageSpace';
import type {SetRefreshing} from '#src/Hooks/List/useRefresh';
import type {ProfilePublicData} from '#src/Structs/ControllerStructs';

interface UserProfileViewProps {
  user: ProfilePublicData;
  setRefreshing: SetRefreshing;
  /** The viewer's private note about the user. */
  note?: ReactNode;
  /** Links to what the user has posted. */
  contentLinks?: ReactNode;
}

/**
 * Public profile body: status message, avatar, byline, about, and profile fields. Screen chrome (mute/block, FABs) stays
 * with the caller, which also supplies the note and content links if its viewer gets them, since this decides where they
 * go. The message always spans the top. Where there is room, who the user is goes in a side column beside their fields.
 */
export const UserProfileView = ({user, setRefreshing, note, contentLinks}: UserProfileViewProps) => {
  const {commonStyles, styleDefaults} = useStyles();
  const {theme} = useAppTheme();
  const {pageSpace, onLayout} = usePageSpace();

  const styles = useMemo(
    () =>
      StyleSheet.create({
        message: {
          ...commonStyles.roundedBorderCard,
          ...commonStyles.marginHorizontalSmall,
          marginTop: styleDefaults.marginSize / 2,
          paddingHorizontal: styleDefaults.marginSize,
          paddingVertical: styleDefaults.marginSize / 2,
          backgroundColor: theme.colors.surfaceVariant,
        },
        messageText: {
          ...commonStyles.textCenter,
          color: theme.colors.onSurfaceVariant,
        },
        listContentCenter: {
          ...commonStyles.flexRow,
          ...commonStyles.justifyCenter,
        },
        titleText: {
          ...commonStyles.textCenter,
        },
      }),
    [commonStyles, styleDefaults.marginSize, theme.colors],
  );

  // Each piece sits in a plain View: PaddedContentView is flex: 1, which spreads its siblings apart when the
  // side column is stretched alongside the taller cards column.
  const identity = (
    <>
      <View>
        <PaddedContentView padTop={true} style={styles.listContentCenter}>
          <UserProfileAvatar user={user} setRefreshing={setRefreshing} />
        </PaddedContentView>
      </View>
      <View>
        <PaddedContentView>
          <UserBylineTag
            user={user.header}
            includePronoun={false}
            variant={'headlineMedium'}
            style={styles.titleText}
          />
        </PaddedContentView>
      </View>
    </>
  );

  const about = user.about && <UserAboutCard user={user} />;
  const fields = <UserProfileCard user={user} columns={pageSpace === 'roomy' ? 2 : 1} />;

  const sideColumn = (
    <>
      {identity}
      {about}
      {contentLinks}
    </>
  );
  const mainColumn = (
    <>
      {note}
      {fields}
    </>
  );

  return (
    <View onLayout={onLayout}>
      {user.message && (
        <View style={styles.message}>
          <Text selectable={true} style={styles.messageText}>
            {user.message}
          </Text>
        </View>
      )}
      {pageSpace === 'single' ? (
        <>
          {identity}
          {note}
          {about}
          {fields}
          {contentLinks}
        </>
      ) : (
        <ColumnsView preset={'sidebar'} columns={[sideColumn, mainColumn]} />
      )}
    </View>
  );
};
