import {useFormikContext} from 'formik';
import React, {useEffect} from 'react';

import {UnsavedChangesGuardField} from '#src/Components/Forms/Fields/UnsavedChangesGuardField';
import {useErrorHandler} from '#src/Context/Contexts/ErrorHandlerContext';
import {createLogger} from '#src/Libraries/Logger';

const logger = createLogger('DirtyDetectionField.tsx');

interface DirtyDetectionFieldProps {
  /** The values were saved, so the screen can close without asking. */
  isSaved?: boolean;
  /** Give the form its changes back when the layout mounts it again. For a form that opens beside its list. */
  restore?: boolean;
}

/**
 * Tells the app that a form has unsaved changes, which shows the warning banner, and asks before the screen is left
 * with them (see `UnsavedChangesGuardField`). Draws nothing. It goes inside the `Formik` of a form on a screen.
 */
export const DirtyDetectionField = ({isSaved, restore}: DirtyDetectionFieldProps) => {
  const {setHasUnsavedWork} = useErrorHandler();
  const {dirty} = useFormikContext();

  useEffect(() => {
    logger.debug(`Setting unsaved work to ${dirty}`);
    setHasUnsavedWork(dirty);
  }, [dirty, setHasUnsavedWork]);

  return <UnsavedChangesGuardField isSaved={isSaved} restore={restore} />;
};
