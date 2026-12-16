import type {StackScreenProps} from '@react-navigation/stack';
import {useEventListener} from 'expo';
import {File, Paths} from 'expo-file-system';
import {useVideoPlayer, VideoView} from 'expo-video';
import React, {useState} from 'react';
// import {RefreshControl} from 'react-native';

import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {AppView} from '#src/Components/Views/AppView';
// import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
// import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {createLogger} from '#src/Libraries/Logger';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useMicroKaraokeSongQuery} from '#src/Queries/MicroKaraoke/MicroKaraokeQueries';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {PreRegistrationScreen} from '#src/Screens/Checkpoint/PreRegistrationScreen';

const logger = createLogger('MicroKaraokeSongScreen.tsx');

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.microKaraokeSongScreen>;

export const MicroKaraokeSongScreen = (props: Props) => {
  return (
    <PreRegistrationScreen>
      <DisabledFeatureScreen feature={SwiftarrFeature.microkaraoke}>
        <MicroKaraokeSongScreenInner {...props} />
      </DisabledFeatureScreen>
    </PreRegistrationScreen>
  );
};

interface SnippetPlayerProps {
  uri: string;
  onEnd: () => void;
}

/**
 * Plays one Micro Karaoke snippet with native controls and reports when it finishes.
 * A new `uri` loads and starts the next snippet.
 */
const SnippetPlayer = ({uri, onEnd}: SnippetPlayerProps) => {
  const {commonStyles} = useStyles();
  const player = useVideoPlayer({uri}, p => {
    p.play();
  });
  useEventListener(player, 'playToEnd', onEnd);

  return <VideoView player={player} style={commonStyles.flex} nativeControls={true} contentFit={'cover'} />;
};

const MicroKaraokeSongScreenInner = ({route}: Props) => {
  logger.debug('songID', route.params.songID);
  const {data} = useMicroKaraokeSongQuery(route.params.songID);
  const [currentIndex, setCurrentIndex] = useState(0);

  if (!data) {
    return (
      <AppView>
        <LoadingView />
      </AppView>
    );
  }

  const filePaths = data.snippetVideoURLs.map((url: string) => {
    // Remove query parameters before extracting filename
    const urlWithoutQuery = url.split('?')[0];
    const fileName = urlWithoutQuery.split('/').pop();
    return new File(Paths.document, fileName ?? '').uri;
  });

  const handleEnd = () => {
    if (currentIndex < filePaths.length - 1) {
      logger.debug('NEXT');
      setCurrentIndex(currentIndex + 1);
    } else {
      logger.debug('end');
    }
  };

  const handlePrevious = () => {
    if (currentIndex > 0) {
      logger.debug('PREVIOUS');
      setCurrentIndex(currentIndex - 1);
    } else {
      logger.debug('beginning');
    }
  };

  logger.debug('filePaths', filePaths, 'current', filePaths[currentIndex]);
  return (
    <AppView>
      {/*<ScrollingContentView*/}
      {/*  isStack={true}*/}
      {/*  refreshControl={<RefreshControl refreshing={isFetching} onRefresh={refetch} />}>*/}
      <SnippetPlayer uri={filePaths[currentIndex]} onEnd={handleEnd} />
      {/*{data.snippetVideoURLs.map((url, i) => (*/}
      {/*  <SnippetListItem key={i} url={url} />*/}
      {/*))}*/}
      {/*</ScrollingContentView>*/}
      <PrimaryActionButton testID={'previous-button'} buttonText={'Previous'} onPress={handlePrevious} />
      <PrimaryActionButton testID={'next-button'} buttonText={'Next'} onPress={handleEnd} />
    </AppView>
  );
};
