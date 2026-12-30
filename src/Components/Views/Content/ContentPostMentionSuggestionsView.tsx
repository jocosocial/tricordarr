import React, {type FC, useEffect, useMemo, useRef, useState} from 'react';
import {
  Dimensions,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Pressable,
  ScrollView,
  type ScrollViewInstance,
  StyleSheet,
  View,
} from 'react-native';
import type {SuggestionsProvidedProps} from 'react-native-controlled-mentions';
import {ActivityIndicator} from 'react-native-paper';

import {AppIcon} from '#src/Components/Icons/AppIcon';
import {AvatarImage} from '#src/Components/Images/AvatarImage';
import {UserBylineTag} from '#src/Components/Text/Tags/UserBylineTag';
import {MenuScrollIndicator} from '#src/Components/Views/MenuScrollIndicator';
import {useScrollLock} from '#src/Context/Contexts/ScrollLockContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {useUserHeader} from '#src/Context/Contexts/UserHeaderContext';
import {AppIcons} from '#src/Enums/Icons';
import {UserMatchSort} from '#src/Enums/UserMatchSort';
import {filterMentionCandidates} from '#src/Libraries/Users/MentionCandidates';
import {useUserFavoritesQuery} from '#src/Queries/Users/UserFavoriteQueries';
import {useUserMatchQuery} from '#src/Queries/Users/UsersQueries';
import type {UserHeader} from '#src/Structs/ControllerStructs';

/**
 * The tallest the suggestion list gets. Bounded so that ContentPostForm's own 300pt container always
 * keeps the composer row (input and submit button) on screen; without a cap, a long result list pushes
 * the composer out of the form's ScrollView. The fraction keeps small devices usable. A form that puts
 * the list below an input can use this as its keyboard clearance, so the whole list stays visible.
 */
export const getMentionSuggestionsMaxHeight = (): number => Math.min(180, Dimensions.get('window').height * 0.25);

interface ContentPostMentionSuggestionsProps {
  /** The list sits below its input rather than above, so the best matches are listed first. */
  below?: boolean;
  /**
   * The only accounts to offer, such as a chat's participants. They are matched on this device, so the list
   * works offline. When unset, every user is searched on the server.
   */
  candidates?: UserHeader[];
}

/**
 * Suggestion list shown while typing @mentions in a content post.
 * Each match displays the user's avatar beside their byline.
 *
 * Server search results are rendered exactly as the server returns them, other than being reversed (see
 * below). The endpoint matches on all names (username, display name, real name), so do not
 * re-filter on username here: that drops the display-name matches, which are usually the
 * favorites that sort=favorites just promoted. Selecting a suggestion inserts the username
 * regardless of which name matched.
 *
 * By default this list renders *above* the text input, so the server's favorites-first order
 * would put the best matches farthest from where the user is typing (and off the top of the
 * list once it scrolls). The order is reversed and the list opens scrolled to the end, putting
 * the favorites nearest the input. With `below` the list sits under the input instead, so the
 * server's order is kept and the list opens scrolled to the start, which puts the favorites
 * nearest the input again.
 */
