import React, {useContext} from 'react';
import {act, create, type ReactTestRenderer} from 'react-test-renderer';

import {LfgFilterContext} from '#src/Context/Contexts/LfgFilterContext';
import {LfgFilterProvider} from '#src/Context/Providers/LfgFilterProvider';
import type {LfgListSource} from '#src/Types';

let mockPreRegistrationMode = false;

jest.mock('#src/Context/Contexts/ConfigContext', () => ({
  useConfig: () => ({appConfig: {schedule: {hidePastLfgs: false}}}),
}));
jest.mock('#src/Context/Contexts/PreRegistrationContext', () => ({
  usePreRegistration: () => ({preRegistrationMode: mockPreRegistrationMode}),
}));

describe('LfgFilterProvider source', () => {
  let renderedSources: LfgListSource[];
  let setSource: (source: LfgListSource) => void;

  let filters: ReturnType<typeof useLfgFilterContext>;
  const useLfgFilterContext = () => useContext(LfgFilterContext)!;

  const Consumer = () => {
    const context = useLfgFilterContext();
    const {lfgSourceFilter, setLfgSourceFilter} = context;
    filters = context;
    renderedSources.push(lfgSourceFilter);
    setSource = setLfgSourceFilter;
    return null;
  };

  const tree = () => (
    <LfgFilterProvider>
      <Consumer />
    </LfgFilterProvider>
  );

  const render = () => {
    let renderer!: ReactTestRenderer;
    act(() => {
      renderer = create(tree());
    });
    return renderer;
  };

  const rerenderWithMode = (renderer: ReactTestRenderer, preRegistrationMode: boolean) => {
    mockPreRegistrationMode = preRegistrationMode;
    act(() => {
      renderer.update(tree());
    });
  };

  const currentSource = () => renderedSources[renderedSources.length - 1];

  beforeEach(() => {
    renderedSources = [];
    mockPreRegistrationMode = false;
  });

  it('starts on All outside pre-registration mode', () => {
    render();
    expect(renderedSources[0]).toBe('all');
  });

  it('starts on Owned in pre-registration mode, from the very first render', () => {
    mockPreRegistrationMode = true;
    render();
    expect(renderedSources).not.toContain('all');
    expect(currentSource()).toBe('owner');
  });

  it('keeps a selection when re-rendering with the mode unchanged', () => {
    const renderer = render();
    act(() => setSource('joined'));
    rerenderWithMode(renderer, false);
    expect(currentSource()).toBe('joined');
  });

  it('moves onto Owned when pre-registration mode turns on', () => {
    const renderer = render();
    act(() => setSource('joined'));
    rerenderWithMode(renderer, true);
    expect(currentSource()).toBe('owner');
  });

  it('moves onto All when pre-registration mode turns off', () => {
    mockPreRegistrationMode = true;
    const renderer = render();
    rerenderWithMode(renderer, false);
    expect(currentSource()).toBe('all');
  });

  it('holds on Owned whatever is requested in pre-registration mode', () => {
    mockPreRegistrationMode = true;
    render();
    act(() => setSource('all'));
    expect(currentSource()).toBe('owner');
  });

  it('leaves the Cancelled filter off by default, and counts it as an active filter', () => {
    render();
    expect(filters.lfgCancelledFilter).toBe(false);
    expect(filters.anyLfgFilterActive).toBe(false);
    act(() => filters.setLfgCancelledFilter(true));
    expect(filters.anyLfgFilterActive).toBe(true);
  });

  it('clears Cancelled with the other filters', () => {
    render();
    act(() => filters.setLfgCancelledFilter(true));
    act(() => filters.clearLfgFilters());
    expect(filters.lfgCancelledFilter).toBe(false);
    expect(filters.anyLfgFilterActive).toBe(false);
  });

  it('keeps Favorites and Unread when switching sources', () => {
    render();
    act(() => filters.setLfgFavoriteFilter(true));
    act(() => filters.setLfgOnlyNew(true));
    act(() => setSource('joined'));
    act(() => setSource('all'));
    expect(filters.lfgFavoriteFilter).toBe(true);
    expect(filters.lfgOnlyNew).toBe(true);
  });
});
