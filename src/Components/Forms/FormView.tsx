import React, {type PropsWithChildren, useContext, useEffect, useMemo} from 'react';
import {StyleSheet, View} from 'react-native';

import {FormLayoutContext} from '#src/Context/Contexts/FormLayoutContext';
import {KeyboardSubmitContext} from '#src/Context/Contexts/KeyboardSubmitContext';
import {RowGroupContext} from '#src/Context/Contexts/RowGroupContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useKeyboardSubmitScope} from '#src/Hooks/Keyboard/useKeyboardSubmit';
import {createLogger} from '#src/Libraries/Logger';

const logger = createLogger('FormView.tsx');

/**
 * The single owner of form spacing: lays out the items of a form in a column with one consistent gap between
 * them and the same inset on all four sides, so the form never touches the screen edge or a list header.
 * Fields own no outer spacing themselves, and a screen must not pad a FormView. In development it warns when
 * it is rendered inside a PaddedContentView, which would double the inset.
 */
export const FormView = ({children}: PropsWithChildren) => {
  const {commonStyles} = useStyles();
  const {insidePaddedContentView} = useContext(FormLayoutContext);
  const {actionRef, focusProps} = useKeyboardSubmitScope();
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
        <KeyboardSubmitContext.Provider value={actionRef}>
          <View style={styles.form} {...focusProps}>
            {children}
          </View>
        </KeyboardSubmitContext.Provider>
      </RowGroupContext.Provider>
    </FormLayoutContext.Provider>
  );
};
