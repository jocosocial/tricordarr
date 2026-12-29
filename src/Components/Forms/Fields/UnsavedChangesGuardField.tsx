import {useNavigation, usePreventRemove, useRoute} from '@react-navigation/native';
import {type FormikValues, useFormikContext} from 'formik';
import {useEffect, useState} from 'react';

import {alertDiscardChanges} from '#src/Libraries/Alerts/FormAlerts';
import {forgetForm, getRestoredForm, rememberForm} from '#src/Libraries/FormRestoration';
import {resumeNavigationAction} from '#src/Libraries/Navigation';

interface UnsavedChangesGuardFieldProps {
  /** The values were saved, so the screen can close without asking. */
  isSaved: boolean;
}

/**
 * Keeps a form's unsaved changes from being lost by accident. Leaving the screen asks first, whichever way it is left:
 * Back, the X of a detail pane, or picking something else in the list beside it. Rotating a tablet between one pane and
 * two mounts the form again, which gets its changes back. Draws nothing. It goes inside the `Formik` of a form on a
 * screen of its own.
 */
export const UnsavedChangesGuardField = ({isSaved}: UnsavedChangesGuardFieldProps) => {
  const navigation = useNavigation();
  const {key: routeKey} = useRoute();
  const {dirty, values, setValues} = useFormikContext<FormikValues>();
  // Read before the effect below, which forgets the values of a form with no changes yet.
  const [restored] = useState(() => getRestoredForm(routeKey));
  const isUnsaved = dirty && !isSaved;

  useEffect(() => {
    if (restored) {
      void setValues(restored);
    }
  }, [restored, setValues]);

  useEffect(() => {
    if (isUnsaved) {
      rememberForm(routeKey, values);
    } else {
      forgetForm(routeKey);
    }
  }, [isUnsaved, routeKey, values]);

  usePreventRemove(isUnsaved, ({data}) => {
    alertDiscardChanges(() => {
      forgetForm(routeKey);
      resumeNavigationAction(navigation, data.action);
    });
  });

  return null;
};
