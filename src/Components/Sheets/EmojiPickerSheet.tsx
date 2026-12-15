import {BottomSheetFlatList, BottomSheetModal, BottomSheetTextInput} from '@gorhom/bottom-sheet';
import React, {memo, useCallback, useEffect, useMemo, useState} from 'react';
import {type LayoutChangeEvent, type ListRenderItem, StyleSheet, TouchableOpacity, View} from 'react-native';
import {Text} from 'react-native-paper';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {AppIcon} from '#src/Components/Icons/AppIcon';
import {ReactionIcon} from '#src/Components/Reactions/ReactionIcon';
import {BottomSheetSnackbarContainer} from '#src/Components/Sheets/BottomSheetSnackbarContainer';
import {MeasuredBottomSheetContent} from '#src/Components/Sheets/MeasuredBottomSheetContent';
import {useEmojiCatalog} from '#src/Context/Contexts/EmojiCatalogContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {AppIcons} from '#src/Enums/Icons';
import {useBottomSheetModalPresentation} from '#src/Hooks/UI/useBottomSheetModalPresentation';
import {createLogger} from '#src/Libraries/Logger';
import {
  loadUnicodeEmojiGroups,
  toSearchWords,
  type UnicodeEmojiGroup,
  unicodeEmojiMatches,
} from '#src/Libraries/Reactions/UnicodeEmoji';

const logger = createLogger('EmojiPickerSheet.tsx');

/** Width and height of one emoji's touch target. */
const CELL_SIZE = 44;
/** Size the emoji is drawn at inside its cell. */
const EMOJI_SIZE = 30;
const snapPoints = ['60%', '100%'];

/** Quick picks shown first. Named so each gets a stable testID; emoji are not valid testID stems. */
const COMMON_REACTIONS = [
  {reaction: '👍', label: 'thumbs up'},
  {reaction: '❤️', label: 'red heart'},
  {reaction: '😆', label: 'grinning squinting face'},
  {reaction: '😂', label: 'face with tears of joy'},
  {reaction: '🎉', label: 'party popper'},
  {reaction: '👀', label: 'eyes'},
  {reaction: '✅', label: 'check mark button'},
];

/** One choice in the picker. */
interface PickerItem {
  reaction: string;
  /** Read by screen readers and used for the testID. */
  label: string;
}

/** A row of the list: a section title, or up to a row's worth of emoji. */
type PickerRow = {key: string; title: string} | {key: string; items: PickerItem[]};

/** `party popper` becomes `PartyPopper`, the camelCase stem docs/Testing.md asks for. */
const toTestIDStem = (label: string) =>
  label
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean)
    .map(part => part[0].toUpperCase() + part.slice(1))
    .join('');

/** Lays titled sections out as list rows of `columns` emoji each. */
const toRows = (sections: Array<{title: string; items: PickerItem[]}>, columns: number): PickerRow[] =>
  sections.flatMap(section => {
    if (section.items.length === 0) {
      return [];
    }
    const rows: PickerRow[] = [{key: `title-${section.title}`, title: section.title}];
    for (let start = 0; start < section.items.length; start += columns) {
      rows.push({key: `${section.title}-${start}`, items: section.items.slice(start, start + columns)});
    }
    return rows;
  });

interface EmojiCellProps {
  item: PickerItem;
  held: boolean;
  onPress: (reaction: string) => void;
}

/** One emoji in the picker. Highlighted when the user already holds it, since choosing it removes it. */
const EmojiCell = memo(({item, held, onPress}: EmojiCellProps) => {
  const {theme} = useAppTheme();
  const {commonStyles} = useStyles();
  const styles = useMemo(
    () =>
      StyleSheet.create({
        cell: {
          ...commonStyles.alignItemsCenter,
          ...commonStyles.justifyCenter,
          ...commonStyles.roundedBorderLarge,
          width: CELL_SIZE,
          height: CELL_SIZE,
        },
        heldCell: {
          ...commonStyles.alignItemsCenter,
          ...commonStyles.justifyCenter,
          ...commonStyles.roundedBorderLarge,
          width: CELL_SIZE,
          height: CELL_SIZE,
          backgroundColor: theme.colors.secondaryContainer,
        },
      }),
    [commonStyles, theme.colors.secondaryContainer],
  );
  return (
    <TouchableOpacity
      testID={`reactionPicker${toTestIDStem(item.label)}-button`}
      accessibilityRole={'button'}
      accessibilityLabel={`${held ? 'Remove' : 'React with'} ${item.label}`}
      accessibilityState={{selected: held}}
      style={held ? styles.heldCell : styles.cell}
      onPress={() => onPress(item.reaction)}>
      <ReactionIcon reaction={item.reaction} size={EMOJI_SIZE} />
    </TouchableOpacity>
  );
});

