import React from 'react';

import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {ContentText} from '#src/Components/Text/ContentText';
import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {useHelpTextQuery} from '#src/Queries/PublicQueries';

export const AboutTwitarrScreen = () => {
  const {data, refetch, isFetching} = useHelpTextQuery();
  const {refreshing, onRefresh} = useRefresh({refresh: refetch, isRefreshing: isFetching});
  if (!data) {
    return (
      <AppView>
        <LoadingView />
      </AppView>
    );
  }
  return (
    <AppView>
      <ScrollingContentView
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        isStack={true}>
        <PaddedContentView>
          <ContentText text={data} forceMarkdown={true} />
        </PaddedContentView>
      </ScrollingContentView>
    </AppView>
  );
};
