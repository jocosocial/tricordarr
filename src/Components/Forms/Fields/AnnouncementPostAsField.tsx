import {useField, useFormikContext} from 'formik';
import React, {useEffect, useMemo} from 'react';

import {AccountRow} from '#src/Components/Forms/Fields/AccountRow';
import {useSession} from '#src/Context/Contexts/SessionContext';
import {accountName} from '#src/Libraries/Account';
import {buildAccountChoices, getAnnouncementAuthors, type PostAsValue} from '#src/Libraries/Account/PostAsAccounts';

interface AnnouncementPostAsFieldProps {
  name: string;
  testID: string;
  label: string;
  /** Told the picked account, now and whenever it changes, so the screen can show it outside the form. */
  onValueChange?: (value: PostAsValue) => void;
}

/**
 * Picks the author of an announcement, bound to a Formik field. It doesn't use the screen's elevation, because the
 * accounts that may author an announcement aren't the ones a user can elevate to.
 */
export const AnnouncementPostAsField = ({name, testID, label, onValueChange}: AnnouncementPostAsFieldProps) => {
  const [field, , helpers] = useField<PostAsValue>(name);
  const {isSubmitting} = useFormikContext();
  const {currentAccount} = useSession();

  const choices = useMemo(
    () =>
      currentAccount
        ? buildAccountChoices(accountName(currentAccount), getAnnouncementAuthors(currentAccount.accessLevel))
        : [],
    [currentAccount],
  );

  useEffect(() => {
    onValueChange?.(field.value);
  }, [field.value, onValueChange]);

  return (
    <AccountRow
      testID={testID}
      label={label}
      choices={choices}
      value={field.value}
      onSelect={helpers.setValue}
      disabled={isSubmitting}
    />
  );
};
