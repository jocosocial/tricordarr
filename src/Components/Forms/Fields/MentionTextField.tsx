import PasteInput, {type PasteInputProps, type PasteTextInputInstance} from '@mattermost/react-native-paste-input';
import {useField} from 'formik';
import React, {createContext, useCallback, useContext, useEffect, useMemo, useRef} from 'react';
import type {StyleProp, TextInputInstance, ViewStyle} from 'react-native';
import {type PatternsConfig, type TriggersConfig, useMentions} from 'react-native-controlled-mentions';

import {ContentPostEmojiSuggestionsView} from '#src/Components/Views/Content/ContentPostEmojiSuggestionsView';
import {ContentPostMentionSuggestionsView} from '#src/Components/Views/Content/ContentPostMentionSuggestionsView';
import {useEmojiCatalog} from '#src/Context/Contexts/EmojiCatalogContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {createLogger} from '#src/Libraries/Logger';
import {buildCustomEmojiPattern} from '#src/Libraries/Reactions/EmojiTokenPattern';
import {loadShortcodeEmoji} from '#src/Libraries/Reactions/UnicodeEmoji';
import type {UserHeader} from '#src/Structs/ControllerStructs';

const logger = createLogger('MentionTextField.tsx');

type MentionTriggerProps = React.ComponentProps<typeof ContentPostMentionSuggestionsView>;

interface MentionTextFieldContextType {
  /** Props from useMentions that drive the TextInput (onChangeText, onSelectionChange, children). */
  textInputProps: ReturnType<typeof useMentions>['textInputProps'];
  /** Its keyword is undefined while no @mention is being typed. */
  mentionTriggerProps?: MentionTriggerProps;
  /** The only accounts to suggest. Unset searches every user. */
  mentionCandidates?: UserHeader[];
  /** Its keyword is undefined while no `:shortcode` is being typed. */
  emojiTriggerProps?: MentionTriggerProps;
  setInputRefs: (node: TextInputInstance | null) => void;
  onBlur: () => void;
}

const MentionTextFieldContext = createContext<MentionTextFieldContextType | undefined>(undefined);

/**
 * Reads the mention wiring published by MentionTextFieldProvider. Throws rather than degrading
 * silently, since a field rendered outside the provider would look fine but never suggest.
 */
export const useMentionTextFieldContext = () => {
  const context = useContext(MentionTextFieldContext);
  if (!context) {
    throw new Error('MentionTextField components must be rendered inside a MentionTextFieldProvider.');
  }
  return context;
};

interface MentionTextFieldProviderProps {
  name: string;
  /**
   * Configures the '@' trigger. When false no suggestions are offered and no mention markup can
   * be produced, leaving anything the user types starting with '@' as plain text. Required
   * rather than defaulted so each composer states which it wants.
   */
  enableMentions: boolean;
  /** Limits @mention suggestions to these accounts. Unset searches every user. */
  mentionCandidates?: UserHeader[];
  /**
   * Only @user mentions are special. Hashtags and links are left as plain text, with none of their
   * styling, for a field that holds a name or username rather than a post.
   */
  usersOnly?: boolean;
  /**
   * Receives the underlying TextInput so callers can focus it or move the caret. Needed
   * when something outside the form writes into the field, since the user is otherwise
   * left with text they cannot type after.
   */
  inputRef?: React.MutableRefObject<TextInputInstance | null>;
  children: React.ReactNode;
}

/**
 * Owns the @mention/#hashtag wiring for a Formik text field and publishes it to
 * MentionTextFieldSuggestions and MentionTextField below it.
 *
 * These are split rather than rendered as one unit because the suggestion list and the input
 * belong at different places in the layout: the list needs the composer's full width, while the
 * input sits in a row flanked by the insert and submit buttons. The hooks here need Formik
 * context, so this has to be a component inside <Formik>, not a hook the form itself calls.
 */
