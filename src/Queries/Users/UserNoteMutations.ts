import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import {useUserCacheReducer} from '#src/Hooks/User/useUserCacheReducer';
import {useTokenAuthMutation} from '#src/Queries/TokenAuthMutation';
import {type NoteCreateData, type NoteData, NoteDataSchema} from '#src/Structs/ControllerStructs';

interface UserNoteCreateMutationProps {
  userID: string;
  noteData: NoteCreateData;
}

/**
 * Create or replace the viewer's private note about a user. The returned note is written to that
 * user's cached profile in onSuccess.
 */
export const useUserNoteCreateMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const {updateNote} = useUserCacheReducer();

  const createQueryHandler = async ({userID, noteData}: UserNoteCreateMutationProps) => {
    return await apiPost<NoteData, NoteCreateData>(`/users/${userID}/note`, noteData, {schema: NoteDataSchema});
  };

  return useTokenAuthMutation(createQueryHandler, {
    onSuccess: (response, {userID}) => {
      updateNote(userID, response.data.note);
    },
  });
};

/**
 * Delete the viewer's private note about a user. Clears the note on that user's cached profile in
 * onSuccess.
 */
export const useUserNoteDeleteMutation = () => {
  const {apiDelete} = useSwiftarrQueryClient();
  const {updateNote} = useUserCacheReducer();

  const deleteQueryHandler = async ({userID}: {userID: string}) => {
    return await apiDelete(`/users/${userID}/note`);
  };

  return useTokenAuthMutation(deleteQueryHandler, {
    onSuccess: (_response, {userID}) => {
      updateNote(userID, undefined);
    },
  });
};
