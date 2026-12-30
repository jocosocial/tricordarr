import {useCallback} from 'react';

import {useSnackbar} from '#src/Context/Contexts/SnackbarContext';
import {alertCancel, alertDelete, alertLeave} from '#src/Libraries/Alerts/FezAlerts';
import {canViewWithoutMembership} from '#src/Libraries/FezMembership';
import {CommonStackComponents, useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useFezMembershipMutation} from '#src/Queries/Fez/FezMembershipQueries';
import {useFezCancelMutation, useFezDeleteMutation} from '#src/Queries/Fez/FezMutations';
import type {FezData} from '#src/Structs/ControllerStructs';

/** The screens that show nothing to someone who isn't in the chat, LFG or event. Each has its ID in `fezID`. */
const memberScreens: string[] = [
  CommonStackComponents.seamailChatScreen,
  CommonStackComponents.privateEventChatScreen,
  CommonStackComponents.lfgChatScreen,
  CommonStackComponents.fezChatDetailsScreen,
  CommonStackComponents.lfgParticipationScreen,
];

/**
 * Cancelling, deleting and leaving a chat, LFG or event, each after a confirmation.
 */
export const useFezAlert = (fezData?: FezData) => {
  const {setSnackbarPayload} = useSnackbar();
  const cancelMutation = useFezCancelMutation();
  const deleteMutation = useFezDeleteMutation();
  const membershipMutation = useFezMembershipMutation();
  const navigation = useCommonStack();

  const confirmCancel = useCallback(() => {
    if (!fezData) {
      return;
    }
    alertCancel(fezData.fezType, () => {
      cancelMutation.mutate(
        {
          fezID: fezData.fezID,
        },
        {
          onSuccess: () => {
            setSnackbarPayload({message: 'Successfully canceled this event.', messageType: 'info'});
          },
        },
      );
    });
  }, [cancelMutation, fezData, setSnackbarPayload]);

  const confirmDelete = useCallback(
    (handleNavigation = true) => {
      if (!fezData) {
        return;
      }
      alertDelete(() => {
        deleteMutation.mutate(
          {
            fezID: fezData.fezID,
          },
          {
            onSuccess: () => {
              if (handleNavigation) {
                navigation.goBack();
              }
              setSnackbarPayload({message: 'Successfully deleted this event.', messageType: 'info'});
            },
          },
        );
      });
    },
    [deleteMutation, fezData, navigation, setSnackbarPayload],
  );

  const confirmLeave = useCallback(() => {
    if (!fezData) {
      return;
    }
    alertLeave(fezData.title, fezData.fezType, () => {
      membershipMutation.mutate(
        {
          fezID: fezData.fezID,
          action: 'unjoin',
        },
        {
          onSuccess: () => {
            // Go back past the earliest screen the user can no longer see. An LFG or unlisted event itself stays open.
            const staysOpen = canViewWithoutMembership(fezData);
            const state = navigation.getState();
            const routeIndex = state.routes.findIndex(route => {
              const routeParams = route.params as {eventID?: string; fezID?: string} | undefined;
              return (
                (memberScreens.includes(route.name) && routeParams?.fezID === fezData.fezID) ||
                (!staysOpen &&
                  route.name === CommonStackComponents.personalEventScreen &&
                  routeParams?.eventID === fezData.fezID)
              );
            });
            if (routeIndex > 0) {
              navigation.pop(state.index - routeIndex + 1);
            } else if (!staysOpen) {
              navigation.goBack();
            }
          },
        },
      );
    });
  }, [fezData, membershipMutation, navigation]);

  return {confirmCancel, confirmDelete, confirmLeave, leaveIsPending: membershipMutation.isPending};
};
