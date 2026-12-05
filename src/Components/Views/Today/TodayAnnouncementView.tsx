import React from 'react';
import {View} from 'react-native';

import {DismissibleCard} from '#src/Components/Buttons/DismissibleCard';
import {AnnouncementCard} from '#src/Components/Cards/MainScreen/AnnouncementCard';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useTodaySettings} from '#src/Hooks/Account/useTodaySettings';
import {alertDismissAnnouncement} from '#src/Libraries/Alerts/SettingsAlerts';
import {useAnnouncementsQuery} from '#src/Queries/Alert/AnnouncementQueries';

/**
 * A card for each announcement from the API. Each has its own X, which hides just that announcement.
 */
export const TodayAnnouncementView = () => {
  const {data} = useAnnouncementsQuery();
  const {commonStyles} = useStyles();
  const {today, canEdit, dismissAnnouncement} = useTodaySettings();

  if (!data) {
    return <></>;
  }

  const activeIDs = data.map(a => a.id);

  return (
    <View>
      {data
        .filter(a => !today.dismissedAnnouncements.includes(a.id))
        .map(a => (
          <PaddedContentView key={a.id}>
            <DismissibleCard
              canDismiss={canEdit}
              onDismiss={() => alertDismissAnnouncement(() => dismissAnnouncement(a.id, activeIDs))}
              testID={`todayAnnouncementDismiss-${a.id}`}
              iconColor={commonStyles.onTwitarrButton.color}>
              <AnnouncementCard announcement={a} />
            </DismissibleCard>
          </PaddedContentView>
        ))}
    </View>
  );
};
