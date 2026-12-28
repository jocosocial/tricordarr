import {KeyboardSubmit, type KeyboardSubmitActionRef} from '#src/Libraries/Keyboard/KeyboardSubmit';

describe('KeyboardSubmit', () => {
  const commit = jest.fn();
  let outer: KeyboardSubmitActionRef;
  let inner: KeyboardSubmitActionRef;

  beforeEach(() => {
    commit.mockClear();
    outer = {current: jest.fn()};
    inner = {current: jest.fn()};
    KeyboardSubmit.release(outer);
    KeyboardSubmit.release(inner);
  });

  it('commits when nothing has focus', () => {
    KeyboardSubmit.trigger(commit);
    expect(commit).toHaveBeenCalled();
  });

  it('commits without submitting in a scope that has no action', () => {
    KeyboardSubmit.focus({current: undefined}, {});
    KeyboardSubmit.trigger(commit);
    expect(commit).toHaveBeenCalled();
  });

  it('gives a bubbling focus event to the innermost scope', () => {
    const event = {};
    KeyboardSubmit.focus(inner, event);
    KeyboardSubmit.focus(outer, event);
    KeyboardSubmit.trigger(commit);
    expect(inner.current).toHaveBeenCalled();
    expect(outer.current).not.toHaveBeenCalled();
    expect(commit).not.toHaveBeenCalled();
  });

  it('keeps the newly focused scope when the old one releases late', () => {
    KeyboardSubmit.focus(outer, {});
    KeyboardSubmit.focus(inner, {});
    KeyboardSubmit.release(outer);
    KeyboardSubmit.trigger(commit);
    expect(inner.current).toHaveBeenCalled();
  });
});
