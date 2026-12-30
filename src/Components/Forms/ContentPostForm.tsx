import {Formik, type FormikHelpers, type FormikProps, useFormikContext} from 'formik';
import React, {useEffect, useMemo} from 'react';
import {ScrollView, type StyleProp, StyleSheet, type TextInputInstance, View, type ViewStyle} from 'react-native';
import {useKeyboardState} from 'react-native-keyboard-controller';
import {IconButton} from 'react-native-paper';
import * as Yup from 'yup';

import {SubmitIconButton} from '#src/Components/Buttons/IconButtons/SubmitIconButton';
import {ContentPostDraftSync} from '#src/Components/Forms/ContentPostDraftSync';
import {EmojiPickerField} from '#src/Components/Forms/Fields/EmojiPickerField';
import {
  MentionTextField,
  MentionTextFieldProvider,
  MentionTextFieldSuggestions,
} from '#src/Components/Forms/Fields/MentionTextField';
import {ContentInsertMenuView} from '#src/Components/Views/Content/ContentInsertMenuView';
import {ContentInsertPhotosView} from '#src/Components/Views/Content/ContentInsertPhotosView';
import {ContentPostLengthView} from '#src/Components/Views/Content/ContentPostLengthView';
import {useConfig} from '#src/Context/Contexts/ConfigContext';
import {useElevation} from '#src/Context/Contexts/ElevationContext';
import {useImage} from '#src/Context/Contexts/ImageContext';
import {KeyboardSubmitContext} from '#src/Context/Contexts/KeyboardSubmitContext';
import {useScreenBottomInset} from '#src/Context/Contexts/ScreenBottomInsetContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useTextScale} from '#src/Context/Contexts/TextScaleContext';
import {AppIcons} from '#src/Enums/Icons';
import {PrivilegedUserAccounts} from '#src/Enums/UserAccessLevel';
import {useContentImageAttachment} from '#src/Hooks/Image/useContentImageAttachment';
import {useKeyboardSubmitScope} from '#src/Hooks/Keyboard/useKeyboardSubmit';
import {createLogger} from '#src/Libraries/Logger';
import type {ComposerDraftTarget} from '#src/Libraries/Storage/ComposerDraftStorage';
import {saveImageQueryToLocal} from '#src/Libraries/Storage/ImageStorage';
import {getMentionPlainText} from '#src/Libraries/Users/MentionCandidates';
import type {PostContentData, UserHeader} from '#src/Structs/ControllerStructs';

const logger = createLogger('ContentPostForm.tsx');

/**
 * Maps the current elevation account to the privilege flags the API expects on a post.
 */
const getPrivilegeFlags = (asPrivilegedUser?: keyof typeof PrivilegedUserAccounts) => ({
  postAsModerator: asPrivilegedUser === PrivilegedUserAccounts.moderator,
  postAsTwitarrTeam: asPrivilegedUser === PrivilegedUserAccounts.TwitarrTeam,
  postAsCommunitySupport: asPrivilegedUser === PrivilegedUserAccounts.CommunitySupport,
});

/**
 * Copies current elevation into Formik privilege flags without reinitializing the form
 * (which would wipe typed text and attached photos). See #152 / #525.
 */
const ElevationPrivilegeSync = () => {
  const {setFieldValue} = useFormikContext<PostContentData>();
  const {asPrivilegedUser} = useElevation();

  useEffect(() => {
    logger.debug('Updating privilege user Formik context.');
    const flags = getPrivilegeFlags(asPrivilegedUser);
    void setFieldValue('postAsModerator', flags.postAsModerator);
    void setFieldValue('postAsTwitarrTeam', flags.postAsTwitarrTeam);
    void setFieldValue('postAsCommunitySupport', flags.postAsCommunitySupport);
  }, [asPrivilegedUser, setFieldValue]);

  return null;
};

interface ContentPostTextFieldProps {
  enablePhotos: boolean;
  maxPhotos: number;
  style?: StyleProp<ViewStyle>;
}

/**
 * The composer's text input, with images pasted into it attached to the post. A component
 * rather than inline markup because attaching needs the Formik context of the form around it.
 */
const ContentPostTextField = ({enablePhotos, maxPhotos, style}: ContentPostTextFieldProps) => {
  const {attachPastedFiles} = useContentImageAttachment({maxPhotos, enablePhotos});

  return <MentionTextField testID={'contentPostText-input'} style={style} onPaste={attachPastedFiles} />;
};

