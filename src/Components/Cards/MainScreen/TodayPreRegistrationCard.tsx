import React from 'react';
import {Text} from 'react-native-paper';

import {TodayCard} from '#src/Components/Cards/TodayCard';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useTodayCardsShownContext} from '#src/Context/Contexts/TodayCardsShownContext';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';

/**
 * Body of the pre-registration card: a pointer to the help screen, which lists what can be done before the cruise.
 */
export const TodayPreRegistrationCardInner = () => {
  const {commonStyles} = useStyles();
  const openPath = useOpenPath();

  return (
    <TodayCard
      title={'Pre-Registration Setup'}
      style={commonStyles.twitarrNeutral}
      color={commonStyles.onTwitarrButton.color}
      onPress={() => openPath(AppPaths.preRegistrationHelp())}>
      <Text style={commonStyles.onTwitarrButton}>
        Only limited user features are available in pre-registration mode. Tap this card to learn more about what you
        can do before the cruise.
      </Text>
    </TodayCard>
  );
};

/**
 * The Today card shown while pre-registration is on. Renders nothing otherwise. It can't be dismissed.
 */
export const TodayPreRegistrationCard = () => {
  const shown = useTodayCardsShownContext()?.preRegistration;

  if (!shown) {
    return null;
  }

  return <TodayPreRegistrationCardInner />;
};
