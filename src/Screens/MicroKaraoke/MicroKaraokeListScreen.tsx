import React from 'react';

import {NotImplementedView} from '#src/Components/Views/Static/NotImplementedView';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {PreRegistrationScreen} from '#src/Screens/Checkpoint/PreRegistrationScreen';

export const MicroKaraokeListScreen = () => {
  return (
    <PreRegistrationScreen>
      <DisabledFeatureScreen feature={SwiftarrFeature.microkaraoke}>
        <MicroKaraokeListScreenInner />
      </DisabledFeatureScreen>
    </PreRegistrationScreen>
  );
};

const MicroKaraokeListScreenInner = () => {
  // const {data, refetch, isFetching} = useMicroKaraokeSonglistQuery();
  // console.log(data);
  // const {appConfig} = useConfig();

  // if (data === undefined) {
  //   return <LoadingView />;
  // }

  // return (
  //   <AppView>
  //     <ScrollingContentView
  //       isStack={true}
  //       refreshControl={<RefreshControl refreshing={isFetching} onRefresh={refetch} />}>
  //       {data.map(mkSong => {
  //         return <MicroKaraokeSongListItem mkSong={mkSong} key={mkSong.songID} />;
  //       })}
  //     </ScrollingContentView>
  //   </AppView>
  // );
  return <NotImplementedView />;
};