interface ContentPostFormProps {
  /**
   * Handler for the submit action. This MUST return a promise that covers the network
   * request (use `mutation.mutateAsync()`, not `mutation.mutate()`). Formik keeps
   * `isSubmitting` true until the returned promise settles, which is what keeps the submit
   * button spinning and disabled for the real lifetime of the request. Returning early
   * (or firing a mutation and returning) re-enables the button while the post is still in
   * flight, which produces duplicate posts on a laggy network. See #533.
   */
  onSubmit: (values: PostContentData, formikBag: FormikHelpers<PostContentData>) => void | Promise<void>;
  formRef?: React.RefObject<FormikProps<PostContentData> | null>;
  onPress?: () => void;
  overrideSubmitting?: boolean;
  enablePhotos?: boolean;
  /**
   * Offer @mention suggestions from every user and insert mention markup. A composer with neither this nor
   * `mentionCandidates` leaves '@' as plain text.
   */
  enableMentions?: boolean;
  /**
   * Offer @mention suggestions from only these accounts, for a chat's composer. The length limit then counts
   * the text as posted rather than with its mention markup. The submit handler must post that plain text.
   */
  mentionCandidates?: UserHeader[];
  maxLength?: number;
  maxPhotos?: number;
  initialValues?: PostContentData;
  disabled?: boolean;
  /** Receives the text input, so callers can focus it after writing into the form. */
  inputRef?: React.MutableRefObject<TextInputInstance | null>;
  /**
   * Keeps the unsent text and photos as a draft for this thread or chat, restored when the composer next opens
   * empty. Leave unset for a composer with nothing to attach a draft to (a new thread, an edit). The draft is
   * deleted by the mutation that posts it, not by this form.
   */
  draftTarget?: ComposerDraftTarget;
}

/**
 * The composer pinned below a chat, a thread or a new post. It spans the width it is given: chats and threads give it
 * the whole screen or pane, as their posts have, and a screen that keeps its composer in the reading column wraps it
 * in `ContentColumnView`.
 *
 * https://formik.org/docs/guides/react-native
 */
