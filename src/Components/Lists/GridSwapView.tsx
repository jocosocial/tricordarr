import React, {
  type ReactElement,
  type Ref,
  type RefObject,
  useCallback,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {type LayoutChangeEvent, StyleSheet, View} from 'react-native';

import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useHoldPane, useListPaneWidth} from '#src/Navigation/Split/Panes';

/** Where a grid starts: the item to show, and how far its row is from the top of the list. */
export interface GridStart {
  itemIndex: number;
  top: number;
}

/** What `GridSwapView` needs of the grid on screen. */
export interface GridPlaceHandle {
  /** The item to keep in place, and where its row is on the screen now. `isOpen` is asked with an item's key. */
  getPlace: (isOpen: (key: string) => boolean) => GridStart | undefined;
}

/** One grid to draw, with a number of columns that never changes while it is mounted. */
export interface GridArrangement<THandle extends GridPlaceHandle> {
  ref: Ref<THandle> | null;
  columns: number;
  /** The width in dp this grid is drawn at. */
  width: number;
  /** Where to start, instead of at the top. Only its first value counts. */
  start?: GridStart;
  /** To be called when the cells are drawn and in place. Only given to a grid that is being prepared unseen. */
  onReady?: () => void;
}

interface GridSwapViewProps<THandle extends GridPlaceHandle> {
  /** Receives the handle of the grid on screen. */
  shownRef: RefObject<THandle | null>;
  /** How many columns fit a width in dp. Must be stable. */
  getColumns: (width: number) => number;
  /** The key, in lowercase, of the item open in the pane beside the grid. It stays in view as the pane comes and goes. */
  openItemKey?: string;
  renderGrid: (arrangement: GridArrangement<THandle>) => ReactElement;
}

/**
 * Draws a grid whose number of columns follows the width it really has (a side pane takes some of it).
 *
 * **A new number of columns never shows as a jump or a blank.** Rearranging a list on screen takes several frames, with
 * cells resized and moved on the way. So the new arrangement is laid out unseen, scrolled so that the item just opened or
 * closed is exactly where it was (or else the first one on screen), and then takes the old one's place in one frame. Until
 * then the old one stays as it was, at its old width, and so does the side pane if it is closing.
 */
export const GridSwapView = <THandle extends GridPlaceHandle>({
  shownRef,
  getColumns,
  openItemKey,
  renderGrid,
}: GridSwapViewProps<THandle>) => {
  const {commonStyles} = useStyles();
  const [measuredWidth, setMeasuredWidth] = useState<number | undefined>(undefined);
  // A pane's width is known in the render that opens or closes the pane beside it, before it can be measured.
  const width = useListPaneWidth() ?? measuredWidth;
  const columns = width === undefined ? undefined : getColumns(width);

  // The arrangement on screen, with the last width it had.
  const [shown, setShown] = useState<{columns: number; width: number} | undefined>(undefined);
  if (columns !== undefined && width !== undefined) {
    if (!shown || (shown.columns === columns && shown.width !== width)) {
      setShown({columns, width});
    }
  }
  // The arrangement being prepared, if the columns have changed.
  const [next, setNext] = useState<{columns: number; start?: GridStart} | undefined>(undefined);
  const isChanging = shown !== undefined && columns !== undefined && shown.columns !== columns;

  // The item last open beside the grid. It outlives the pane, because closing the pane is what changes the columns.
  const lastOpenKey = useRef(openItemKey);
  useLayoutEffect(() => {
    lastOpenKey.current = openItemKey ?? lastOpenKey.current;
  }, [openItemKey]);

  useLayoutEffect(() => {
    setNext(
      isChanging && columns !== undefined
        ? {columns, start: shownRef.current?.getPlace(key => key.toLowerCase() === lastOpenKey.current)}
        : undefined,
    );
  }, [isChanging, columns, shownRef]);

  // A closing side pane stays until the new arrangement is ready, and goes in the same frame.
  const holdPane = useHoldPane();
  // A holder, not state: it changes without a render.
  const [paneHold] = useState<{release?: () => void}>(() => ({}));
  useLayoutEffect(() => {
    if (!isChanging) {
      return;
    }
    const release = holdPane?.();
    paneHold.release = release;
    return release;
  }, [isChanging, holdPane, paneHold]);

  const handleReady = useCallback(() => {
    if (next && width !== undefined && next.columns === columns) {
      setShown({columns: next.columns, width});
      paneHold.release?.();
    }
  }, [next, columns, width, paneHold]);

  const handleLayout = useCallback((event: LayoutChangeEvent) => {
    setMeasuredWidth(event.nativeEvent.layout.width);
  }, []);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        container: {...commonStyles.flex, overflow: 'hidden'},
        shown: {position: 'absolute', top: 0, bottom: 0, left: 0, width: shown?.width},
        next: {position: 'absolute', top: 0, bottom: 0, left: 0, width, opacity: 0},
      }),
    [commonStyles.flex, shown?.width, width],
  );

  // Both are children of one parent with the columns as their key, so the one being prepared stays mounted when it becomes
  // the one shown.
  const arrangements = [];
  if (shown && measuredWidth !== undefined) {
    arrangements.push(
      <View key={shown.columns} style={styles.shown}>
        {renderGrid({ref: shownRef, columns: shown.columns, width: shown.width})}
      </View>,
    );
    if (isChanging && next && next.columns === columns && width !== undefined) {
      arrangements.push(
        <View key={next.columns} style={styles.next} pointerEvents={'none'}>
          {renderGrid({ref: null, columns: next.columns, width, start: next.start, onReady: handleReady})}
        </View>,
      );
    }
  }

  return (
    <View style={styles.container} onLayout={handleLayout}>
      {arrangements}
    </View>
  );
};
