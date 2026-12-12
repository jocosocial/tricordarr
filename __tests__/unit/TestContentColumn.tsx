import React, {useLayoutEffect} from 'react';
import {Text, View} from 'react-native';
import {act, create, type ReactTestRenderer} from 'react-test-renderer';

import {AppViewColumn} from '#src/Components/Views/Content/AppViewColumn';
import {ContentColumnView} from '#src/Components/Views/Content/ContentColumnView';
import {useContentColumn} from '#src/Context/Contexts/ContentColumnContext';
import {
  FormFactorContext,
  type FormFactorContextType,
  FormFactorWidthContext,
  useFormFactor,
} from '#src/Context/Contexts/FormFactorContext';
import {StyleContext} from '#src/Context/Contexts/StyleContext';
import {type ContentColumnInputs, shouldApplyContentColumn} from '#src/Libraries/Layout/ContentColumn';
import type {WidthClass} from '#src/Libraries/Layout/FormFactor';

let mockWindowWidth = 2000;
jest.mock('#src/Libraries/Layout/WindowSize', () => ({
  getWindowWidth: () => mockWindowWidth,
  subscribeToWindowSize: () => () => {},
}));

const base: ContentColumnInputs = {
  widthClass: 'medium',
  isWithinContentColumn: false,
  isWithinSheet: false,
  isWithinSplitView: false,
  disabled: false,
};

describe('shouldApplyContentColumn', () => {
  it.each<WidthClass>(['medium', 'expanded'])('applies on %s with nothing around it', widthClass => {
    expect(shouldApplyContentColumn({...base, widthClass})).toBe(true);
  });

  it('never applies on compact', () => {
    expect(shouldApplyContentColumn({...base, widthClass: 'compact'})).toBe(false);
  });

  it.each(['isWithinContentColumn', 'isWithinSheet', 'isWithinSplitView', 'disabled'] as const)(
    'does not apply when %s',
    flag => {
      expect(shouldApplyContentColumn({...base, [flag]: true})).toBe(false);
    },
  );
});

const styles = {
  contentColumn: {testId: 'reading'},
  contentColumnWide: {testId: 'wide'},
  contentColumnFull: {testId: 'full'},
  contentColumnBorders: {testId: 'borders'},
  contentColumnBordersWide: {testId: 'bordersWide'},
  scrollContentColumn: {testId: 'cap'},
  scrollContentColumnWide: {testId: 'capWide'},
};

const layout = {contentMaxWidth: 640, contentMaxWidthWide: 840};

const renderWith = (widthClass: WidthClass, children: React.ReactElement, width = 2000): ReactTestRenderer => {
  mockWindowWidth = width;
  const formFactor = {widthClass} as FormFactorContextType;
  let renderer!: ReactTestRenderer;
  act(() => {
    renderer = create(
      <FormFactorContext.Provider value={formFactor}>
        <StyleContext.Provider value={{commonStyles: styles, layout} as never}>{children}</StyleContext.Provider>
      </FormFactorContext.Provider>,
    );
  });
  return renderer;
};

const allStyleIds = (renderer: ReactTestRenderer) =>
  renderer.root.findAllByType(View).map(view => (view.props.style as {testId?: string} | undefined)?.testId);

// The columns, without the border overlay, which has its own tests.
const styleIds = (renderer: ReactTestRenderer) => allStyleIds(renderer).filter(id => !id?.startsWith('borders'));

describe('content column nesting', () => {
  it('caps a ContentColumnView on its own', () => {
    const renderer = renderWith(
      'medium',
      <ContentColumnView>
        <Text>hi</Text>
      </ContentColumnView>,
    );
    expect(styleIds(renderer)).toEqual(['cap']);
  });

  it('renders a ContentColumnView inside a capped AppViewColumn as a plain View', () => {
    const renderer = renderWith(
      'medium',
      <AppViewColumn contentWidth={'reading'}>
        <ContentColumnView>
          <Text>hi</Text>
        </ContentColumnView>
      </AppViewColumn>,
    );
    // One capped View (the AppViewColumn's) and one with no style (the ContentColumnView's).
    expect(styleIds(renderer)).toEqual(['reading', undefined]);
  });

  it('lets a ContentColumnView cap inside a full-width AppViewColumn', () => {
    const renderer = renderWith(
      'expanded',
      <AppViewColumn contentWidth={'full'}>
        <ContentColumnView width={'wide'}>
          <Text>hi</Text>
        </ContentColumnView>
      </AppViewColumn>,
    );
    expect(styleIds(renderer)).toEqual(['full', 'capWide']);
  });

  it('uses the wide column for contentWidth wide', () => {
    expect(styleIds(renderWith('medium', <AppViewColumn contentWidth={'wide'} />))).toEqual(['wide']);
  });

  it('is full width on compact', () => {
    const renderer = renderWith(
      'compact',
      <AppViewColumn contentWidth={'reading'}>
        <ContentColumnView>
          <Text>hi</Text>
        </ContentColumnView>
      </AppViewColumn>,
    );
    expect(styleIds(renderer)).toEqual(['full', undefined]);
  });
});

