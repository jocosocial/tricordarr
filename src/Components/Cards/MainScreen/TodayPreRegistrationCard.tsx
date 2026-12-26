import React from 'react';
import {Text} from 'react-native-paper';

import {TodayCard} from '#src/Components/Cards/TodayCard';
import {PreRegistrationListItem} from '#src/Components/Lists/Items/PreRegistrationListItem';
import {ListSection} from '#src/Components/Lists/ListSection';
import {useSession} from '#src/Context/Contexts/SessionContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useTodayCardsShownContext} from '#src/Context/Contexts/TodayCardsShownContext';
import {AppIcons} from '#src/Enums/Icons';
import {useOpenDestination} from '#src/Hooks/UI/useOpenDestination';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';

interface TodayPreRegistrationCardInnerProps {
  /** Called by the card's X. Undefined (no X) when the session has no account to remember the choice. */
  onDismiss?: () => void;
}

/**
 * Body of the pre-registration card: suggested things to do before the cruise.
 */
export const TodayPreRegistrationCardInner = ({onDismiss}: TodayPreRegistrationCardInnerProps) => {
  const {commonStyles} = useStyles();
  const openDestination = useOpenDestination();
  const openPath = useOpenPath();
  const {isLoggedIn} = useSession();

  return (
    <TodayCard
      title={'Pre-Registration Setup'}
      style={commonStyles.twitarrNeutral}
      color={commonStyles.onTwitarrButton.color}
      onDismiss={onDismiss}
      dismissTestID={'todayPreRegistrationCardDismiss'}>
      <Text style={commonStyles.onTwitarrButton}>
        Twitarr's social media features aren't enabled right now (see the JoCo Discord instead). Here are some suggested
        actions that you can do to get you started:
      </Text>
      <ListSection>
        {isLoggedIn && (
          <PreRegistrationListItem
            title={'Setup Your Profile'}
            iconName={AppIcons.profile}
            onPress={() => openDestination('profile')}
          />
        )}
        <PreRegistrationListItem
          title={'View the Schedule'}
          iconName={AppIcons.events}
          onPress={() => openPath(AppPaths.scheduleDay({noDrawer: true}), {inTab: true})}
        />
        <PreRegistrationListItem
          title={'Read Performer Bios'}
          iconName={AppIcons.performer}
          onPress={() => openDestination('performers')}
        />
        {isLoggedIn && (
          <PreRegistrationListItem
            title={'Favorite Users'}
            iconName={AppIcons.userFavorite}
            onPress={() => openDestination('favorites')}
          />
        )}

        <PreRegistrationListItem
          title={'Help Manual'}
          iconName={AppIcons.help}
          onPress={() => openDestination('help')}
        />
      </ListSection>
    </TodayCard>
  );
};

/**
 * The Today card of suggested actions shown while pre-registration is on. Renders nothing otherwise, or once hidden.
 */
export const TodayPreRegistrationCard = () => {
  const shown = useTodayCardsShownContext()?.preRegistration;

  if (!shown) {
    return null;
  }

  return <TodayPreRegistrationCardInner onDismiss={shown.canDismiss ? shown.dismiss : undefined} />;
};
