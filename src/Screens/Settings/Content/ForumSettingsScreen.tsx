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
import {PushNotificationConfig} from '#src/Libraries/AppConfig';
import {contentNotificationCategories} from '#src/Libraries/Notifications/Content';
import {CommonStackComponents, useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';

export const ForumSettingsScreen = () => {
  const {appConfig, updateAppConfig} = useConfig();
  const {hasNotificationPermission} = usePermissions();
  const navigation = useCommonStack();
  const [defaultSortOrder, setDefaultSortOrder] = useState(appConfig.userPreferences.defaultForumSortOrder);
  const [defaultSortDirection, setDefaultSortDirection] = useState(appConfig.userPreferences.defaultForumSortDirection);
  const {setForumSortOrder, setForumSortDirection} = useForumFilter();
  const [highlightAlertWords, setHighlightAlertWords] = useState(appConfig.userPreferences.highlightForumAlertWords);

  const handleSortOrder = (value: ForumSort | undefined) => {
    updateAppConfig({
      ...appConfig,
      userPreferences: {
        ...appConfig.userPreferences,
        defaultForumSortOrder: value,
      },
    });
    setDefaultSortOrder(value);
    setForumSortOrder(value);
  };

  const handleSortDirection = (value: ForumSortDirection | undefined) => {
    updateAppConfig({
      ...appConfig,
      userPreferences: {
        ...appConfig.userPreferences,
        defaultForumSortDirection: value,
      },
    });
    setDefaultSortDirection(value);
    setForumSortDirection(value);
  };

  const toggleValue = (configKey: keyof PushNotificationConfig) => {
    let pushConfig = appConfig.pushNotifications;
    // https://bobbyhadz.com/blog/typescript-cannot-assign-to-because-it-is-read-only-property
    (pushConfig[configKey] as boolean) = !appConfig.pushNotifications[configKey];
    updateAppConfig({
      ...appConfig,
      pushNotifications: pushConfig,
    });
  };

  const handleHighlightAlerts = () => {
    updateAppConfig({
      ...appConfig,
      userPreferences: {
        ...appConfig.userPreferences,
        highlightForumAlertWords: !highlightAlertWords,
      },
    });
    setHighlightAlertWords(!highlightAlertWords);
  };

  const getNavButtons = useCallback(() => {
    return (
      <View>
        <MaterialHeaderButtons>
          <Item
            title={'Help'}
            iconName={AppIcons.help}
            onPress={() => navigation.push(CommonStackComponents.forumHelpScreen)}
          />
        </MaterialHeaderButtons>
      </View>
    );
  }, [navigation]);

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
                anchorButtonMode={'contained'}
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
                anchorButtonMode={'contained'}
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
            </FormSection>
            <FormSection title={'Push Notifications'}>
              <SwitchRow
                key={contentNotificationCategories.forumMention.configKey}
                testID={`${contentNotificationCategories.forumMention.configKey}-switch`}
                label={contentNotificationCategories.forumMention.title}
                value={appConfig.pushNotifications.forumMention}
                onValueChange={() => toggleValue(contentNotificationCategories.forumMention.configKey)}
                disabled={!hasNotificationPermission}
                helperText={contentNotificationCategories.forumMention.description}
              />
              <SwitchRow
                key={contentNotificationCategories.alertwordPost.configKey}
                testID={`${contentNotificationCategories.alertwordPost.configKey}-switch`}
                label={contentNotificationCategories.alertwordPost.title}
                value={appConfig.pushNotifications.alertwordPost}
                onValueChange={() => toggleValue(contentNotificationCategories.alertwordPost.configKey)}
                disabled={!hasNotificationPermission}
                helperText={contentNotificationCategories.alertwordPost.description}
              />
              <SwitchRow
                key={contentNotificationCategories.twitarrTeamForumMention.configKey}
                testID={`${contentNotificationCategories.twitarrTeamForumMention.configKey}-switch`}
                label={contentNotificationCategories.twitarrTeamForumMention.title}
                value={appConfig.pushNotifications.twitarrTeamForumMention}
                onValueChange={() => toggleValue(contentNotificationCategories.twitarrTeamForumMention.configKey)}
                disabled={!hasNotificationPermission}
                helperText={contentNotificationCategories.twitarrTeamForumMention.description}
              />
              <SwitchRow
                key={contentNotificationCategories.moderatorForumMention.configKey}
                testID={`${contentNotificationCategories.moderatorForumMention.configKey}-switch`}
                label={contentNotificationCategories.moderatorForumMention.title}
                value={appConfig.pushNotifications.moderatorForumMention}
                onValueChange={() => toggleValue(contentNotificationCategories.moderatorForumMention.configKey)}
                disabled={!hasNotificationPermission}
                helperText={contentNotificationCategories.moderatorForumMention.description}
              />
              <SwitchRow
                key={contentNotificationCategories.communitySupportForumMention.configKey}
                testID={`${contentNotificationCategories.communitySupportForumMention.configKey}-switch`}
                label={contentNotificationCategories.communitySupportForumMention.title}
                value={appConfig.pushNotifications.communitySupportForumMention}
                onValueChange={() => toggleValue(contentNotificationCategories.communitySupportForumMention.configKey)}
                disabled={!hasNotificationPermission}
                helperText={contentNotificationCategories.communitySupportForumMention.description}
              />
            </FormSection>
          </>
        </Formik>
      </ScrollingContentView>
    </AppView>
  );
};
