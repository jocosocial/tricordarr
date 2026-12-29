import {EventType} from '#src/Enums/EventType';
import type {EventData, PerformerData} from '#src/Structs/ControllerStructs';

/** Whether Swiftarr accepts an organizer's changes to their profile through the event. */
const isOrganizerEvent = ({eventType, performers}: EventData): boolean =>
  (eventType === EventType.shadow || eventType === EventType.workshop) &&
  !performers.some(performer => performer.isOfficialPerformer);

/**
 * The event through which an organizer without the performer role can edit their profile. Swiftarr takes their changes
 * only by way of an event, and one the profile is already on leaves its events as they are. Undefined if there is none.
 */
export const getOrganizerEditEventID = (performer: PerformerData): string | undefined =>
  performer.events.find(isOrganizerEvent)?.eventID;
