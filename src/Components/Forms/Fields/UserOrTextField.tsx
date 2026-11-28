import {useField} from 'formik';
import React, {useMemo} from 'react';
import {StyleSheet, View} from 'react-native';
import {HelperText} from 'react-native-paper';

import {UserChip} from '#src/Components/Chips/UserChip';
import {TextField} from '#src/Components/Forms/Fields/TextField';
import {UserMatchSearchBar} from '#src/Components/Search/UserSearchBar/UserMatchSearchBar';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {UserHeader} from '#src/Structs/ControllerStructs';

interface UserOrTextFieldProps {
  /** Formik field holding the picked `UserHeader`, if any. */
  userName: string;
  /** Formik field holding the free text used when no account is picked. */
  textName: string;
  testID: string;
  /** Label of the user search. */
  label: string;
  /** Label of the free-text field. */
  textLabel: string;
  maxLength?: number;
  helperText?: string;
}

/**
 * A single person who is either an account picked from the user search, or free text for someone
 * without one. Picking an account shows it as a chip in place of the search and the text field.
 */
export const UserOrTextField = ({
  userName,
  textName,
  testID,
  label,
  textLabel,
  maxLength,
  helperText,
}: UserOrTextFieldProps) => {
  const {commonStyles} = useStyles();
  const [userField, , userHelpers] = useField<UserHeader | undefined>(userName);
  const styles = useMemo(
    () =>
      StyleSheet.create({
        container: {
          ...commonStyles.marginBottomSmall,
        },
        chipContainer: {
          ...commonStyles.chipContainer,
        },
      }),
    [commonStyles],
  );

  if (userField.value) {
    return (
      <View style={styles.container}>
        <View style={styles.chipContainer}>
          <UserChip userHeader={userField.value} onClose={() => userHelpers.setValue(undefined)} />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <UserMatchSearchBar
        testID={`${testID}-search`}
        label={label}
        onPress={user => userHelpers.setValue(user)}
        clearOnPress={true}
      />
      <TextField
        name={textName}
        testID={`${testID}-input`}
        label={textLabel}
        autoCapitalize={'none'}
        maxLength={maxLength}
      />
      {helperText && <HelperText type={'info'}>{helperText}</HelperText>}
    </View>
  );
};
