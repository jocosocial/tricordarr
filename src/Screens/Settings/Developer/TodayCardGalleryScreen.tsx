import React, {useMemo} from 'react';
import type {TextStyle, ViewStyle} from 'react-native';
import {Text} from 'react-native-paper';

import {AppUpdateCard} from '#src/Components/Cards/MainScreen/AppUpdateCard';
import {TodayClockWarningCardInner} from '#src/Components/Cards/MainScreen/TodayClockWarningCard';
import {TodayCommunitySupportCardInner} from '#src/Components/Cards/MainScreen/TodayCommunitySupportCard';
import {TodayModeratorCardInner} from '#src/Components/Cards/MainScreen/TodayModeratorCard';
import {TodayPreRegistrationCardInner} from '#src/Components/Cards/MainScreen/TodayPreRegistrationCard';
import {TodayTimezoneWarningCardInner} from '#src/Components/Cards/MainScreen/TodayTimezoneWarningCard';
import {TodayTwitarrTeamCardInner} from '#src/Components/Cards/MainScreen/TodayTwitarrTeamCard';
import {TodayWelcomeAboardCardInner} from '#src/Components/Cards/MainScreen/TodayWelcomeAboardCard';
import {TodayCard} from '#src/Components/Cards/TodayCard';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {TodayCardsView} from '#src/Components/Views/Today/TodayCardsView';
import {BaseWarningView} from '#src/Components/Views/Warnings/BaseWarningView';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {AppIcons} from '#src/Enums/Icons';

const noop = () => {};

interface GalleryVariant {
  name: string;
  style?: ViewStyle;
  color?: string;
  textStyle?: TextStyle;
}

/**
 * Developer reference that renders `TodayCard` in each style the Today screen uses, followed by the real Today cards
 * with sample data, as one place to check card spacing and wording after a change. Dismiss buttons do nothing here.
 */
export const TodayCardGalleryScreen = () => {
  const {commonStyles} = useStyles();
  const variants = useMemo<GalleryVariant[]>(() => {
    const onColor = commonStyles.onTwitarrButton;
    return [
      {name: 'surface'},
      {name: 'positive', style: commonStyles.twitarrPositive, color: onColor.color, textStyle: onColor},
      {name: 'neutral', style: commonStyles.twitarrNeutral, color: onColor.color, textStyle: onColor},
      {name: 'negative', style: commonStyles.twitarrNegative, color: onColor.color, textStyle: onColor},
    ];
  }, [commonStyles]);

  return (
    <AppView>
      <ScrollingContentView isStack={true}>
        <TodayCardsView>
          {variants.map(({name, style, color, textStyle: text}) => {
            return (
              <React.Fragment key={name}>
                <TodayCard title={`${name}: title only`} style={style} color={color}>
                  <Text style={text}>Body text. Its left edge lines up with the title.</Text>
                </TodayCard>
                <TodayCard title={`${name}: dismiss`} style={style} color={color} onDismiss={() => {}}>
                  <Text style={text}>With a dismiss button.</Text>
                </TodayCard>
                <TodayCard
                  title={`${name}: icon`}
                  icon={AppIcons.moderator}
                  style={style}
                  color={color}
                  onDismiss={() => {}}>
                  <Text style={text}>Icon and title are centered on one line.</Text>
                </TodayCard>
                <TodayCard
                  title={`${name}: subtitle`}
                  subtitle={'A subtitle'}
                  style={style}
                  color={color}
                  onDismiss={() => {}}>
                  <Text style={text}>The dismiss button stays level with the other cards.</Text>
                </TodayCard>
                <TodayCard title={`${name}: no body`} style={style} color={color} onDismiss={() => {}} />
              </React.Fragment>
            );
          })}
          <TodayCard title={'Full-bleed content'} contentInset={false} onDismiss={() => {}} onHeaderPress={() => {}}>
            <Text>No side padding around the children.</Text>
          </TodayCard>
          <TodayClockWarningCardInner clockSkewMs={12 * 60 * 1000} onDismiss={noop} />
          <TodayTimezoneWarningCardInner onDismiss={noop} />
          <AppUpdateCard currentVersion={'1.0.0'} latestVersion={'2.0.0'} />
          <TodayWelcomeAboardCardInner onDismiss={noop} />
          <TodayPreRegistrationCardInner onDismiss={noop} />
          <TodayCommunitySupportCardInner
            summary={{openReportCount: 3, newSeamailMessageCount: 2, newForumMentionCount: 1}}
            onDismiss={noop}
          />
          <TodayModeratorCardInner
            moderatorData={{
              openReportCount: 3,
              newModeratorSeamailMessageCount: 2,
              newModeratorForumMentionCount: 1,
              newTTSeamailMessageCount: 0,
              newTTForumMentionCount: 0,
            }}
            onDismiss={noop}
          />
          <TodayTwitarrTeamCardInner
            moderatorData={{
              openReportCount: 0,
              newModeratorSeamailMessageCount: 0,
              newModeratorForumMentionCount: 0,
              newTTSeamailMessageCount: 2,
              newTTForumMentionCount: 1,
            }}
            onDismiss={noop}
          />
          <BaseWarningView
            variant={'neutral'}
            title={'Warning banner'}
            message={'Short banner with a dismiss button.'}
            onDismiss={() => {}}
          />
        </TodayCardsView>
      </ScrollingContentView>
    </AppView>
  );
};
