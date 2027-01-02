import React, {type ReactNode, type Ref, useCallback, useId, useRef, useState} from 'react';
import type {BlurEvent, FocusEvent, TextInputInstance} from 'react-native';

import {FieldRow} from '#src/Components/Forms/Fields/FieldRow';
import {RowTextInput, type RowTextInputProps} from '#src/Components/Forms/Fields/RowTextInput';
import {isAndroid} from '#src/Libraries/Platform/Detection';

interface TextInputRowProps extends RowTextInputProps {
  label?: string;
  helperText?: string;
  errorText?: string;
  right?: ReactNode;
}

/** Hands a node to a ref of either kind. */
const assignRef = (ref: Ref<TextInputInstance> | undefined, node: TextInputInstance | null) => {
  if (typeof ref === 'function') {
    ref(node);
  } else if (ref) {
    ref.current = node;
  }
};

/**
 * A labelled text input that is a row of a `RowGroup`. Presentational only (no Formik); `TextField` binds it to a
 * field. A tap anywhere in the row focuses the input.
 */
export const TextInputRow = ({
  label,
  helperText,
  errorText,
  right,
  inline,
  disabled,
  inputRef,
  onFocus,
  onBlur,
  ...inputProps
}: TextInputRowProps) => {
  const [focused, setFocused] = useState(false);
  const labelID = useId();
  const localRef = useRef<TextInputInstance | null>(null);

  // Stable, so React doesn't detach and reattach the caller's ref on every render.
  const setRefs = useCallback(
    (node: TextInputInstance | null) => {
      localRef.current = node;
      assignRef(inputRef, node);
    },
    [inputRef],
  );

  /**
   * Marks the row focused. An inline value is short and right-aligned, so a tap beside it would leave the cursor in
   * front of it, where there is nothing to erase: the cursor goes to the end instead. Selecting the value on focus
   * is not an option, because Android selects it again when the row's error line appears, and the next key replaces it.
   */
  const handleFocus = (event: FocusEvent) => {
    setFocused(true);
    if (inline && typeof inputProps.value === 'string') {
      localRef.current?.setSelection(inputProps.value.length, inputProps.value.length);
    }
    onFocus?.(event);
  };

  const handleBlur = (event: BlurEvent) => {
    setFocused(false);
    onBlur?.(event);
  };

  return (
    <FieldRow
      label={label}
      labelNativeID={labelID}
      helperText={helperText}
      errorText={errorText}
      inline={inline}
      focused={focused}
      disabled={disabled}
      right={right}
      onPress={() => localRef.current?.focus()}>
      <RowTextInput
        // A label set on an Android input is read instead of its text, so there it points at the label's text.
        {...(isAndroid ? {accessibilityLabelledBy: labelID} : {accessibilityLabel: label})}
        {...inputProps}
        inline={inline}
        disabled={disabled}
        inputRef={setRefs}
        onFocus={handleFocus}
        onBlur={handleBlur}
      />
    </FieldRow>
  );
};
