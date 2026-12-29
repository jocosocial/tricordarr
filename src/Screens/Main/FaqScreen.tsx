import type {StackScreenProps} from '@react-navigation/stack';
import React from 'react';

import {FaqScreenActionsMenu} from '#src/Components/Menus/Main/FaqScreenActionsMenu';
import {MarkdownScreenBase} from '#src/Components/Screens/MarkdownScreenBase';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useFaqQuery} from '#src/Queries/PublicQueries';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.faqScreen>;

export const FaqScreen = ({navigation}: Props) => {
  const {data, refetch} = useFaqQuery();

  return (
    <MarkdownScreenBase
      data={data}
      refetch={refetch}
      enableSearch={true}
      contentWidth={'document'}
      navigation={navigation}
      actionsMenu={<FaqScreenActionsMenu />}
    />
  );
};
