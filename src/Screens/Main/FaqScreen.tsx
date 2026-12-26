import type {StackScreenProps} from '@react-navigation/stack';
import React from 'react';

import {FaqScreenActionsMenu} from '#src/Components/Menus/Main/FaqScreenActionsMenu';
import {MarkdownScreenBase} from '#src/Components/Screens/MarkdownScreenBase';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useFaqQuery} from '#src/Queries/PublicQueries';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.faqScreen>;

export const FaqScreen = ({navigation}: Props) => {
  const {data, refetch, isFetching} = useFaqQuery();

  return (
    <MarkdownScreenBase
      data={data}
      refetch={refetch}
      isFetching={isFetching}
      enableSearch={true}
      contentWidth={'full'}
      navigation={navigation}
      actionsMenu={<FaqScreenActionsMenu />}
    />
  );
};
