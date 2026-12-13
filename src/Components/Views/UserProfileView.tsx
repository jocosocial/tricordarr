import React, {useCallback, useMemo, useState} from 'react';
import {type LayoutChangeEvent, StyleSheet, View} from 'react-native';
import {Text} from 'react-native-paper';

import {UserAboutCard} from '#src/Components/Cards/UserProfile/UserAboutCard';
import {UserProfileCard} from '#src/Components/Cards/UserProfile/UserProfileCard';
import {UserBylineTag} from '#src/Components/Text/Tags/UserBylineTag';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {UserProfileAvatar} from '#src/Components/Views/UserProfileAvatar';
import {useFormFactor} from '#src/Context/Contexts/FormFactorContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import type {SetRefreshing} from '#src/Hooks/List/useRefresh';
import {PROFILE_SIDE_COLUMN_WIDTH, shouldSplitProfileColumns} from '#src/Libraries/Layout/ProfileColumns';
import type {ProfilePublicData} from '#src/Structs/ControllerStructs';

interface UserProfileViewProps {
  user: ProfilePublicData;
  setRefreshing: SetRefreshing;
}

/**
 * Public profile body: status message, avatar, byline, profile fields, and about. Screen chrome (notes, content links,
 * mute/block, FABs) stays with the caller. Where there is room it puts the avatar and byline in a side column beside
 * the cards (shouldSplitProfileColumns).
 */
export const UserProfileView = ({user, setRefreshing}: UserProfileViewProps) => {
  const {commonStyles} = useStyles();
  const {isTabletLayout} = useFormFactor();
  // Measured rather than derived from the window so this follows whatever column the screen gives it.
  const [containerWidth, setContainerWidth] = useState(0);
  const handleLayout = useCallback((event: LayoutChangeEvent) => {
    setContainerWidth(event.nativeEvent.layout.width);
  }, []);
  const twoColumn = shouldSplitProfileColumns({isTabletLayout, containerWidth});

  const styles = useMemo(
    () =>
      StyleSheet.create({
        listContentCenter: {
          ...commonStyles.flexRow,
          ...commonStyles.justifyCenter,
        },
        titleText: {
          ...commonStyles.textCenter,
        },
        columns: {
          ...commonStyles.flexRow,
          ...commonStyles.alignItemsStart,
        },
        sideColumn: {
          width: PROFILE_SIDE_COLUMN_WIDTH,
          flexShrink: 0,
        },
        mainColumn: {
          ...commonStyles.flex,
        },
      }),
    [commonStyles],
  );

  // Each piece sits in a plain View: PaddedContentView is flex: 1, which spreads its siblings apart when the
  // side column is stretched alongside the taller cards column.
  const identity = (
    <>
      {user.message && (
        <View>
          <PaddedContentView padTop={true} padBottom={false} style={styles.listContentCenter}>
            <Text selectable={true}>{user.message}</Text>
          </PaddedContentView>
        </View>
      )}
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

  const cards = (
    <>
      <PaddedContentView padTop={twoColumn}>
        <UserProfileCard user={user} />
      </PaddedContentView>
      {user.about && (
        <PaddedContentView>
          <UserAboutCard user={user} />
        </PaddedContentView>
      )}
    </>
  );

  return (
    <View onLayout={handleLayout}>
      {twoColumn ? (
        <View style={styles.columns}>
          <View style={styles.sideColumn}>{identity}</View>
          <View style={styles.mainColumn}>{cards}</View>
        </View>
      ) : (
        <>
          {identity}
          {cards}
        </>
      )}
    </View>
  );
};