export const ContentPostMentionSuggestionsView: FC<SuggestionsProvidedProps & ContentPostMentionSuggestionsProps> = ({
  keyword,
  onSelect,
  below = false,
  candidates,
}) => {
  const {data: matches, isFetching: isSearching} = useUserMatchQuery({
    searchQuery: keyword || '',
    sort: UserMatchSort.favorites,
    options: candidates ? {enabled: false} : undefined,
  });
  const isFetching = !candidates && isSearching;
  const {commonStyles} = useStyles();
  const {theme} = useAppTheme();
  // Queried once for the whole list rather than per row; the cached favorites list is what
  // marks the stars, the same way MessageView marks a favorited post author.
  const {data: favorites} = useUserFavoritesQuery();
  const {contains} = useUserHeader();
  const scrollViewRef = useRef<ScrollViewInstance>(null);
  const [contentHeight, setContentHeight] = useState(0);
  const [scrollY, setScrollY] = useState(0);
  const [isAtBottom, setIsAtBottom] = useState(!below);
  const {lockScroll, unlockScroll, canLock} = useScrollLock();
  const unlockTimerRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  const maxHeight = getMentionSuggestionsMaxHeight();

  const data = useMemo(
    () => (candidates ? filterMentionCandidates(candidates, keyword || '', favorites) : matches),
    [candidates, keyword, favorites, matches],
  );

  // reverse() on a copy: the array may belong to the React Query cache.
  const orderedData = useMemo(() => {
    if (!data) {
      return [];
    }
    return below ? data : [...data].reverse();
  }, [data, below]);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        // Anchors the absolutely-positioned scroll indicators. The background is explicit so
        // the indicators (which sit on top of the rows) can be given a matching one.
        container: {
          position: 'relative',
          maxHeight: maxHeight,
          ...commonStyles.background,
        },
        scrollView: {
          maxHeight: maxHeight,
        },
        pressable: {
          ...commonStyles.flexRow,
          ...commonStyles.alignItemsCenter,
          padding: 12,
        },
        byline: {
          ...commonStyles.marginLeftSmall,
          ...commonStyles.flex,
        },
        favoriteIcon: {
          ...commonStyles.flex0,
        },
        loading: {
          ...commonStyles.marginVertical,
        },
      }),
    [commonStyles, maxHeight],
  );

  // Indicators appear only while the list is resting at one end, matching AppMenu. Since this
  // list opens scrolled to the end, the "more above" indicator is the one visible on open.
  const isScrollable = contentHeight > maxHeight;
  const isAtTop = scrollY < 10;
  const showTopIndicator = isScrollable && isAtBottom && !isAtTop;
  const showBottomIndicator = isScrollable && isAtTop && !isAtBottom;

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const {contentOffset, contentSize, layoutMeasurement} = event.nativeEvent;
    const maxScrollY = contentSize.height - layoutMeasurement.height;
    setScrollY(contentOffset.y);
    setIsAtBottom(contentOffset.y >= maxScrollY - 5);
  };

  /**
   * Pins the list to the end nearest the input whenever the results change (its end when above the
   * input, its start when below), so the favorites are what the user sees. The indicator state is set
   * here rather than left to the onScroll this triggers, so it is correct even if the programmatic
   * scroll reports nothing.
   */
  const handleContentSizeChange = (_width: number, height: number) => {
    setContentHeight(height);
    if (below) {
      scrollViewRef.current?.scrollTo({y: 0, animated: false});
      setScrollY(0);
      setIsAtBottom(false);
      return;
    }
    scrollViewRef.current?.scrollToEnd({animated: false});
    setScrollY(Math.max(0, height - maxHeight));
    setIsAtBottom(true);
  };

  const scrollToBottom = () => {
    scrollViewRef.current?.scrollToEnd({animated: false});
  };

  const scrollToTop = () => {
    scrollViewRef.current?.scrollTo({y: 0, animated: false});
  };

  /**
   * A drag that starts in the list stays in the list: the enclosing scroll view is locked from the
   * touch down until the touch ends, or until the list stops flinging if it was flicked.
   */
  const handleTouchStart = () => {
    clearTimeout(unlockTimerRef.current);
    lockScroll();
  };

  const handleTouchRelease = () => {
    // Give a flick the chance to announce itself before the enclosing scroll view is freed.
    unlockTimerRef.current = setTimeout(unlockScroll, 150);
  };

  const handleMomentumScrollBegin = () => clearTimeout(unlockTimerRef.current);

  const showingList = keyword != null && !isFetching;

  // The list can disappear in the middle of a touch (a suggestion was picked, or the results are
  // reloading), and then no touch end will arrive, so the enclosing scroll view is freed here.
  useEffect(() => {
    if (!showingList) {
      clearTimeout(unlockTimerRef.current);
      unlockScroll();
    }
  }, [showingList, unlockScroll]);

  useEffect(
    () => () => {
      clearTimeout(unlockTimerRef.current);
      unlockScroll();
    },
    [unlockScroll],
  );

  if (keyword == null) {
    return null;
  }

  if (isFetching) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        ref={scrollViewRef}
        style={styles.scrollView}
        // 'always' matches the enclosing ContentPostForm: a suggestion must be tappable
        // while the keyboard is up, which is the only time this list is visible.
        keyboardShouldPersistTaps={'always'}
        // Android needs this to scroll a ScrollView nested in ContentPostForm's ScrollView. Inside a
        // lockable scroll view the lock keeps the drag instead, and nested scrolling would undo that
        // by handing the end of the drag to the scroll view around the list.
        nestedScrollEnabled={!canLock}
        bounces={false}
        onScroll={handleScroll}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchRelease}
        onTouchCancel={handleTouchRelease}
        onMomentumScrollBegin={handleMomentumScrollBegin}
        onMomentumScrollEnd={unlockScroll}
        scrollEventThrottle={16}
        onContentSizeChange={handleContentSizeChange}
        scrollsToTop={false}>
        {orderedData.map(one => (
          <Pressable
            key={one.userID}
            onPress={() => onSelect({id: one.userID, name: one.username})}
            style={styles.pressable}>
            <AvatarImage userHeader={one} small />
            <View style={styles.byline}>
              <UserBylineTag user={one} />
            </View>
            {contains(favorites, one) && (
              <View style={styles.favoriteIcon}>
                <AppIcon icon={AppIcons.favorite} color={theme.colors.twitarrYellow} />
              </View>
            )}
          </Pressable>
        ))}
      </ScrollView>
      <MenuScrollIndicator
        visible={showTopIndicator}
        onPress={scrollToTop}
        direction={'up'}
        backgroundStyle={commonStyles.background}
      />
      <MenuScrollIndicator
        visible={showBottomIndicator}
        onPress={scrollToBottom}
        direction={'down'}
        backgroundStyle={commonStyles.background}
      />
    </View>
  );
};
