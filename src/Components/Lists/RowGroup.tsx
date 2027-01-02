import React, {
  Children,
  Fragment,
  isValidElement,
  type PropsWithChildren,
  type ReactNode,
  useMemo,
  useState,
} from 'react';
import {type LayoutChangeEvent, StyleSheet, View} from 'react-native';
import {Text} from 'react-native-paper';

import {HighlightOutline} from '#src/Components/Lists/HighlightOutline';
import {RowGroupContext, RowHighlightContext} from '#src/Context/Contexts/RowGroupContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useRenderedTextScale} from '#src/Context/Contexts/TextScaleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';

interface RowGroupProps extends PropsWithChildren {
  /** Heading drawn above the box. Leave it out for a group that needs none. */
  title?: string;
  testID?: string;
}

const DIVIDER_WIDTH = 1;

/** From this text scale up, a value no longer fits beside its label. */
const STACK_TEXT_SCALE = 1.3;

/**
 * Flattens fragments and arrays, and drops `null`, `undefined` and booleans, so conditionals and fragments count
 * as rows of their own. `Children.toArray` alone leaves a fragment as a single child.
 */
export const flattenRows = (children: ReactNode, keyPrefix = ''): ReactNode[] => {
  const rows: ReactNode[] = [];
  Children.toArray(children).forEach((child, index) => {
    const key = `${keyPrefix}${isValidElement(child) && child.key != null ? child.key : index}`;
    if (isValidElement<PropsWithChildren>(child) && child.type === Fragment) {
      rows.push(...flattenRows(child.props.children, `${key}/`));
    } else if (isValidElement(child)) {
      rows.push(React.cloneElement(child, {key}));
    } else if (child !== null && child !== undefined && typeof child !== 'boolean' && child !== '') {
      rows.push(<Fragment key={key}>{child}</Fragment>);
    }
  });
  return rows;
};

/** The heading of a `RowGroup`. On its own only above content that has boxes of its own, such as cards. */
export const GroupHeading = ({title}: {title: string}) => {
  const {commonStyles, styleDefaults} = useStyles();
  const {theme} = useAppTheme();
  const styles = useMemo(
    () =>
      StyleSheet.create({
        heading: {
          ...commonStyles.fontSizeDefault,
          ...commonStyles.bold,
          color: theme.colors.primary,
          paddingHorizontal: styleDefaults.marginSize / 2,
          paddingBottom: styleDefaults.marginSize / 4,
        },
      }),
    [commonStyles, styleDefaults.marginSize, theme.colors.primary],
  );
  return (
    <Text style={styles.heading} accessibilityRole={'header'}>
      {title}
    </Text>
  );
};

// The outline of a row is square where it meets another row, and follows the corners of the box where it doesn't.
const outlineStyles = StyleSheet.create({
  only: {top: DIVIDER_WIDTH},
  first: {top: DIVIDER_WIDTH, borderBottomLeftRadius: 0, borderBottomRightRadius: 0},
  middle: {borderRadius: 0},
  last: {borderTopLeftRadius: 0, borderTopRightRadius: 0},
});

interface HighlightableRowProps extends PropsWithChildren {
  divider: ReactNode;
  isFirst: boolean;
  isLast: boolean;
}

/** The content of a row and its divider, outlined while something in the row asks for that. */
const HighlightableRow = ({divider, isFirst, isLast, children}: HighlightableRowProps) => {
  const [isHighlighted, setIsHighlighted] = useState(false);
  const position = isFirst ? (isLast ? 'only' : 'first') : isLast ? 'last' : 'middle';
  return (
    <RowHighlightContext.Provider value={setIsHighlighted}>
      {children}
      {divider}
      {isHighlighted ? <HighlightOutline style={outlineStyles[position]} /> : null}
    </RowHighlightContext.Provider>
  );
};

