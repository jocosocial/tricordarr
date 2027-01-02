import {useNavigation, usePreventRemove, useRoute} from '@react-navigation/native';
import {type FormikValues, useFormikContext} from 'formik';
import {useEffect, useState} from 'react';

import {alertDiscardChanges} from '#src/Libraries/Alerts/FormAlerts';
import {forgetForm, getRestoredForm, rememberForm} from '#src/Libraries/FormRestoration';
import {resumeNavigationAction} from '#src/Libraries/Navigation';
import {takeLeaveWithoutAsking} from '#src/Libraries/UnsavedWork';

interface UnsavedChangesGuardFieldProps {
  /** The values were saved, so the screen can close without asking. */
  isSaved?: boolean;
  /** Give the form its changes back when the layout mounts it again, as rotating a tablet does. */
  restore?: boolean;
}

/**
 * Keeps a form's unsaved changes from being lost by accident. Leaving the screen asks first, whichever way it is left:
 * Back, the X of a detail pane, or picking something else in the list beside it. Draws nothing. `DirtyDetectionField`
 * renders it, so a form doesn't.
 *
 * It asks only about values that differ from the ones the form opened with. A field that was entered and left as it
 * was is not a change. It never asks while the form is submitting, so a screen that closes itself from its save has
 * to do so before it clears `isSubmitting`. A screen that leaves for another reason calls `leaveWithoutAsking` first.
 */
export const UnsavedChangesGuardField = ({isSaved = false, restore = false}: UnsavedChangesGuardFieldProps) => {
  const navigation = useNavigation();
  const {key: routeKey} = useRoute();
  const {dirty, isSubmitting, values, setValues} = useFormikContext<FormikValues>();
  // Read before the effect below, which forgets the values of a form with no changes yet.
  const [restored] = useState(() => (restore ? getRestoredForm(routeKey) : undefined));
  const isUnsaved = dirty && !isSaved;

  // Permission to leave that an earlier screen asked for and never used is not this form's.
  useEffect(() => {
    takeLeaveWithoutAsking();
  }, []);

  useEffect(() => {
    if (restored) {
      void setValues(restored);
    }
  }, [restored, setValues]);

  useEffect(() => {
    if (restore && isUnsaved) {
      rememberForm(routeKey, values);
    } else {
      forgetForm(routeKey);
    }
  }, [isUnsaved, restore, routeKey, values]);

  usePreventRemove(isUnsaved && !isSubmitting, ({data}) => {
    if (takeLeaveWithoutAsking()) {
      forgetForm(routeKey);
      resumeNavigationAction(navigation, data.action);
      return;
    }
    alertDiscardChanges(() => {
      forgetForm(routeKey);
      resumeNavigationAction(navigation, data.action);
    });
  });

  return null;
};