export const ContentPostForm = ({
  onSubmit,
  formRef,
  onPress,
  overrideSubmitting,
  enablePhotos = true,
  enableMentions = false,
  mentionCandidates,
  maxLength = 500,
  maxPhotos = 1,
  initialValues,
  disabled = false,
  inputRef,
  draftTarget,
}: ContentPostFormProps) => {
  const {commonStyles} = useStyles();
  const {asPrivilegedUser} = useElevation();
  const {appConfig} = useConfig();
  const [insertMenuVisible, setInsertMenuVisible] = React.useState(false);
  const [emojiPickerVisible, setEmojiPickerVisible] = React.useState(false);
  const {fromData} = useImage();
  const {actionRef, focusProps} = useKeyboardSubmitScope();

  /**
   * Saves camera photos if needed, then submits with privilege flags taken from
   * elevation rather than stale Formik state.
   *
   * The onSubmit result is awaited so that the promise this returns resolves only once the
   * caller's network request has settled. Formik clears isSubmitting on that resolution, so
   * failing to await here drops the spinner (and re-enables the button) mid-request. See #533.
   */
  const handleSubmitWithPhotoSave = async (values: PostContentData, formikBag: FormikHelpers<PostContentData>) => {
    // Save photos taken with camera to camera roll if enabled
    if (enablePhotos && appConfig.userPreferences.autosavePhotos) {
      for (const imageData of values.images) {
        // Only save images that were taken with the camera (_shouldSaveToRoll flag)
        // This avoids re-saving images picked from the gallery
        if (imageData.image && imageData._shouldSaveToRoll) {
          await saveImageQueryToLocal(fromData(imageData.image));
        }
      }
    }

    await onSubmit(
      {
        ...values,
        ...getPrivilegeFlags(asPrivilegedUser),
      },
      formikBag,
    );
  };

  /**
   * The text the length limit applies to.
   */
  const getCountedText = (text: string) => (mentionCandidates ? getMentionPlainText(text) : text);

  const validationSchema = Yup.object().shape({
    text: Yup.string()
      .required('Post is required.')
      .min(1, 'Post cannot be empty.')
      .test('maxLength', 'Post must be less than 500 characters.', value => getCountedText(value).length <= maxLength)
      .test('maxLines', 'Post must be less than 25 lines', value => {
        return value.split(/\r\n|\r|\n/).length <= 25;
      }),
  });

  const defaultInitialValues: PostContentData = {
    images: [],
    ...getPrivilegeFlags(asPrivilegedUser),
    text: '',
  };

  const {followsDevice, scale, toToken} = useTextScale();
  const bottomInset = useScreenBottomInset();
  const keyboardVisible = useKeyboardState(state => state.isVisible);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        formOuterContainer: {
          maxHeight: 300 * scale, // 300 seemed good at the base text size; grows with it
          // Clears the home indicator on a tablet without a bottom bar. The keyboard covers that inset, and the
          // surrounding KeyboardAvoidingView already rests the composer on the keyboard, so none while it shows.
          paddingBottom: keyboardVisible ? 0 : bottomInset,
        },
        formContainer: {
          ...commonStyles.flexColumn,
        },
        formView: {
          ...commonStyles.flexRow,
          ...commonStyles.marginVerticalSmall,
        },
        inputWrapperView: {
          ...commonStyles.flex,
          ...commonStyles.justifyCenter,
          ...commonStyles.flexColumn,
        },
        input: {
          ...commonStyles.roundedBorderLarge,
          ...commonStyles.paddingHorizontal,
          ...commonStyles.secondaryContainer,
          ...commonStyles.onSecondaryContainer,
          // Needed for iOS
          ...commonStyles.paddingVerticalSmall,
          // At Default the input keeps the platform's own size, as before the text size setting existed.
          ...(followsDevice ? {} : {fontSize: toToken(16)}),
        },
        lengthHintContainer: {
          ...commonStyles.flexRow,
          ...commonStyles.justifyCenter,
          ...commonStyles.marginBottomSmall,
        },
        inputWrapperViewSide: {
          ...commonStyles.flexColumn,
          ...commonStyles.flexEnd,
        },
      }),
    [bottomInset, commonStyles, followsDevice, keyboardVisible, scale, toToken],
  );

  const handleInsertPress = () => {
    if (emojiPickerVisible || insertMenuVisible) {
      setEmojiPickerVisible(false);
      setInsertMenuVisible(false);
      return;
    }
    setInsertMenuVisible(!insertMenuVisible);
  };

  // https://formik.org/docs/api/withFormik
  // https://www.programcreek.com/typescript/?api=formik.FormikHelpers
  // https://formik.org/docs/guides/react-native
  //
  // This uses the native TextInput rather than Paper since Paper's was way more
  // annoying to try and stylize for this use.
  // At least I used to until I switched to the MentionsInput.
  //
  // MentionTextFieldSuggestions sits above the input row, not inside it, so the suggestions get the composer's full
  // width.
  return (
    <Formik
      innerRef={formRef}
      initialValues={initialValues || defaultInitialValues}
      onSubmit={handleSubmitWithPhotoSave}
      validationSchema={validationSchema}>
      {({handleSubmit, values, isSubmitting, dirty, isValid}) => (
        <KeyboardSubmitContext.Provider value={actionRef}>
          <View style={styles.formOuterContainer} {...focusProps}>
            <ElevationPrivilegeSync />
            {draftTarget && <ContentPostDraftSync target={draftTarget} maxPhotos={maxPhotos} />}
            <ScrollView keyboardShouldPersistTaps={'always'} bounces={false} scrollsToTop={false}>
              <MentionTextFieldProvider
                name={'text'}
                enableMentions={enableMentions || !!mentionCandidates}
                mentionCandidates={mentionCandidates}
                inputRef={inputRef}>
                <View style={styles.formContainer}>
                  {emojiPickerVisible && <EmojiPickerField />}
                  <ContentInsertMenuView
                    enablePhotos={enablePhotos}
                    visible={insertMenuVisible}
                    setVisible={setInsertMenuVisible}
                    setEmojiVisible={setEmojiPickerVisible}
                    maxPhotos={maxPhotos}
                  />
                  <MentionTextFieldSuggestions />
                  <View style={styles.formView}>
                    <View style={styles.inputWrapperViewSide}>
                      <IconButton
                        testID={'contentPostInsert-button'}
                        icon={emojiPickerVisible || insertMenuVisible ? AppIcons.insertClose : AppIcons.insert}
                        onPress={handleInsertPress}
                      />
                    </View>
                    <View style={styles.inputWrapperView}>
                      <ContentPostTextField enablePhotos={enablePhotos} maxPhotos={maxPhotos} style={styles.input} />
                      <ContentInsertPhotosView />
                    </View>
                    <View style={styles.inputWrapperViewSide}>
                      <SubmitIconButton
                        disabled={disabled || !values.text || !isValid}
                        submitting={overrideSubmitting || isSubmitting}
                        onPress={onPress || handleSubmit}
                        withPrivilegeColors={true}
                        testID={'contentPostSubmit-button'}
                        keyboardSubmit={true}
                      />
                    </View>
                  </View>
                  {dirty && <ContentPostLengthView content={getCountedText(values.text)} maxChars={maxLength} />}
                </View>
              </MentionTextFieldProvider>
            </ScrollView>
          </View>
        </KeyboardSubmitContext.Provider>
      )}
    </Formik>
  );
};
