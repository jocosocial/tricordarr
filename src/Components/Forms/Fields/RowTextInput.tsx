import React, {type Ref, useMemo} from 'react';
import {StyleSheet, TextInput, type TextInputInstance, type TextInputProps} from 'react-native';

import {useGroupRowStacked} from '#src/Components/Lists/RowGroup';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useRenderedTextScale} from '#src/Context/Contexts/TextScaleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {styleDefaults} from '#src/Context/Providers/StyleProvider';
import {withAlpha} from '#src/Libraries/Layout/NavRail';
import {isAndroid, isIOS} from '#src/Libraries/Platform/Detection';

/** Height of a line of input text, as a multiple of its font size. */
const LINE_HEIGHT_RATIO = 1.3;

/** How solid the selection is on Android, where its color is not blended for us. */
const SELECTION_ALPHA_ANDROID = 0.3;

/** Width of an inline input, as a multiple of its font size. Fits a number of about ten digits. */
const INLINE_WIDTH_RATIO = 6;

export interface RowTextInputProps extends Omit<TextInputProps, 'style' | 'editable'> {
  disabled?: boolean;
  /** A short value on the right of its label. See `FieldRow`. */
  inline?: boolean;
  inputRef?: Ref<TextInputInstance>;
}

/**
 * A text input with no border of its own, for a row of a `RowGroup`. It takes `children` in place of `value`, for text
 * that is styled in parts.
 *
 * `numberOfLines` is the least height of a multiline input, which then grows to show all of its text. It is not
 * handed to the native input: Android would fix the height at that many lines and scroll the rest inside it.
 */
export const RowTextInput = ({
  disabled = false,
  inline = false,
  inputRef,
  multiline = false,
  numberOfLines = 1,
  secureTextEntry = false,
  ...props
}: RowTextInputProps) => {
  const {commonStyles} = useStyles();
  const {theme} = useAppTheme();
  const scale = useRenderedTextScale();
  const stacked = useGroupRowStacked();
  const isBeside = inline && !stacked;
  const lineHeight = Math.ceil(styleDefaults.fontSize * scale * LINE_HEIGHT_RATIO);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        input: {
          ...commonStyles.fontSizeDefault,
          color: disabled ? theme.colors.onSurfaceDisabled : theme.colors.onBackground,
          margin: 0,
          padding: 0,
          minHeight: lineHeight * numberOfLines,
          textAlignVertical: multiline ? 'top' : 'center',
          ...(isBeside ? {width: styleDefaults.fontSize * scale * INLINE_WIDTH_RATIO, textAlign: 'right'} : undefined),
          // An unfocused secure field on iOS lets a value wider than itself spill out.
          ...(secureTextEntry ? commonStyles.overflowHidden : undefined),
        },
      }),
    [commonStyles, disabled, isBeside, lineHeight, multiline, numberOfLines, scale, secureTextEntry, theme],
  );

  return (
    <TextInput
      ref={inputRef}
      placeholderTextColor={disabled ? theme.colors.onSurfaceDisabled : theme.colors.onSurfaceVariant}
      // Android draws the selection in exactly this color, over the text, so there it has to be see-through.
      selectionColor={isAndroid ? withAlpha(theme.colors.primary, SELECTION_ALPHA_ANDROID) : theme.colors.primary}
      selectionHandleColor={theme.colors.primary}
      cursorColor={theme.colors.primary}
      underlineColorAndroid={'transparent'}
      // Without clipping, an unfocused secure field on iOS wraps a long value onto a second line.
      lineBreakModeIOS={secureTextEntry && isIOS ? 'clip' : undefined}
      {...props}
      multiline={multiline}
      // Scrolling inside a field that sits in a scrolling form is hard to use, so the field grows instead.
      scrollEnabled={!multiline}
      secureTextEntry={secureTextEntry}
      editable={!disabled}
      style={styles.input}
    />
  );
};
