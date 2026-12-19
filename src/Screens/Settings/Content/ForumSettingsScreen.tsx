import {Formik} from 'formik';
import React, {useCallback, useEffect, useState} from 'react';
import {View} from 'react-native';
import {Item} from 'react-navigation-header-buttons';

import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {PickerField} from '#src/Components/Forms/Fields/PickerField';
import {SwitchRow} from '#src/Components/Forms/Fields/SwitchRow';
import {FormSection} from '#src/Components/Forms/FormSection';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {useConfig} from '#src/Context/Contexts/ConfigContext';
import {useForumFilter} from '#src/Context/Contexts/ForumFilterContext';
import {usePermissions} from '#src/Context/Contexts/PermissionsContext';
import {ForumSort, ForumSortDirection} from '#src/Enums/ForumSortFilter';
import {AppIcons} from '#src/Enums/Icons';
import {ForumSortDirectionHelpers, ForumSortHelpers} from '#src/Helpers/Enums/ForumSortFilterHelpers';
import {useAccountNotifications} from '#src/Hooks/Account/useAccountNotifications';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import {contentNotificationCategories} from '#src/Libraries/Notifications/Content';
import {useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';

export const ForumSettingsScreen = () => {
  const {appConfig, updateAppConfig} = useConfig();
  const {canEdit, isPushEnabled, togglePush} = useAccountNotifications();
  const {hasNotificationPermission} = usePermissions();
  const navigation = useCommonStack();
  const openPath = useOpenPath();
  const [defaultSortOrder, setDefaultSortOrder] = useState(appConfig.userPreferences.defaultForumSortOrder);
  const [defaultSortDirection, setDefaultSortDirection] = useState(appConfig.userPreferences.defaultForumSortDirection);
  const {setForumSortOrder, setForumSortDirection} = useForumFilter();
  const [highlightAlertWords, setHighlightAlertWords] = useState(appConfig.userPreferences.highlightForumAlertWords);

  const handleSortOrder = (value: ForumSort | undefined) => {
    updateAppConfig({
      userPreferences: {
        defaultForumSortOrder: value,
      },
    });
    setDefaultSortOrder(value);
    setForumSortOrder(value);
  };

  const handleSortDirection = (value: ForumSortDirection | undefined) => {
    updateAppConfig({
      userPreferences: {
        defaultForumSortDirection: value,
      },
    });
    setDefaultSortDirection(value);
    setForumSortDirection(value);
  };

  const handleHighlightAlerts = () => {
    updateAppConfig({
      userPreferences: {
        highlightForumAlertWords: !highlightAlertWords,
      },
    });
    setHighlightAlertWords(!highlightAlertWords);
  };

  /** Switches post images between the gallery and the stacked view. */
  const handleImageGalleryView = () => {
    updateAppConfig({
      userPreferences: {
        imageGalleryView: !appConfig.userPreferences.imageGalleryView,
      },
    });
  };

  const getNavButtons = useCallback(() => {
    return (
      <View>
        <MaterialHeaderButtons>
          <Item title={'Help'} iconName={AppIcons.help} onPress={() => openPath(AppPaths.forumHelp())} />
        </MaterialHeaderButtons>
      </View>
    );
  }, [openPath]);

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
    });
  }, [getNavButtons, navigation]);

  return (
    <AppView>
      <ScrollingContentView isStack={true}>
        <Formik initialValues={{}} onSubmit={() => {}}>
          <>
            <FormSection title={'General'}>
              <PickerField<ForumSort | undefined>
                name={'defaultForumSortOrder'}
                testID={'defaultForumSortOrder-button'}
                label={'Default Sort Order'}
                value={defaultSortOrder}
                choices={[ForumSort.create, ForumSort.title, ForumSort.update, ForumSort.event, undefined]}
                getTitle={value => ForumSortHelpers.getLabel(value)}
                helperText={
                  'Optionally specify the ordering you would like to see forum threads appear in. You can always change or disable this in the screen but your default will reset when the app re-launches. By default (or if set to None) the server will return results in Most Recent Post order.'
                }
                onSelect={handleSortOrder}
              />
              <PickerField<ForumSortDirection | undefined>
                name={'defaultForumSortDirection'}
                testID={'defaultForumSortDirection-button'}
                label={'Default Sort Direction'}
                value={defaultSortDirection}
                choices={[ForumSortDirection.ascending, ForumSortDirection.descending, undefined]}
                getTitle={value => ForumSortDirectionHelpers.getLabel(value)}
                helperText={
                  'Optionally specify the sort direction you would like to see forum threads appear in. You can always change or disable this in the screen but your default will reset when the app re-launches. By default (or if set to None) the server will return results in the Descending direction.'
                }
                onSelect={handleSortDirection}
              />
              <SwitchRow
                testID={'highlightForumAlertWords-switch'}
                label={'Highlight Forum Alert Words'}
                value={highlightAlertWords}
                helperText={
                  'Visually identify your alert keywords in forums like 🚨this🚨. Disabling this has no effect on your notifications for the alert words.'
                }
                onValueChange={handleHighlightAlerts}
              />
              <SwitchRow
                testID={'imageGalleryView-switch'}
                label={'Gallery View'}
                value={appConfig.userPreferences.imageGalleryView}
                helperText={
                  'Show the images in a post in one row that scrolls sideways. When off, each image is shown on its own line.'
                }
                onValueChange={handleImageGalleryView}
              />
            </FormSection>
            <FormSection title={'Push Notifications'}>
              <SwitchRow
                key={contentNotificationCategories.forumMention.configKey}
                testID={`${contentNotificationCategories.forumMention.configKey}-switch`}
                label={contentNotificationCategories.forumMention.title}
                value={isPushEnabled('forumMention')}
                onValueChange={() => togglePush(contentNotificationCategories.forumMention.configKey)}
                disabled={!canEdit || !hasNotificationPermission}
                helperText={contentNotificationCategories.forumMention.description}
              />
              <SwitchRow
                key={contentNotificationCategories.alertwordPost.configKey}
                testID={`${contentNotificationCategories.alertwordPost.configKey}-switch`}
                label={contentNotificationCategories.alertwordPost.title}
                value={isPushEnabled('alertwordPost')}
                onValueChange={() => togglePush(contentNotificationCategories.alertwordPost.configKey)}
                disabled={!canEdit || !hasNotificationPermission}
                helperText={contentNotificationCategories.alertwordPost.description}
              />
              <SwitchRow
                key={contentNotificationCategories.twitarrTeamForumMention.configKey}
                testID={`${contentNotificationCategories.twitarrTeamForumMention.configKey}-switch`}
                label={contentNotificationCategories.twitarrTeamForumMention.title}
                value={isPushEnabled('twitarrTeamForumMention')}
                onValueChange={() => togglePush(contentNotificationCategories.twitarrTeamForumMention.configKey)}
                disabled={!canEdit || !hasNotificationPermission}
                helperText={contentNotificationCategories.twitarrTeamForumMention.description}
              />
              <SwitchRow
                key={contentNotificationCategories.moderatorForumMention.configKey}
                testID={`${contentNotificationCategories.moderatorForumMention.configKey}-switch`}
                label={contentNotificationCategories.moderatorForumMention.title}
                value={isPushEnabled('moderatorForumMention')}
                onValueChange={() => togglePush(contentNotificationCategories.moderatorForumMention.configKey)}
                disabled={!canEdit || !hasNotificationPermission}
                helperText={contentNotificationCategories.moderatorForumMention.description}
              />
              <SwitchRow
                key={contentNotificationCategories.communitySupportForumMention.configKey}
                testID={`${contentNotificationCategories.communitySupportForumMention.configKey}-switch`}
                label={contentNotificationCategories.communitySupportForumMention.title}
                value={isPushEnabled('communitySupportForumMention')}
                onValueChange={() => togglePush(contentNotificationCategories.communitySupportForumMention.configKey)}
                disabled={!canEdit || !hasNotificationPermission}
                helperText={contentNotificationCategories.communitySupportForumMention.description}
              />
            </FormSection>
          </>
        </Formik>
      </ScrollingContentView>
    </AppView>
  );
};
