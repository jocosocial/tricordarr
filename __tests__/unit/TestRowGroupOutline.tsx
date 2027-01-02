import * as React from 'react';
import {act, create, type ReactTestRenderer} from 'react-test-renderer';

import {RowGroup} from '#src/Components/Lists/RowGroup';
import {useRowHighlight} from '#src/Context/Contexts/RowGroupContext';

/** Which corners the outline of a pointed-out row follows, when rows around it render nothing. */

jest.mock('react-native', () => ({StyleSheet: {create: (styles: object) => styles}, View: 'View'}));
jest.mock('react-native-paper', () => ({Text: 'Text'}));
jest.mock('#src/Components/Lists/HighlightOutline', () => ({HighlightOutline: 'HighlightOutline'}));
jest.mock('#src/Context/Contexts/StyleContext', () => ({
  useStyles: () => ({commonStyles: {}, styleDefaults: {marginSize: 16}}),
}));
jest.mock('#src/Context/Contexts/TextScaleContext', () => ({useRenderedTextScale: () => 1}));
jest.mock('#src/Context/Contexts/ThemeContext', () => ({
  useAppTheme: () => ({theme: {colors: {primary: 'primary', outlineVariant: 'outline', background: 'background'}}}),
}));

const Highlighted = () => {
  const highlightRow = useRowHighlight();
  React.useEffect(() => {
    highlightRow?.(true);
  }, [highlightRow]);
  return 'Title';
};

const Nothing = () => null;

/** Lays a row out at a height, as the device would. */
const layOut = (renderer: ReactTestRenderer, index: number, height: number) => {
  const rows = renderer.root.findAll(node => (node.type as unknown) === 'View' && !!node.props.onLayout);
  act(() => rows[index].props.onLayout({nativeEvent: {layout: {height}}}));
};

const outlineStyle = (renderer: ReactTestRenderer) =>
  renderer.root.findByType('HighlightOutline' as unknown as React.ElementType).props.style;

describe('RowGroup outline', () => {
  it('follows the bottom corners of the box when the rows after it render nothing', () => {
    let renderer!: ReactTestRenderer;
    act(() => {
      renderer = create(
        <RowGroup>
          <Highlighted />
          <Nothing />
        </RowGroup>,
      );
    });
    expect(outlineStyle(renderer).borderBottomLeftRadius).toBe(0);

    layOut(renderer, 0, 60);
    layOut(renderer, 1, 0);
    expect(outlineStyle(renderer).borderBottomLeftRadius).toBeUndefined();

    layOut(renderer, 1, 48);
    expect(outlineStyle(renderer).borderBottomLeftRadius).toBe(0);
  });

  it('follows the top corners when the rows before it render nothing', () => {
    let renderer!: ReactTestRenderer;
    act(() => {
      renderer = create(
        <RowGroup>
          <Nothing />
          <Highlighted />
          <Highlighted />
        </RowGroup>,
      );
    });
    layOut(renderer, 0, 0);
    const outlines = renderer.root.findAllByType('HighlightOutline' as unknown as React.ElementType);
    expect(outlines[0].props.style.borderTopLeftRadius).toBeUndefined();
    expect(outlines[1].props.style.borderTopLeftRadius).toBe(0);
  });
});
