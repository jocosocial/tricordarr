import type {FormikValues} from 'formik';

/**
 * What was typed in each form and not saved, by the key of the route it is on, so a form that is mounted again keeps it.
 * A tablet crossing between one pane and two remounts a tab's screens (see `ScrollRestoration`). Kept in memory only.
 */
const forms = new Map<string, FormikValues>();

/** The unsaved values of the form on the route `routeKey`, if it has any. */
export const getRestoredForm = (routeKey: string): FormikValues | undefined => forms.get(routeKey);

/** Remembers the unsaved values of the form on the route `routeKey`. */
export const rememberForm = (routeKey: string, values: FormikValues): void => {
  forms.set(routeKey, values);
};

/** Forgets the values of the form on the route `routeKey`, once they are saved, undone or discarded. */
export const forgetForm = (routeKey: string): void => {
  forms.delete(routeKey);
};