describe('claiming the column', () => {
  // Stands in for ScrollingContentView: claims the column and records what it was told.
  let seen: ReturnType<typeof useContentColumn> | undefined;
  const Claimer = () => {
    const column = useContentColumn();
    const {claimColumn} = column;
    seen = column;
    useLayoutEffect(() => claimColumn?.(), [claimColumn]);
    return <Text>claimed</Text>;
  };

  beforeEach(() => {
    seen = undefined;
  });

  it('lets the wrapper go full width once a descendant claims', () => {
    const renderer = renderWith(
      'medium',
      <AppViewColumn contentWidth={'wide'}>
        <Claimer />
      </AppViewColumn>,
    );
    expect(styleIds(renderer)).toEqual(['full']);
    expect(seen?.contentWidth).toBe('wide');
  });

  it('releases the claim when the claimer unmounts, so the wrapper caps again', () => {
    const element = (claimer: boolean) => (
      <FormFactorContext.Provider value={{widthClass: 'medium'} as FormFactorContextType}>
        <StyleContext.Provider value={{commonStyles: styles, layout} as never}>
          <AppViewColumn contentWidth={'reading'}>{claimer ? <Claimer /> : <Text>none</Text>}</AppViewColumn>
        </StyleContext.Provider>
      </FormFactorContext.Provider>
    );
    let renderer!: ReactTestRenderer;
    act(() => {
      renderer = create(element(true));
    });
    expect(styleIds(renderer)).toEqual(['full']);
    act(() => renderer.update(element(false)));
    expect(styleIds(renderer)).toEqual(['reading']);
  });

  it('lets a sibling of the claimer cap itself, since the wrapper is now full width', () => {
    const renderer = renderWith(
      'medium',
      <AppViewColumn contentWidth={'reading'}>
        <Claimer />
        <ContentColumnView>
          <Text>composer</Text>
        </ContentColumnView>
      </AppViewColumn>,
    );
    expect(styleIds(renderer)).toEqual(['full', 'cap']);
  });

  it('offers no claim on compact, or inside a full-width AppViewColumn', () => {
    renderWith(
      'compact',
      <AppViewColumn contentWidth={'reading'}>
        <Claimer />
      </AppViewColumn>,
    );
    expect(seen?.claimColumn).toBeUndefined();
    renderWith(
      'medium',
      <AppViewColumn contentWidth={'full'}>
        <Claimer />
      </AppViewColumn>,
    );
    expect(seen?.claimColumn).toBeUndefined();
  });
});

describe('column borders', () => {
  const column = (contentWidth: 'reading' | 'wide' | 'full') => <AppViewColumn contentWidth={contentWidth} />;

  it('draws borders at the column edges on medium and expanded', () => {
    expect(allStyleIds(renderWith('medium', column('reading')))).toEqual(['borders', 'reading']);
    expect(allStyleIds(renderWith('expanded', column('wide')))).toEqual(['bordersWide', 'wide']);
  });

  it('draws none for contentWidth full, on compact, or when the window is not wider than the column', () => {
    expect(allStyleIds(renderWith('expanded', column('full')))).toEqual(['full']);
    expect(allStyleIds(renderWith('compact', column('reading')))).toEqual(['full']);
    expect(allStyleIds(renderWith('medium', column('reading'), 642))).toEqual(['reading']);
  });

  it('draws none for a nested AppViewColumn, which does not cap', () => {
    const renderer = renderWith('medium', <AppViewColumn contentWidth={'reading'}>{column('reading')}</AppViewColumn>);
    expect(allStyleIds(renderer)).toEqual(['borders', 'reading', 'full']);
  });
});

describe('inside a contained surface', () => {
  const inSheet = (children: React.ReactElement, sheetWidth = 700) =>
    renderWith(
      'expanded',
      <FormFactorWidthContext.Provider value={sheetWidth}>{children}</FormFactorWidthContext.Provider>,
    );

  it('does not cap a ContentColumnView in a sheet', () => {
    const renderer = inSheet(
      <ContentColumnView>
        <Text>hi</Text>
      </ContentColumnView>,
    );
    expect(allStyleIds(renderer)).toEqual([undefined]);
  });

  it('classifies content against the sheet width', () => {
    let seen: string | undefined;
    const Probe = () => {
      seen = useFormFactor().widthClass;
      return null;
    };
    inSheet(<Probe />, 400);
    expect(seen).toBe('compact');
    inSheet(<Probe />, 700);
    expect(seen).toBe('medium');
  });

  it('does not cap an AppViewColumn in a sheet', () => {
    expect(allStyleIds(inSheet(<AppViewColumn contentWidth={'reading'} />))).toEqual(['full']);
  });
});
