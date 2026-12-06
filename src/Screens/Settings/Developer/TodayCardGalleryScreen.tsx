import React, {useMemo} from 'react';
import type {TextStyle, ViewStyle} from 'react-native';
import {Text} from 'react-native-paper';

import {TodayCard} from '#src/Components/Cards/TodayCard';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {TodayCardsView} from '#src/Components/Views/Today/TodayCardsView';
import {BaseWarningView} from '#src/Components/Views/Warnings/BaseWarningView';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {AppIcons} from '#src/Enums/Icons';

interface GalleryVariant {
  name: string;
  style?: ViewStyle;
  color?: string;
  textStyle?: TextStyle;
}

/**
 * Developer reference that renders `TodayCard` in each style the Today screen uses, as one place to check card spacing
 * after a layout change.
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
