import React from 'react';

import {DismissibleCard} from '#src/Components/Buttons/DismissibleCard';
import {AnnouncementCard} from '#src/Components/Cards/MainScreen/AnnouncementCard';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useTodaySettings} from '#src/Hooks/Account/useTodaySettings';
import {alertDismissAnnouncement} from '#src/Libraries/Alerts/SettingsAlerts';
import {useAnnouncementsQuery} from '#src/Queries/Alert/AnnouncementQueries';

/**
 * A card for each announcement from the API. Each has its own X, which hides just that announcement. Returns the cards
 * as siblings so each one is its own item in the Today screen's card column.
 */
export const TodayAnnouncementCards = () => {
  const {data} = useAnnouncementsQuery();
  const {commonStyles} = useStyles();
  const {today, canEdit, dismissAnnouncement} = useTodaySettings();

  if (!data) {
    return null;
  }

  const activeIDs = data.map(a => a.id);

  return (
    <>
      {data
        .filter(a => !today.dismissedAnnouncements.includes(a.id))
        .map(a => (
          <DismissibleCard
            key={a.id}
            canDismiss={canEdit}
            onDismiss={() => alertDismissAnnouncement(() => dismissAnnouncement(a.id, activeIDs))}
            testID={`todayAnnouncementDismiss-${a.id}`}
            iconColor={commonStyles.onTwitarrButton.color}>
            <AnnouncementCard announcement={a} />
          </DismissibleCard>
        ))}
    </>
  );
};
