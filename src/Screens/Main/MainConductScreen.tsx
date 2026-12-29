import {useNavigation} from '@react-navigation/native';
import React from 'react';

import {MainConductScreenActionsMenu} from '#src/Components/Menus/Main/MainConductScreenActionsMenu';
import {MarkdownScreenBase} from '#src/Components/Screens/MarkdownScreenBase';
import {useConductQuery} from '#src/Queries/PublicQueries';

export const MainConductScreen = () => {
  const {data, refetch} = useConductQuery();
  const navigation = useNavigation();

  return (
    <MarkdownScreenBase
      data={data}
      refetch={refetch}
      enableSearch={true}
      contentWidth={'document'}
      searchPlaceholder={'Search Code of Conduct...'}
      navigation={navigation}
      actionsMenu={<MainConductScreenActionsMenu />}
    />
  );
};