interface EmojiPickerContentProps {
  search: string;
  onSearchChange: (search: string) => void;
  /** Empty until the Unicode emoji have loaded. */
  unicodeGroups: UnicodeEmojiGroup[];
  heldReactions: ReadonlySet<string>;
  onSelect: (reaction: string) => void;
}

/**
 * The picker's search field and emoji list. A component of its own so its styles come from inside the sheet's
 * MeasuredBottomSheetContent and follow the sheet's width.
 */
const EmojiPickerContent = ({
  search,
  onSearchChange,
  unicodeGroups,
  heldReactions,
  onSelect,
}: EmojiPickerContentProps) => {
  const {theme} = useAppTheme();
  const {commonStyles, styleDefaults} = useStyles();
  const insets = useSafeAreaInsets();
  const {customEmoji} = useEmojiCatalog();
  const [width, setWidth] = useState(0);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        searchRow: {
          ...commonStyles.flexRow,
          ...commonStyles.alignItemsCenter,
          ...commonStyles.roundedBorderLarge,
          ...commonStyles.paddingHorizontalSmall,
          marginHorizontal: styleDefaults.marginSize / 2,
          marginBottom: styleDefaults.marginSize / 4,
          backgroundColor: theme.colors.surfaceVariant,
        },
        searchInput: {
          ...commonStyles.flex,
          ...commonStyles.marginLeftSmall,
          ...commonStyles.paddingVerticalSmall,
          fontSize: styleDefaults.fontSize,
          color: theme.colors.onSurfaceVariant,
        },
        list: {
          ...commonStyles.paddingHorizontalSmall,
          paddingBottom: insets.bottom + styleDefaults.marginSize,
        },
        title: {
          ...commonStyles.bold,
          paddingTop: styleDefaults.marginSize / 2,
          paddingBottom: styleDefaults.marginSize / 4,
          color: theme.colors.onSurfaceVariant,
        },
        row: {
          ...commonStyles.flexRow,
        },
        empty: {
          ...commonStyles.paddingSmall,
          color: theme.colors.onSurfaceVariant,
        },
      }),
    [commonStyles, insets.bottom, styleDefaults, theme.colors],
  );

  // The search row spans the same width as the list's content, so it measures how many emoji fit.
  const columns = Math.max(1, Math.floor(width / CELL_SIZE));

  const rows = useMemo(() => {
    const custom: PickerItem[] = customEmoji.map(emoji => ({reaction: emoji.reaction, label: emoji.name}));
    const unicode = unicodeGroups.map(group => ({
      title: group.title,
      items: group.emoji.map(emoji => ({reaction: emoji.emoji, label: emoji.label})),
    }));
    const words = toSearchWords(search);
    if (words.length === 0) {
      return toRows(
        [{title: 'Common', items: COMMON_REACTIONS}, {title: 'Twit-arr', items: custom}, ...unicode],
        columns,
      );
    }
    const customMatches = customEmoji
      .filter(emoji => words.every(word => emoji.name.toLowerCase().includes(word) || emoji.reaction.includes(word)))
      .map(emoji => ({reaction: emoji.reaction, label: emoji.name}));
    const unicodeMatches = unicodeGroups.flatMap(group =>
      group.emoji
        .filter(emoji => unicodeEmojiMatches(emoji, words))
        .map(emoji => ({reaction: emoji.emoji, label: emoji.label})),
    );
    return toRows([{title: 'Results', items: [...customMatches, ...unicodeMatches]}], columns);
  }, [columns, customEmoji, search, unicodeGroups]);

  const renderItem: ListRenderItem<PickerRow> = useCallback(
    ({item: row}) => {
      if ('title' in row) {
        return (
          <Text variant={'labelLarge'} style={styles.title} accessibilityRole={'header'}>
            {row.title}
          </Text>
        );
      }
      return (
        <View style={styles.row}>
          {row.items.map(item => (
            <EmojiCell key={item.reaction} item={item} held={heldReactions.has(item.reaction)} onPress={onSelect} />
          ))}
        </View>
      );
    },
    [heldReactions, onSelect, styles.row, styles.title],
  );

  const onLayout = useCallback((event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width), []);

  return (
    <>
      <View style={styles.searchRow} onLayout={onLayout}>
        <AppIcon icon={AppIcons.search} color={theme.colors.onSurfaceVariant} small={true} />
        <BottomSheetTextInput
          testID={'reactionPickerSearch-input'}
          style={styles.searchInput}
          value={search}
          onChangeText={onSearchChange}
          placeholder={'Search emoji'}
          placeholderTextColor={theme.colors.onSurfaceVariant}
          autoCorrect={false}
          autoCapitalize={'none'}
          returnKeyType={'search'}
          clearButtonMode={'while-editing'}
        />
      </View>
      <BottomSheetFlatList
        data={rows}
        keyExtractor={row => row.key}
        renderItem={renderItem}
        extraData={heldReactions}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps={'handled'}
        ListEmptyComponent={search ? <Text style={styles.empty}>No emoji match “{search}”.</Text> : undefined}
      />
    </>
  );
};

