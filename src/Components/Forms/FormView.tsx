import React, {type PropsWithChildren, useContext, useEffect, useMemo} from 'react';
import {StyleSheet} from 'react-native';

import {KeyboardSubmitScope} from '#src/Components/Forms/KeyboardSubmitScope';
import {FormLayoutContext} from '#src/Context/Contexts/FormLayoutContext';
import {RowGroupContext} from '#src/Context/Contexts/RowGroupContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {createLogger} from '#src/Libraries/Logger';

const logger = createLogger('FormView.tsx');

/**
 * The spacing of what isn't a row in a form or group, such as buttons and notes: a column with one consistent gap
 * between its items and the same inset on all four sides, so they never touch the screen edge or the box around them.
 * Fields are rows and go in a `FormSection` instead. A screen must not pad a FormView. In development it warns when
 * it is rendered inside a PaddedContentView, which would double the inset.
 */
export const FormView = ({children}: PropsWithChildren) => {
  const {commonStyles} = useStyles();
  const {insidePaddedContentView} = useContext(FormLayoutContext);
  const styles = useMemo(
    () =>
      StyleSheet.create({
        form: {
          ...commonStyles.gapSmall,
          ...commonStyles.paddingSmall,
        },
      }),
    [commonStyles],
  );
  const layout = useMemo(() => ({insidePaddedContentView: false, insideFormView: true}), []);

  useEffect(() => {
    if (__DEV__ && insidePaddedContentView) {
      logger.warn('FormView is inside a PaddedContentView; FormView owns form spacing, remove the PaddedContentView.');
    }
  }, [insidePaddedContentView]);

  return (
    <FormLayoutContext.Provider value={layout}>
      <RowGroupContext.Provider value={false}>
        <KeyboardSubmitScope style={styles.form}>{children}</KeyboardSubmitScope>
      </RowGroupContext.Provider>
    </FormLayoutContext.Provider>
  );
};