export const MentionTextFieldProvider = ({
  name,
  enableMentions,
  mentionCandidates,
  usersOnly = false,
  inputRef,
  children,
}: MentionTextFieldProviderProps) => {
  const {commonStyles} = useStyles();
  const {theme} = useAppTheme();
  const {customEmoji} = useEmojiCatalog();
  const [field, _, helpers] = useField<string>(name);
  const textInputRef = useRef<TextInputInstance | null>(null);

  // The Unicode shortcode data is a large lazy import. Starting it when the composer appears, rather
  // than on the first `:xx`, means the suggestions are ready by the time someone types them.
  useEffect(() => {
    if (!usersOnly) {
      loadShortcodeEmoji().catch((error: unknown) => logger.error('Failed to preload emoji shortcodes', error));
    }
  }, [usersOnly]);
  const pendingMentionInsertionRef = useRef<boolean>(false);

  /**
   * Fans the input out to the caller's ref as well as the local one. Stable so React
   * doesn't detach and reattach it on every render, which would leave the caller's ref
   * momentarily null.
   */
  const callerInputRef = inputRef;
  const setInputRefs = useCallback(
    (node: TextInputInstance | null) => {
      textInputRef.current = node;
      if (callerInputRef) {
        callerInputRef.current = node;
      }
    },
    [callerInputRef],
  );

  const triggersConfig: TriggersConfig<'mention' | 'hashtag' | 'emoji'> = useMemo(() => {
    const config: Partial<TriggersConfig<'mention' | 'hashtag' | 'emoji'>> = {};
    if (!usersOnly) {
      // The ':' trigger only supplies the typed keyword. Its pattern never matches, so no styled part
      // is ever parsed and the chosen emoji is stored as plain text (see getTriggerValue).
      config.emoji = {
        trigger: ':',
        allowedSpacesCount: 0,
        pattern: /(?!)/g,
        getTriggerData: original => ({original, trigger: ':', name: original, id: original}),
        getTriggerValue: suggestion => suggestion.id,
        getPlainString: data => data.original,
      };
      config.hashtag = {
        trigger: '#',
        allowedSpacesCount: 0,
        textStyle: commonStyles.bold,
      };
    }
    if (enableMentions) {
      config.mention = {
        trigger: '@',
        textStyle: commonStyles.bold,
      };
    }
    // The library types a trigger config as a complete Record, but only populates triggers.<name>
    // while that trigger is actually active, so consumers already treat the entries as optional
    // (see the triggers.mention checks below). Omitting one here is what turns the trigger off.
    return config as TriggersConfig<'mention' | 'hashtag' | 'emoji'>;
  }, [commonStyles.bold, enableMentions, usersOnly]);

  const emojiTextStyle = useMemo(
    () => ({...commonStyles.bold, color: theme.colors.primary}),
    [commonStyles.bold, theme.colors.primary],
  );

  const patternsConfig = useMemo<PatternsConfig>(() => {
    const config: PatternsConfig = {};
    if (usersOnly) {
      return config;
    }
    // A custom emoji can't be drawn inside a native TextInput, so it stays a `:name:` token. Highlighting
    // the known ones shows where the image will appear once the post is sent.
    const customEmojiPattern = buildCustomEmojiPattern(customEmoji);
    if (customEmojiPattern) {
      config.customEmoji = {pattern: customEmojiPattern, textStyle: emojiTextStyle};
    }
    config.url = {
      pattern:
        /(https?:\/\/(?:www\.|(?!www))[a-zA-Z0-9][a-zA-Z0-9-]+[a-zA-Z0-9]\.[^\s]{2,}|www\.[a-zA-Z0-9][a-zA-Z0-9-]+[a-zA-Z0-9]\.[^\s]{2,}|https?:\/\/(?:www\.|(?!www))[a-zA-Z0-9]+\.[^\s]{2,}|www\.[a-zA-Z0-9]+\.[^\s]{2,})/gi,
      textStyle: commonStyles.linkText,
    };
    return config;
  }, [commonStyles.linkText, customEmoji, emojiTextStyle, usersOnly]);

  /**
   * Some AI code bloat but it works. Needed to add a space after a mention is inserted.
   */
  const handleChange = useCallback(
    (text: string) => {
      void helpers.setValue(text);
      // If we're expecting a mention insertion and the text doesn't end with a space, add one
      if (pendingMentionInsertionRef.current && text && !text.endsWith(' ')) {
        pendingMentionInsertionRef.current = false;
        // Use requestAnimationFrame to ensure the text update is complete
        requestAnimationFrame(() => {
          const newText = text + ' ';
          void helpers.setValue(newText);
          // Move cursor to end after adding space
          if (textInputRef.current) {
            textInputRef.current.setNativeProps({
              selection: {start: newText.length, end: newText.length},
            });
          }
        });
      }
    },
    [helpers],
  );

  const {textInputProps, triggers} = useMentions({
    value: field.value,
    onChange: handleChange,
    triggersConfig,
    patternsConfig,
  });

  // Wrap onSelect to add space after mention insertion
  const wrappedOnSelect = useMemo(() => {
    if (!triggers.mention?.onSelect) {
      return (_mention: {id: string; name: string}) => {
        // Fallback if onSelect is not available
      };
    }
    const originalOnSelect = triggers.mention.onSelect;
    return (mention: {id: string; name: string}) => {
      // Mark that we're inserting a mention
      pendingMentionInsertionRef.current = true;
      // Call the original onSelect to insert the mention
      originalOnSelect(mention);
      // Inserting the mention leaves the input without focus. On Android that hands focus to whichever
      // other input comes first, which is a visible jump in a form with several. Take it back once the
      // insertion has settled.
      requestAnimationFrame(() => textInputRef.current?.focus());
    };
  }, [triggers.mention]);

  const mentionTriggerProps = useMemo(() => {
    if (!triggers.mention) {
      return undefined;
    }
    return {
      ...triggers.mention,
      onSelect: wrappedOnSelect,
    };
  }, [triggers.mention, wrappedOnSelect]);

  const emojiOnSelect = triggers.emoji?.onSelect;
  const emojiTriggerProps = useMemo(() => {
    if (!triggers.emoji || !emojiOnSelect) {
      return undefined;
    }
    return {
      ...triggers.emoji,
      onSelect: (emoji: {id: string; name: string}) => {
        // Same trailing space and focus handling as a mention.
        pendingMentionInsertionRef.current = true;
        emojiOnSelect(emoji);
        requestAnimationFrame(() => textInputRef.current?.focus());
      },
    };
  }, [triggers.emoji, emojiOnSelect]);

  const onBlur = useCallback(() => helpers.setTouched(true, true), [helpers]);

  const contextValue = useMemo(
    () => ({textInputProps, mentionTriggerProps, mentionCandidates, emojiTriggerProps, setInputRefs, onBlur}),
    [textInputProps, mentionTriggerProps, mentionCandidates, emojiTriggerProps, setInputRefs, onBlur],
  );

  return <MentionTextFieldContext.Provider value={contextValue}>{children}</MentionTextFieldContext.Provider>;
};

