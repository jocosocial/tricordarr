import type {StackScreenProps} from '@react-navigation/stack';
import React from 'react';

import {FaqScreenActionsMenu} from '#src/Components/Menus/Main/FaqScreenActionsMenu';
import {MarkdownScreenBase} from '#src/Components/Screens/MarkdownScreenBase';
import type {MainStackComponents, MainStackParamList} from '#src/Navigation/Stacks/Main/MainStackComponents';
import {useFaqQuery} from '#src/Queries/PublicQueries';

type Props = StackScreenProps<MainStackParamList, typeof MainStackComponents.faqScreen>;

export const FaqScreen = ({navigation}: Props) => {
  const {data, refetch, isFetching} = useFaqQuery();

  return (
    <MarkdownScreenBase
      data={data}
      refetch={refetch}
      isFetching={isFetching}
      enableSearch={true}
      navigation={navigation}
      actionsMenu={<FaqScreenActionsMenu />}
    />
  );
};
