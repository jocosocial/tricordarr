import React from 'react';
import {Card, Text} from 'react-native-paper';

import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {HelpButtonHelpTopicView} from '#src/Components/Views/Help/Common/HelpButtonHelpTopicView';
import {HelpChapterTitleView} from '#src/Components/Views/Help/HelpChapterTitleView';
import {HelpTopicView} from '#src/Components/Views/Help/HelpTopicView';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {isAndroid, isIOS} from '#src/Libraries/Platform/Detection';

/**
 * Help for KrakenTalk voice calls. How a call rings differs by platform, so that part only describes the platform the
 * app is running on.
 */
export const KrakenTalkHelpScreen = () => {
  const {commonStyles} = useStyles();

  return (
    <AppView>
      <ScrollingContentView isStack={true} overScroll={true}>
        <HelpChapterTitleView title={'General'}>
          <PaddedContentView padTop={false}>
            <Card style={commonStyles.twitarrNegative}>
              <Card.Title
                titleNumberOfLines={0}
                title={'Warning: This is janky AF'}
                titleStyle={[commonStyles.onTwitarrButton, commonStyles.bold]}
                subtitleVariant={'bodyLarge'}
                subtitleStyle={[commonStyles.onTwitarrButton]}
              />
              <Card.Content>
                <Text style={[commonStyles.onTwitarrButton]}>
                  KrakenTalk in Tricordarr is EXTREMELY experimental.
                  {isIOS && ' You will likely have better luck with The Kraken app.'} Do NOT even think about using it
                  during an emergency.
                </Text>
              </Card.Content>
            </Card>
          </PaddedContentView>
          <HelpTopicView>
            It's kind of like Twitch.com, except audio-only and you can talk with the streamer in real time. Oh, and the
            streamer can only stream to one person at a time, which makes them sort of like a 'caller'.
          </HelpTopicView>
          <HelpTopicView>Put another way: on-board WiFi calling via Twitarr.</HelpTopicView>
        </HelpChapterTitleView>
        <HelpChapterTitleView title={'Restrictions'}>
          <HelpTopicView>
            You can only call users who have favorited you. Favoriting them allows them to call you.
          </HelpTopicView>
          <HelpTopicView>
            The person you are calling must have either Tricordarr or The Kraken running on their device and it must be
            actively connected to WiFi.
          </HelpTopicView>
        </HelpChapterTitleView>
        <HelpChapterTitleView title={'Incoming Calls'}>
          {isAndroid ? (
            <>
              <HelpTopicView>
                An incoming call rings with Answer and Decline buttons on its notification. Decline works even when
                Tricordarr is not open. Answer opens the app and connects the call.
              </HelpTopicView>
              <HelpTopicView>
                While a call is connected, a notification shows who you are talking to and for how long. Its Hang Up
                button ends the call.
              </HelpTopicView>
            </>
          ) : (
            <HelpTopicView>
              An incoming call rings on your device's call screen, where you can answer or decline it.
            </HelpTopicView>
          )}
          <HelpTopicView>
            If the call is answered or declined on another of your devices, this one stops ringing.
          </HelpTopicView>
        </HelpChapterTitleView>
        <HelpChapterTitleView title={'Actions'}>
          <HelpTopicView title={'Mute'} icon={'microphone'}>
            Stop sending your microphone audio. You can still hear the other person.
          </HelpTopicView>
          <HelpTopicView title={'Speaker'} icon={'volume-high'}>
            Switch between the earpiece and the speakerphone. The button is unavailable for a moment while the switch is
            applied, and always on tablets, which have no earpiece.
          </HelpTopicView>
          <HelpTopicView title={'Hang Up'} icon={'phone-hangup'}>
            End the call.
          </HelpTopicView>
          <HelpButtonHelpTopicView />
        </HelpChapterTitleView>
      </ScrollingContentView>
    </AppView>
  );
};
