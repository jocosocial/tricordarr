import React from 'react';
import {Text} from 'react-native-paper';

import {TodayCard, type TodayCardTone} from '#src/Components/Cards/TodayCard';
import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {BaseWarningView} from '#src/Components/Views/Warnings/BaseWarningView';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {AppIcons} from '#src/Enums/Icons';

const tones: TodayCardTone[] = ['surface', 'positive', 'neutral', 'negative'];

/**
 * Developer reference that renders `TodayCard` in every tone, with and without an icon, a subtitle and a dismiss
 * button, plus a dismissible warning banner, as a single place to check Today card spacing after a layout change. See `docs/Code Notes.md`,
 * "Today card layout".
 */
export const TodayCardGalleryScreen = () => {
  const {commonStyles} = useStyles();
  const bodyStyle = commonStyles.onTwitarrButton;

  return (
    <AppView>
      <ScrollingContentView isStack={true}>
        {tones.map(tone => {
          const text = tone === 'surface' ? undefined : bodyStyle;
          return (
            <React.Fragment key={tone}>
              <PaddedContentView padTop={true}>
                <TodayCard title={`${tone}: title only`} tone={tone}>
                  <Text style={text}>Body text. Its left edge lines up with the title.</Text>
                </TodayCard>
              </PaddedContentView>
              <PaddedContentView>
                <TodayCard title={`${tone}: dismiss`} tone={tone} onDismiss={() => {}}>
                  <Text style={text}>With a dismiss button.</Text>
                </TodayCard>
              </PaddedContentView>
              <PaddedContentView>
                <TodayCard title={`${tone}: icon`} icon={AppIcons.moderator} tone={tone} onDismiss={() => {}}>
                  <Text style={text}>Icon and title are centered on one line.</Text>
                </TodayCard>
              </PaddedContentView>
              <PaddedContentView>
                <TodayCard title={`${tone}: subtitle`} subtitle={'A subtitle'} tone={tone} onDismiss={() => {}}>
                  <Text style={text}>The dismiss button stays level with the other cards.</Text>
                </TodayCard>
              </PaddedContentView>
              <PaddedContentView>
                <TodayCard title={`${tone}: no body`} tone={tone} onDismiss={() => {}} />
              </PaddedContentView>
            </React.Fragment>
          );
        })}
        <PaddedContentView>
          <TodayCard title={'Full-bleed content'} contentInset={false} onDismiss={() => {}}>
            <Text>No side padding around the children.</Text>
          </TodayCard>
        </PaddedContentView>
        <PaddedContentView>
          <BaseWarningView
            variant={'neutral'}
            title={'Warning banner'}
            message={'Short banner with a dismiss button.'}
            onDismiss={() => {}}
          />
        </PaddedContentView>
      </ScrollingContentView>
    </AppView>
  );
};
