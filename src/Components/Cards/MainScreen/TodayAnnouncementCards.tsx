import React from 'react';

import {AnnouncementCard} from '#src/Components/Cards/MainScreen/AnnouncementCard';
import {useTodayCardsShownContext} from '#src/Context/Contexts/TodayCardsShownContext';

/**
 * A card for each announcement from the API. Returns the cards as siblings so each one is its own item in the Today
 * screen's card column. Announcements cannot be hidden.
 */
export const TodayAnnouncementCards = () => {
  const announcements = useTodayCardsShownContext()?.announcements;

  if (!announcements) {
    return null;
  }

  return (
    <>
      {announcements.map(a => (
        <AnnouncementCard key={a.id} announcement={a} />
      ))}
    </>
  );
};