/**
 * A heading above a rounded box with a 1-point outline that holds rows, with a divider between rows and none after
 * the last. The same on phones and tablets. Settings, Help and detail screens use it; ordinary lists keep `ListSection`.
 *
 * Every row is wrapped in a clipped view that carries the divider along its top edge. A row that renders nothing
 * collapses to zero height, which clips its divider away, so no row ever leaves a stray line. The first visible row's
 * divider is pushed under the box's own outline. The divider is drawn over the row, so a row with an opaque background,
 * which a swipeable row needs, doesn't hide it.
 *
 * Anything inside a row can have that row pointed out (see `useRowHighlight`). Its outline follows the corners of the
 * box at the first and last rows that take up room, so a row that renders nothing is not counted as either.
 */
export const RowGroup = ({title, testID, children}: RowGroupProps) => {
  const {commonStyles, styleDefaults} = useStyles();
  const {theme} = useAppTheme();
  const rows = flattenRows(children);
  // Keys of the rows that rendered nothing. Only layout can tell: a row is any component, and may return null.
  const [emptyKeys, setEmptyKeys] = useState<ReadonlySet<string>>(new Set());
  const keys = rows.map(row => String((row as React.ReactElement).key));
  const visibleKeys = keys.filter(key => !emptyKeys.has(key));
  const firstKey = visibleKeys[0];
  const lastKey = visibleKeys[visibleKeys.length - 1];

  /** Records whether a row takes up room, each time it is laid out. */
  const onRowLayout = (key: string, event: LayoutChangeEvent) => {
    const isEmpty = event.nativeEvent.layout.height === 0;
    setEmptyKeys(current => {
      if (current.has(key) === isEmpty) {
        return current;
      }
      const next = new Set(current);
      if (isEmpty) {
        next.add(key);
      } else {
        next.delete(key);
      }
      return next;
    });
  };

  const styles = useMemo(
    () =>
      StyleSheet.create({
        group: {
          ...commonStyles.marginHorizontalSmall,
          marginVertical: styleDefaults.marginSize / 2,
        },
        box: {
          ...commonStyles.roundedBorderCard,
          borderWidth: DIVIDER_WIDTH,
          borderColor: theme.colors.outlineVariant,
          backgroundColor: theme.colors.background,
          overflow: 'hidden',
        },
        // Shifts the first row's divider up under the outline; the box clips it.
        column: {marginTop: -DIVIDER_WIDTH},
        row: {overflow: 'hidden'},
        divider: {
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: DIVIDER_WIDTH,
          backgroundColor: theme.colors.outlineVariant,
        },
      }),
    [commonStyles, styleDefaults.marginSize, theme.colors.background, theme.colors.outlineVariant],
  );

  return (
    <View style={styles.group} testID={testID}>
      {title ? <GroupHeading title={title} /> : null}
      <RowGroupContext.Provider value={true}>
        <View style={styles.box}>
          <View style={styles.column}>
            {rows.map((row, index) => (
              <View key={keys[index]} style={styles.row} onLayout={event => onRowLayout(keys[index], event)}>
                <HighlightableRow
                  isFirst={keys[index] === firstKey}
                  isLast={keys[index] === lastKey}
                  divider={<View pointerEvents={'none'} style={styles.divider} />}>
                  {row}
                </HighlightableRow>
              </View>
            ))}
          </View>
        </View>
      </RowGroupContext.Provider>
    </View>
  );
};

/**
 * Padding for a row that draws its own layout inside a `RowGroup` (switches, pickers, sliders), so it lines up
 * with the rows built on list items.
 */
export const useGroupRowStyle = () => {
  const {styleDefaults} = useStyles();
  return useMemo(
    () => ({
      paddingHorizontal: styleDefaults.marginSize / 2,
      paddingVertical: styleDefaults.marginSize / 2,
    }),
    [styleDefaults.marginSize],
  );
};

/** Whether text is so large that a row should put its value below its label instead of beside it. */
export const useGroupRowStacked = () => useRenderedTextScale() >= STACK_TEXT_SCALE;

/** A row of a `RowGroup` that holds plain content, such as a paragraph, padded like the other rows. */
export const GroupContentRow = ({children}: PropsWithChildren) => {
  const style = useGroupRowStyle();
  return <View style={style}>{children}</View>;
};