interface MentionTextFieldSuggestionsProps {
  /**
   * Place the list below its input instead of above it. The list orders itself for where it sits, so
   * the best matches are nearest the input either way; put it on the matching side of the input.
   */
  below?: boolean;
}

/**
 * The @mention or :emoji suggestion list for the enclosing provider's field. Renders nothing unless
 * one is being typed. Place this where it can occupy the composer's full width.
 */
export const MentionTextFieldSuggestions = ({below = false}: MentionTextFieldSuggestionsProps) => {
  const {mentionTriggerProps, mentionCandidates, emojiTriggerProps} = useMentionTextFieldContext();

  // The library fills in every trigger and leaves keyword undefined while that trigger is idle.
  if (mentionTriggerProps?.keyword != null) {
    return <ContentPostMentionSuggestionsView {...mentionTriggerProps} candidates={mentionCandidates} below={below} />;
  }
  if (emojiTriggerProps?.keyword != null) {
    return <ContentPostEmojiSuggestionsView {...emojiTriggerProps} below={below} />;
  }
  return null;
};

interface MentionTextFieldProps {
  testID: string;
  style?: StyleProp<ViewStyle>;
  /** Receives files (images, etc) pasted into the field. Text pastes edit the field as usual. */
  onPaste?: PasteInputProps['onPaste'];
}

/**
 * The text input for the enclosing provider's field. It is a PasteInput rather than a plain
 * TextInput so that an image on the clipboard can be pasted straight into the composer.
 */
export const MentionTextField = ({testID, style, onPaste}: MentionTextFieldProps) => {
  const {textInputProps, setInputRefs, onBlur} = useMentionTextFieldContext();

  // PasteInput hands back the TextInput itself on iOS and a TextInput-compatible host instance
  // on Android, so the rest of the app keeps treating the ref as a TextInput.
  const setPasteInputRefs = setInputRefs as unknown as React.Ref<PasteTextInputInstance>;

  return (
    <PasteInput
      testID={testID}
      ref={setPasteInputRefs}
      onPaste={onPaste}
      // The textInputProps provides onChangeText and onSelectionChange.
      {...textInputProps}
      style={style}
      onBlur={onBlur}
      multiline={true}
      underlineColorAndroid={'transparent'}
    />
  );
};
