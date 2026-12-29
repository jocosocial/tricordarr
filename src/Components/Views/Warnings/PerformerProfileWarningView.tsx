import React from 'react';

import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {NoticeView} from '#src/Components/Views/Static/NoticeView';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {AppIcons} from '#src/Enums/Icons';

/** Tells people who only want to attend an event that its organizer screen is not for them. Goes first in the content. */
export const PerformerProfileWarningView = () => {
  const {theme} = useAppTheme();
  return (
    <PaddedContentView padTop={true}>
      <NoticeView
        icon={AppIcons.error}
        title={'Only for the event organizer'}
        message={'If you just want to attend this event, this is not for you.'}
        backgroundColor={theme.colors.twitarrYellow}
        textColor={theme.colors.onTwitarrYellow}
        testID={'eventOrganizerOnly-notice'}
      />
    </PaddedContentView>
  );
};
