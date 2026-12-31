import React, {type PropsWithChildren, useContext} from 'react';
import {View, type ViewStyle} from 'react-native';

import {KeyboardSubmitContext} from '#src/Context/Contexts/KeyboardSubmitContext';
import {useKeyboardSubmitScope} from '#src/Hooks/Keyboard/useKeyboardSubmit';

interface KeyboardSubmitScopeProps extends PropsWithChildren {
  style?: ViewStyle;
}

/**
 * Lets Cmd+Return in any field inside it press the submit button inside it. Within another scope it is only a view, so
 * the pieces of one form share the form's scope.
 */
export const KeyboardSubmitScope = ({style, children}: KeyboardSubmitScopeProps) => {
  const enclosingRef = useContext(KeyboardSubmitContext);
  const {actionRef, focusProps} = useKeyboardSubmitScope();

  return (
    <KeyboardSubmitContext.Provider value={enclosingRef ?? actionRef}>
      <View style={style} {...(enclosingRef ? undefined : focusProps)}>
        {children}
      </View>
    </KeyboardSubmitContext.Provider>
  );
};
