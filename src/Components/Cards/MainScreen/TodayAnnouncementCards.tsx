import React from 'react';

import {AnnouncementCard} from '#src/Components/Cards/MainScreen/AnnouncementCard';
import {useAnnouncementsQuery} from '#src/Queries/Alert/AnnouncementQueries';

/**
 * A card for each announcement from the API. Returns the cards as siblings so each one is its own item in the Today
 * screen's card column. Announcements cannot be hidden.
 */
export const TodayAnnouncementCards = () => {
  const {data} = useAnnouncementsQuery();

  if (!data) {
    return null;
  }

  return (
    <>
      {data.map(a => (
        <AnnouncementCard key={a.id} announcement={a} />
      ))}
    </>
  );
};
