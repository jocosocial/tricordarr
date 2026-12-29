import {useContext, useEffect, useLayoutEffect, useMemo, useRef} from 'react';
import type {NativeSyntheticEvent} from 'react-native';

import {KeyboardSubmitContext} from '#src/Context/Contexts/KeyboardSubmitContext';
import {KeyboardSubmit, type KeyboardSubmitActionRef} from '#src/Libraries/Keyboard/KeyboardSubmit';

/**
 * A part of the screen whose inputs share what Cmd+Return does. Spread `focusProps` on the input, or on a View around
 * several, and publish `actionRef` to the submit button inside it.
 */
export const useKeyboardSubmitScope = () => {
  const actionRef: KeyboardSubmitActionRef = useRef<(() => void) | undefined>(undefined);

  useEffect(() => () => KeyboardSubmit.release(actionRef), []);

  const focusProps = useMemo(
    () => ({
      onFocus: (event: NativeSyntheticEvent<unknown>) => KeyboardSubmit.focus(actionRef, event.nativeEvent),
      onBlur: () => KeyboardSubmit.release(actionRef),
    }),
    [],
  );

  return {actionRef, focusProps};
};

/**
 * Makes `action` what Cmd+Return does in the scope that owns `actionRef`. The action must apply the same guards as
 * the control it stands in for.
 */
const useKeyboardSubmitRegistration = (actionRef: KeyboardSubmitActionRef | undefined, action?: () => void) => {
  useLayoutEffect(() => {
    if (!actionRef || !action) {
      return;
    }
    actionRef.current = action;
    return () => {
      actionRef.current = undefined;
    };
  });
};

/**
 * For a submit button: Cmd+Return in the enclosing form presses it, unless it is disabled. Only the one button that
 * submits the form opts in, and only where that is the obvious meaning of the key.
 */
export const useKeyboardSubmitButton = (enabled: boolean, disabled: boolean, onPress: () => void) => {
  const action = () => {
    if (!disabled) {
      onPress();
    }
  };
  useKeyboardSubmitRegistration(useContext(KeyboardSubmitContext), enabled ? action : undefined);
};

/** For an input that saves or searches by itself, without a form around it. Spread the result on the input. */
export const useKeyboardSubmit = (action: () => void) => {
  const {actionRef, focusProps} = useKeyboardSubmitScope();
  useKeyboardSubmitRegistration(actionRef, action);
  return focusProps;
};
