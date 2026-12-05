import React from 'react';
import {Text} from 'react-native-paper';

import {TodayCard} from '#src/Components/Cards/TodayCard';
import {PreRegistrationListItem} from '#src/Components/Lists/Items/PreRegistrationListItem';
import {ListSection} from '#src/Components/Lists/ListSection';
import {usePreRegistration} from '#src/Context/Contexts/PreRegistrationContext';
import {useSession} from '#src/Context/Contexts/SessionContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {AppIcons} from '#src/Enums/Icons';
import {useTodayCard} from '#src/Hooks/Account/useTodayCard';
import {CommonStackComponents} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {MainStackComponents, useMainStack} from '#src/Navigation/Stacks/Main/MainStackComponents';
import {BottomTabComponents, useBottomTabNavigator} from '#src/Navigation/Tabs/Bottom/BottomTabComponents';

interface TodayPreRegistrationCardInnerProps {
  /** Called by the card's X. Undefined (no X) when the session has no account to remember the choice. */
  onDismiss?: () => void;
}

/**
 * Body of the pre-registration card: suggested things to do before the cruise.
 */
const TodayPreRegistrationCardInner = ({onDismiss}: TodayPreRegistrationCardInnerProps) => {
  const {commonStyles} = useStyles();
  const mainNavigation = useMainStack();
  const bottomTabNavigation = useBottomTabNavigator();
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
            onPress={() => mainNavigation.push(CommonStackComponents.userSelfProfileScreen)}
          />
        )}
        <PreRegistrationListItem
          title={'View the Schedule'}
          iconName={AppIcons.events}
          onPress={() =>
            bottomTabNavigation.navigate(BottomTabComponents.scheduleTab, {
              screen: CommonStackComponents.scheduleDayScreen,
              params: {noDrawer: true},
            })
          }
        />
        <PreRegistrationListItem
          title={'Read Performer Bios'}
          iconName={AppIcons.performer}
          onPress={() => mainNavigation.push(MainStackComponents.performerListScreen, {})}
        />
        {isLoggedIn && (
          <PreRegistrationListItem
            title={'Favorite Users'}
            iconName={AppIcons.userFavorite}
            onPress={() => mainNavigation.push(CommonStackComponents.usersList, {mode: 'favorite'})}
          />
        )}

        <PreRegistrationListItem
          title={'Help Manual'}
          iconName={AppIcons.help}
          onPress={() => mainNavigation.push(CommonStackComponents.helpIndexScreen)}
        />
      </ListSection>
    </TodayCard>
  );
};

/**
 * The Today card of suggested actions shown while pre-registration is on. Renders nothing otherwise, or once hidden.
 */
export const TodayPreRegistrationCard = () => {
  const {preRegistrationMode} = usePreRegistration();
  const {visible, canDismiss, dismiss} = useTodayCard('preRegistration');

  if (!preRegistrationMode || !visible) {
    return null;
  }

  return <TodayPreRegistrationCardInner onDismiss={canDismiss ? dismiss : undefined} />;
};
