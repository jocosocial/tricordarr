import React from 'react';
import {act, create} from 'react-test-renderer';

import {FormFactorWidthContext} from '#src/Context/Contexts/FormFactorContext';
import {RailInsetContext} from '#src/Context/Contexts/RailInsetContext';
import {useAvailableWidth} from '#src/Hooks/Layout/useAvailableWidth';

let mockWindowWidth = 834;
let mockListeners: (() => void)[] = [];
jest.mock('#src/Libraries/Layout/WindowSize', () => ({
  getWindowWidth: () => mockWindowWidth,
  subscribeToWindowSize: (listener: () => void) => {
    mockListeners.push(listener);
    return () => {
      mockListeners = mockListeners.filter(existing => existing !== listener);
    };
  },
}));

let seen: number | undefined;
let renders = 0;
const Probe = () => {
  seen = useAvailableWidth();
  renders += 1;
  return null;
};

const resizeTo = (width: number) => {
  mockWindowWidth = width;
  act(() => mockListeners.forEach(listener => listener()));
};

describe('useAvailableWidth', () => {
  beforeEach(() => {
    mockWindowWidth = 834;
    mockListeners = [];
    seen = undefined;
    renders = 0;
  });

  it('is the window width outside any container', () => {
    act(() => {
      create(<Probe />);
    });
    expect(seen).toBe(834);
  });

  it('follows the window as it is resized', () => {
    act(() => {
      create(<Probe />);
    });
    resizeTo(700);
    expect(seen).toBe(700);
  });

  it('does not re-render when the width is unchanged, such as a height-only change', () => {
    act(() => {
      create(<Probe />);
    });
    const before = renders;
    resizeTo(834);
    expect(renders).toBe(before);
  });

  it('is the container width inside a sheet, whatever the window does', () => {
    act(() => {
      create(
        <FormFactorWidthContext.Provider value={480}>
          <Probe />
        </FormFactorWidthContext.Provider>,
      );
    });
    expect(seen).toBe(480);
    resizeTo(1024);
    expect(seen).toBe(480);
  });

  it('is the window less the rail beside the screens', () => {
    act(() => {
      create(
        <RailInsetContext.Provider value={80}>
          <Probe />
        </RailInsetContext.Provider>,
      );
    });
    expect(seen).toBe(754);
    resizeTo(1024);
    expect(seen).toBe(944);
  });

  it('ignores the rail inside a sheet, which measured its own width', () => {
    act(() => {
      create(
        <RailInsetContext.Provider value={80}>
          <FormFactorWidthContext.Provider value={480}>
            <Probe />
          </FormFactorWidthContext.Provider>
        </RailInsetContext.Provider>,
      );
    });
    expect(seen).toBe(480);
  });
});
