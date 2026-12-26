import React, {type ComponentProps, useCallback, useRef} from 'react';

import {type GridArrangement, type GridPlaceHandle, GridSwapView} from '#src/Components/Lists/GridSwapView';
import {PerformerFlashList} from '#src/Components/Lists/Performer/PerformerFlashList';
import {useFormFactor} from '#src/Context/Contexts/FormFactorContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {getGridColumnCount} from '#src/Libraries/Layout/GridColumns';
import {useOpenDetailID} from '#src/Navigation/Split/useOpenDetailID';

/** The screen a card opens, and the param of it that says which performer. */
const PERFORMER_SCREENS = {PerformerScreen: 'id'} as const;

type PerformerGridListProps = Pick<
  ComponentProps<typeof PerformerFlashList>,
  'items' | 'refreshControl' | 'handleLoadNext' | 'renderListHeader' | 'onPress' | 'restoreKey'
>;

/**
 * The performers across the whole width of their screen, which needs `contentWidth='full'`. On a tablet the performer
 * open in the pane beside the grid is marked, and the grid makes room for that pane through `GridSwapView`. A phone or
 * compact window gets the plain two column grid.
 */
export const PerformerGridList = ({handleLoadNext, ...listProps}: PerformerGridListProps) => {
  const {isCompact} = useFormFactor();
  const {layout} = useStyles();
  const openPerformerID = useOpenDetailID(PERFORMER_SCREENS);
  const shownRef = useRef<GridPlaceHandle>(null);

  const getColumns = useCallback(
    (width: number) => getGridColumnCount({width, minItemWidth: layout.gridMinItemWidth, minColumns: 2}),
    [layout.gridMinItemWidth],
  );

  if (isCompact) {
    return <PerformerFlashList {...listProps} handleLoadNext={handleLoadNext} />;
  }

  // Only the grid on screen loads more.
  const renderGrid = ({ref, columns, start, onReady}: GridArrangement<GridPlaceHandle>) => (
    <PerformerFlashList
      {...listProps}
      placeRef={ref}
      columns={columns}
      start={start}
      onReady={onReady}
      openPerformerID={openPerformerID}
      handleLoadNext={onReady ? undefined : handleLoadNext}
    />
  );

  return (
    <GridSwapView shownRef={shownRef} getColumns={getColumns} openItemKey={openPerformerID} renderGrid={renderGrid} />
  );
};
