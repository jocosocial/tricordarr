import {useFormikContext} from 'formik';
import React, {useState} from 'react';

import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {TextField} from '#src/Components/Forms/Fields/TextField';
import {FormSection} from '#src/Components/Forms/FormSection';
import {DataFieldListItem} from '#src/Components/Lists/Items/DataFieldListItem';
import {useClientSettings} from '#src/Context/Contexts/ClientSettingsContext';
import {useSnackbar} from '#src/Context/Contexts/SnackbarContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {usePickFile} from '#src/Hooks/UI/usePickFile';
import {assertStickersWithinLimits, countStickers, parseHuntFileJson} from '#src/Libraries/Admin/HuntPuzzles';
import {createLogger} from '#src/Libraries/Logger';
import type {AdminHuntFormValues} from '#src/Types/FormValues';

const logger = createLogger('HuntPuzzlesFields.tsx');

const JSON_MIME_TYPES = ['application/json', 'text/json', 'text/plain'];

/**
 * The puzzles of a new hunt, typed as JSON or loaded from a file. A loaded file is only summarized: its stickers can be
 * megabytes of base64, which must never go into a text field.
 */
export const HuntPuzzlesFields = () => {
  const {values, setValues, isSubmitting} = useFormikContext<AdminHuntFormValues>();
  const {maxImageSize} = useClientSettings();
  const {setSnackbarPayload} = useSnackbar();
  const {theme} = useAppTheme();
  const pickFile = usePickFile('hunt file');
  const [isReading, setIsReading] = useState(false);
  const {puzzlesFile} = values;

  /** Load a hunt file into the form. A file that can't be used changes nothing. */
  const onLoadFile = async () => {
    setIsReading(true);
    try {
      const file = await pickFile(JSON_MIME_TYPES);
      if (!file) {
        return;
      }
      const {title, description, puzzles} = parseHuntFileJson(await file.text());
      assertStickersWithinLimits(puzzles, maxImageSize);
      await setValues(current => ({
        ...current,
        title: current.title || (title ?? ''),
        description: current.description || (description ?? ''),
        puzzlesFile: {
          name: file.name,
          puzzles,
          filledTitle: current.title ? undefined : title,
          filledDescription: current.description ? undefined : description,
        },
      }));
    } catch (error) {
      logger.error('Failed to load hunt file', error);
      setSnackbarPayload({message: error instanceof Error ? error.message : String(error), messageType: 'error'});
    } finally {
      setIsReading(false);
    }
  };

  /** Take the file out of the form, along with the title and description it filled in unless they were edited since. */
  const onRemoveFile = () => {
    void setValues(current => ({
      ...current,
      title: current.title === current.puzzlesFile?.filledTitle ? '' : current.title,
      description: current.description === current.puzzlesFile?.filledDescription ? '' : current.description,
      puzzlesFile: undefined,
    }));
  };

  if (puzzlesFile) {
    return (
      <FormSection title={'Puzzles'}>
        <DataFieldListItem title={'File'} description={puzzlesFile.name} />
        <DataFieldListItem title={'Puzzles'} description={puzzlesFile.puzzles.length} inline={true} />
        <DataFieldListItem title={'Stickers'} description={countStickers(puzzlesFile.puzzles)} inline={true} />
        <PrimaryActionButton
          testID={'huntRemoveFile-button'}
          buttonText={'Remove File'}
          buttonColor={theme.colors.twitarrNegativeButton}
          onPress={onRemoveFile}
          disabled={isSubmitting}
        />
      </FormSection>
    );
  }

  return (
    <FormSection title={'Puzzles'}>
      <TextField
        name={'puzzlesJson'}
        testID={'huntPuzzles-field'}
        label={'Puzzles JSON'}
        multiline={true}
        numberOfLines={8}
        infoText={
          'JSON array of puzzles. Each object needs title, body, and answer. Optional unlockTime (ISO8601), hints (object of strings), and sticker (base64 image). Puzzles and stickers cannot be added after the hunt is created.'
        }
      />
      <PrimaryActionButton
        testID={'huntLoadFile-button'}
        buttonText={'Load from File (.json)'}
        onPress={onLoadFile}
        disabled={isSubmitting}
        isLoading={isReading}
      />
    </FormSection>
  );
};
