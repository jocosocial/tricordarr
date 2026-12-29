import {usePreRegistration} from '#src/Context/Contexts/PreRegistrationContext';
import {useRoles} from '#src/Context/Contexts/RoleContext';

/**
 * Whether the user may set themselves as the organizer of a shadow event: anyone before the cruise, and after that only
 * a performer self-editor.
 */
export const useCanSetOrganizer = (): boolean => {
  const {preRegistrationMode} = usePreRegistration();
  const {hasPerformerSelfEditor} = useRoles();
  return preRegistrationMode || hasPerformerSelfEditor;
};
