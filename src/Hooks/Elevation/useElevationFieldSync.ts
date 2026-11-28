import {useFormikContext} from 'formik';
import {useEffect} from 'react';

import {useElevation} from '#src/Context/Contexts/ElevationContext';
import {PrivilegedUserAccounts} from '#src/Enums/UserAccessLevel';

/**
 * Keeps a form's postAs-moderator/postAs-TwitarrTeam/postAs-CommunitySupport boolean fields in sync with the
 * screen's current elevation, so a `PrivilegedAccountButtons` picker (which drives
 * elevation directly) can still feed forms/mutations that read these fields by name.
 */
export const useElevationFieldSync = (
  moderatorField: string,
  twitarrTeamField: string,
  communitySupportField: string,
) => {
  const {setFieldValue} = useFormikContext();
  const {asPrivilegedUser} = useElevation();

  useEffect(() => {
    setFieldValue(moderatorField, asPrivilegedUser === PrivilegedUserAccounts.moderator);
    setFieldValue(twitarrTeamField, asPrivilegedUser === PrivilegedUserAccounts.TwitarrTeam);
    setFieldValue(communitySupportField, asPrivilegedUser === PrivilegedUserAccounts.CommunitySupport);
  }, [asPrivilegedUser, moderatorField, twitarrTeamField, communitySupportField, setFieldValue]);
};
