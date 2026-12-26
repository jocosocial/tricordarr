import React from 'react';
import {StyleSheet, View} from 'react-native';
import {act, create, type ReactTestRenderer} from 'react-test-renderer';

import {ColumnsView} from '#src/Components/Views/Content/ColumnsView';

jest.mock('#src/Context/Contexts/StyleContext', () => ({
  useStyles: () => ({
    commonStyles: {
      flex: {flex: 1},
      flexRow: {flexDirection: 'row'},
      alignItemsStart: {alignItems: 'flex-start'},
    },
  }),
}));

/** The row's style and each column's, as drawn. */
const render = (fill?: boolean) => {
  let renderer: ReactTestRenderer | undefined;
  act(() => {
    renderer = create(
      <ColumnsView preset={'sidebar'} fill={fill} columns={[<View key={'a'} />, <View key={'b'} />]} />,
    );
  });
  const [row, ...rest] = renderer!.root.findAllByType(View).map(view => StyleSheet.flatten(view.props.style) ?? {});
  // The columns are the views with a weight. The content passed in has no style.
  const columns = rest.filter(style => style.flex !== undefined);
  return {row, columns};
};

describe('ColumnsView', () => {
  it('is as tall as its content, with the columns starting level', () => {
    const {row} = render();
    expect(row.flex).toBeUndefined();
    expect(row.alignItems).toBe('flex-start');
  });

  it('with fill takes the height it is given and stretches every column to it', () => {
    const {row, columns} = render(true);
    expect(row.flex).toBe(1);
    expect(row.alignItems).toBe('stretch');
    expect(columns.map(column => column.flex)).toEqual([2, 3]);
  });
});
