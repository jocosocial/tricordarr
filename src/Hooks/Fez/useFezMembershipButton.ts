import {useCallback} from 'react';

import {usePreRegistration} from '#src/Context/Contexts/PreRegistrationContext';
import {useSession} from '#src/Context/Contexts/SessionContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {FezTypeHelpers} from '#src/Helpers/Enums/FezTypeHelpers';
import {useFezAlert} from '#src/Hooks/Fez/useFezAlert';
import {getFezMembershipChoice} from '#src/Libraries/FezMembership';
import {useFezMembershipMutation} from '#src/Queries/Fez/FezMembershipQueries';
import type {FezData} from '#src/Structs/ControllerStructs';

/**
 * The join or leave button for an LFG or private event, or undefined when the user gets none. It stays disabled while
 * either write is in flight.
 */
export const useFezMembershipButton = (fez?: FezData) => {
  const {theme} = useAppTheme();
  const {currentUserID} = useSession();
  const {preRegistrationMode} = usePreRegistration();
  const {confirmLeave, leaveIsPending} = useFezAlert(fez);
  const joinMutation = useFezMembershipMutation();
  const fezID = fez?.fezID;
  const {mutate} = joinMutation;

  const join = useCallback(() => {
    if (fezID) {
      mutate({fezID, action: 'join'});
    }
  }, [fezID, mutate]);

  const choice = fez ? getFezMembershipChoice(fez, currentUserID ?? undefined, preRegistrationMode) : undefined;
  if (!fez || !choice) {
    return;
  }

  const noun = FezTypeHelpers.isPrivateEventType(fez.fezType) ? 'Private Event' : 'LFG';
  const isLeave = choice === 'leave' || choice === 'leaveWaitlist';
  const labels = {
    join: `Join this ${noun}`,
    joinWaitlist: 'Join the waitlist',
    leave: `Leave this ${noun}`,
    leaveWaitlist: 'Leave the waitlist',
  };

  return {
    testID: isLeave ? 'lfgLeave-button' : 'lfgJoin-button',
    buttonText: labels[choice],
    buttonColor: isLeave ? theme.colors.twitarrNegativeButton : theme.colors.twitarrPositiveButton,
    onPress: isLeave ? confirmLeave : join,
    isLoading: joinMutation.isPending || leaveIsPending,
  };
};