interface EmojiPickerSheetProps {
  isPresented: boolean;
  onDismiss: () => void;
  /** Called with the chosen emoji, a Unicode emoji or a custom token such as `:arr:`. The sheet then closes. */
  onSelect: (reaction: string) => void;
  /** Reactions the user already holds, which the picker highlights. */
  heldReactions: ReadonlySet<string>;
}

/**
 * Bottom sheet for choosing a reaction: a few common emoji, the server's custom emoji, then every
 * Unicode emoji by group, with a search over names and keywords. It stays mounted (see
 * PostReactionProvider) and loads the Unicode emoji the first time it opens.
 */
export const EmojiPickerSheet = ({isPresented, onDismiss, onSelect, heldReactions}: EmojiPickerSheetProps) => {
  const {theme} = useAppTheme();
  const insets = useSafeAreaInsets();
  const [search, setSearch] = useState('');
  const [unicodeGroups, setUnicodeGroups] = useState<UnicodeEmojiGroup[]>([]);

  /** Clears the search for next time, then tells the owner the sheet has closed. */
  const handleDismissed = useCallback(() => {
    setSearch('');
    onDismiss();
  }, [onDismiss]);

  const {
    sheetRef,
    dismissIfOpen,
    backdropComponent,
    onDismiss: handleDismiss,
  } = useBottomSheetModalPresentation(isPresented, handleDismissed);

  /**
   * Load the Unicode emoji the first time the sheet opens, not at app start.
   */
  useEffect(() => {
    if (!isPresented || unicodeGroups.length > 0) {
      return;
    }
    let cancelled = false;
    loadUnicodeEmojiGroups()
      .then(groups => {
        if (!cancelled) {
          setUnicodeGroups(groups);
        }
      })
      .catch(error => logger.error('Failed to load Unicode emoji', error));
    return () => {
      cancelled = true;
    };
  }, [isPresented, unicodeGroups.length]);

  // Only colors: these style the sheet's frame, outside the measured content.
  const styles = useMemo(
    () =>
      StyleSheet.create({
        background: {
          backgroundColor: theme.colors.surface,
        },
        handleIndicator: {
          backgroundColor: theme.colors.onSurfaceVariant,
        },
      }),
    [theme.colors],
  );

  const handleSelect = useCallback(
    (reaction: string) => {
      onSelect(reaction);
      dismissIfOpen();
    },
    [dismissIfOpen, onSelect],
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
      keyboardBehavior={'extend'}
      keyboardBlurBehavior={'restore'}
      android_keyboardInputMode={'adjustResize'}
      onDismiss={handleDismiss}
      containerComponent={BottomSheetSnackbarContainer}
      backdropComponent={backdropComponent}
      backgroundStyle={styles.background}
      handleIndicatorStyle={styles.handleIndicator}>
      <MeasuredBottomSheetContent>
        <EmojiPickerContent
          search={search}
          onSearchChange={setSearch}
          unicodeGroups={unicodeGroups}
          heldReactions={heldReactions}
          onSelect={handleSelect}
        />
      </MeasuredBottomSheetContent>
    </BottomSheetModal>
  );
};
