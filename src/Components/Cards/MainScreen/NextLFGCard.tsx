import React from 'react';
import {View} from 'react-native';

import {FezCard} from '#src/Components/Cards/Schedule/FezCard';
import {FezTypeHelpers} from '#src/Helpers/Enums/FezTypeHelpers';
import {CommonStackComponents, useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useFezQuery} from '#src/Queries/Fez/FezQueries';

export const NextLFGCard = ({lfgID}: {lfgID: string}) => {
  const {data} = useFezQuery({fezID: lfgID});
  const commonNavigation = useCommonStack();

  return (
    <View>
      {data && (
        <FezCard
          fez={data.pages[0]}
          showDay={true}
          onPress={() => {
            if (FezTypeHelpers.isLFGType(data.pages[0].fezType)) {
              commonNavigation.push(CommonStackComponents.lfgScreen, {fezID: lfgID});
            } else if (FezTypeHelpers.isPrivateEventType(data.pages[0].fezType)) {
              commonNavigation.push(CommonStackComponents.personalEventScreen, {eventID: lfgID});
            }
          }}
          titleHeader={'Your next appointment:'}
        />
      )}
    </View>
  );
};
