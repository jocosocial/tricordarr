import React from 'react';
import {StyleSheet, View} from 'react-native';
import {Text} from 'react-native-paper';

import {PerformerBioCard} from '#src/Components/Cards/Performer/PerformerBioCard';
import {PerformerEventsCard} from '#src/Components/Cards/Performer/PerformerEventsCard';
import {PerformerLinksCard} from '#src/Components/Cards/Performer/PerformerLinksCard';
import {PerformerYearsCard} from '#src/Components/Cards/Performer/PerformerYearsCard';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {AppIcon} from '#src/Components/Icons/AppIcon';
import {APIImage} from '#src/Components/Images/APIImage';
import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {AppIcons} from '#src/Enums/Icons';
import type {PerformerData} from '#src/Structs/ControllerStructs';

interface Props {
  performerData: PerformerData;
  onRefresh?: () => Promise<void>;
  /** True only while a refresh the user pulled for is running. */
  refreshing?: boolean;
}

/**
 * A performer's page: who they are in the middle, then groups for the bio, events, links and years. The events come right
 * after the bio, because when to see them is what most people open the page for.
 */
export const PerformerScreenBase = ({performerData, onRefresh, refreshing = false}: Props) => {
  const {commonStyles} = useStyles();

  const styles = StyleSheet.create({
    image: {
      ...commonStyles.roundedBorderLarge,
      ...commonStyles.headerImage,
    },
    listContentContainer: {
      ...commonStyles.flexRow,
      ...commonStyles.justifyCenter,
    },
    titleContentContainer: {
      ...commonStyles.flexColumn,
      ...commonStyles.alignItemsCenter,
    },
  });

  if (!performerData) {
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
        <PaddedContentView style={styles.listContentContainer} padTop={true}>
          {performerData.header.photo && (
            <APIImage path={performerData.header.photo} mode={'image'} style={styles.image} staticSize={'full'} />
          )}
        </PaddedContentView>
        <PaddedContentView style={styles.listContentContainer} padBottom={false}>
          <Text variant={'headlineMedium'} selectable={true}>
            {performerData.header.name}
            {performerData.header.isOfficialPerformer && (
              <>
                &nbsp;
                <AppIcon icon={AppIcons.official} />
              </>
            )}
          </Text>
        </PaddedContentView>
        {performerData.pronouns && (
          <PaddedContentView style={styles.listContentContainer}>
            <Text variant={'bodyMedium'} selectable={true}>
              {performerData.pronouns}
            </Text>
          </PaddedContentView>
        )}
        {(performerData.title || performerData.organization) && (
          <PaddedContentView style={styles.listContentContainer}>
            <View style={styles.titleContentContainer}>
              {performerData.title && <Text selectable={true}>{performerData.title}</Text>}
              {performerData.organization && <Text selectable={true}>{performerData.organization}</Text>}
            </View>
          </PaddedContentView>
        )}
        {performerData.bio && <PerformerBioCard bio={performerData.bio} />}
        <PerformerEventsCard events={performerData.events} />
        <PerformerLinksCard data={performerData} />
        <PerformerYearsCard years={performerData.yearsAttended} />
      </ScrollingContentView>
    </AppView>
  );
};
