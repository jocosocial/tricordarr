import {
  PHOTOSTREAM_LIST_ENDPOINT,
  PHOTOSTREAM_PLACENAMES_ENDPOINT,
} from '#src/Queries/Photostream/PhotostreamCacheKeys';
import {useTokenAuthPaginationQuery, useTokenAuthQuery} from '#src/Queries/TokenAuthQuery';
import {
  type PhotostreamListData,
  PhotostreamListDataSchema,
  type PhotostreamLocationData,
  PhotostreamLocationDataSchema,
} from '#src/Structs/ControllerStructs';
import type {PhotostreamQuery} from '#src/Structs/QueryStructs';

interface PhotostreamQueryOptions {
  eventID?: string;
  locationName?: string;
  byUser?: string;
}

export const usePhotostreamQuery = ({eventID, locationName, byUser}: PhotostreamQueryOptions = {}) => {
  const queryParams: PhotostreamQuery = {
    ...(eventID && {eventID: eventID}),
    ...(locationName && {locationName: locationName}),
    ...(byUser && {byUser: byUser}),
  };
  return useTokenAuthPaginationQuery<PhotostreamListData>(
    PHOTOSTREAM_LIST_ENDPOINT,
    {schema: PhotostreamListDataSchema},
    queryParams,
  );
};

export const usePhotostreamEventQuery = (eventID: string) => {
  return usePhotostreamQuery({eventID});
};

export const usePhotostreamUserQuery = (userID: string) => {
  return usePhotostreamQuery({byUser: userID});
};

export const usePhotostreamLocationDataQuery = () => {
  return useTokenAuthQuery<PhotostreamLocationData>(PHOTOSTREAM_PLACENAMES_ENDPOINT, {
    schema: PhotostreamLocationDataSchema,
  });
};
