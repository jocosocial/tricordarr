import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import {usePerformerCacheReducer} from '#src/Hooks/Performer/usePerformerCacheReducer';
import {
  getPerformerEndpoint,
  getPerformerForEventEndpoint,
  PERFORMER_SELF_ENDPOINT,
} from '#src/Queries/Performer/PerformerCacheKeys';
import {useTokenAuthMutation} from '#src/Queries/TokenAuthMutation';
import {
  type EventData,
  type PerformerData,
  PerformerDataSchema,
  type PerformerHeaderData,
  type PerformerUploadData,
} from '#src/Structs/ControllerStructs';

/**
 * Create or update the current user's performer profile. With an `eventID` this goes through
 * `/performer/forevent/:eventID`, which also attaches the profile to that (Shadow) event. Without
 * one it goes through `/performer/self`, which only role holders and TwitarrTeam may use.
 *
 * Both endpoints return a bare HTTP status with no body, so the handler follows up with a GET of
 * `/performer/self` and returns that, which onSuccess upserts into the performer caches.
 */
export const usePerformerUpsertMutation = () => {
  const {apiPost, apiGet} = useSwiftarrQueryClient();
  const {upsertPerformer} = usePerformerCacheReducer();

  interface QueryHandlerProps {
    eventID?: string;
    performerData: PerformerUploadData;
  }

  const queryHandler = async (props: QueryHandlerProps) => {
    const url = props.eventID ? getPerformerForEventEndpoint(props.eventID) : PERFORMER_SELF_ENDPOINT;
    await apiPost<void, PerformerUploadData>(url, props.performerData);
    return await apiGet<PerformerData, undefined>(PERFORMER_SELF_ENDPOINT, undefined, {schema: PerformerDataSchema});
  };

  return useTokenAuthMutation(queryHandler, {
    onSuccess: response => upsertPerformer(response.data),
  });
};

export const usePerformerDeleteForEventMutation = () => {
  const {apiDelete} = useSwiftarrQueryClient();

  interface QueryHandlerProps {
    eventID: string;
  }

  const queryHandler = async (props: QueryHandlerProps) => {
    return await apiDelete(getPerformerForEventEndpoint(props.eventID));
  };

  return useTokenAuthMutation(queryHandler);
};

/**
 * Deletes a performer profile. onSuccess removes it from the performer caches and from the events it was
 * linked to, using `performer` (the profile as it was when the user tapped, since the cache is about to
 * lose it).
 */
export const usePerformerDeleteMutation = () => {
  const {apiDelete} = useSwiftarrQueryClient();
  const {deletePerformer} = usePerformerCacheReducer();

  interface QueryHandlerProps {
    performerID?: string;
    performer: PerformerData;
  }

  // Deleting self is a user thing. Deleting by ID is a Moderator thing.
  const queryHandler = async ({performerID = 'self'}: QueryHandlerProps) => {
    return await apiDelete(getPerformerEndpoint(performerID));
  };

  return useTokenAuthMutation(queryHandler, {
    onSuccess: (_data, {performer}) => deletePerformer(performer),
  });
};

interface PerformerEventLinkProps {
  performerID: string;
  eventID: string;
}

interface PerformerEventLinkMutationProps extends PerformerEventLinkProps {
  /** The performer's header, for the event's cached performer list. */
  header: PerformerHeaderData;
  /** The event, for the performer's cached event list. */
  event: EventData;
}

/**
 * TwitarrTeam: manually link any performer (official or shadow) to any event. Manual links
 * are kept when the official performer spreadsheet is re-imported. onSuccess adds the link to both caches.
 */
export const usePerformerEventLinkMutation = () => {
  const {apiPost} = useSwiftarrQueryClient();
  const {linkPerformerToEvent} = usePerformerCacheReducer();

  const queryHandler = async ({performerID, eventID}: PerformerEventLinkMutationProps) => {
    return await apiPost(`/admin/performer/${performerID}/event/${eventID}`);
  };

  return useTokenAuthMutation(queryHandler, {
    onSuccess: (_data, {header, event}) => linkPerformerToEvent(header, event),
  });
};

/**
 * TwitarrTeam: unlink a performer from an event, whether the link was manual or imported. onSuccess drops
 * the link from both caches, which unmounts the swipeable row that triggered it.
 */
export const usePerformerEventUnlinkMutation = () => {
  const {apiDelete} = useSwiftarrQueryClient();
  const {unlinkPerformerFromEvent} = usePerformerCacheReducer();

  const queryHandler = async ({performerID, eventID}: PerformerEventLinkProps) => {
    return await apiDelete(`/admin/performer/${performerID}/event/${eventID}`);
  };

  return useTokenAuthMutation(queryHandler, {
    onSuccess: (_data, {performerID, eventID}) => unlinkPerformerFromEvent(performerID, eventID),
  });
};
