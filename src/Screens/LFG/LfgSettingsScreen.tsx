import React, {useCallback, useEffect, useState} from 'react';
import {View} from 'react-native';
import {Item} from 'react-navigation-header-buttons';

import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {SwitchRow} from '#src/Components/Forms/Fields/SwitchRow';
import {FormSection} from '#src/Components/Forms/FormSection';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {useConfig} from '#src/Context/Contexts/ConfigContext';
import {useLfgFilter} from '#src/Context/Contexts/LfgFilterContext';
import {usePermissions} from '#src/Context/Contexts/PermissionsContext';
import {AppIcons} from '#src/Enums/Icons';
import {useAccountNotifications} from '#src/Hooks/Account/useAccountNotifications';
import {contentNotificationCategories} from '#src/Libraries/Notifications/Content';
import {CommonStackComponents} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useSettingsStack} from '#src/Navigation/Stacks/Settings/SettingsStackComponents';

export const LfgSettingsScreen = () => {
  const {appConfig, updateAppConfig} = useConfig();
  const {canEdit, isPushEnabled, togglePush} = useAccountNotifications();
  const {hasNotificationPermission} = usePermissions();
  const navigation = useSettingsStack();
  const [hidePastLfgs, setHidePastLfgs] = useState(appConfig.schedule.hidePastLfgs);
  const {setLfgHidePastFilter} = useLfgFilter();

  const handleHidePastLfgs = () => {
    const newValue = !appConfig.schedule.hidePastLfgs;
    updateAppConfig({
      schedule: {
        hidePastLfgs: newValue,
      },
    });
    setHidePastLfgs(newValue);
    setLfgHidePastFilter(newValue);
  };

  const getNavButtons = useCallback(() => {
    return (
      <View>
        <MaterialHeaderButtons>
          <Item
            title={'Help'}
            iconName={AppIcons.help}
            onPress={() => navigation.push(CommonStackComponents.lfgHelpScreen)}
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
        <FormSection title={'General'}>
          <SwitchRow
            testID={'hidePastLfgs-switch'}
            label={'Hide Past LFGs by Default'}
            onValueChange={handleHidePastLfgs}
            helperText={
              'Default to not showing LFGs that have already happened. You can still use the filters to view them.'
            }
            value={hidePastLfgs}
          />
        </FormSection>
        <FormSection title={'Push Notifications'}>
          <SwitchRow
            key={contentNotificationCategories.fezUnreadMsg.configKey}
            testID={`${contentNotificationCategories.fezUnreadMsg.configKey}-switch`}
            label={contentNotificationCategories.fezUnreadMsg.title}
            value={isPushEnabled('fezUnreadMsg')}
            onValueChange={() => togglePush(contentNotificationCategories.fezUnreadMsg.configKey)}
            disabled={!canEdit || !hasNotificationPermission}
            helperText={contentNotificationCategories.fezUnreadMsg.description}
          />
          <SwitchRow
            key={contentNotificationCategories.joinedLFGStarting.configKey}
            testID={`${contentNotificationCategories.joinedLFGStarting.configKey}-switch`}
            label={contentNotificationCategories.joinedLFGStarting.title}
            value={isPushEnabled('joinedLFGStarting')}
            onValueChange={() => togglePush(contentNotificationCategories.joinedLFGStarting.configKey)}
            disabled={!canEdit || !hasNotificationPermission}
            helperText={contentNotificationCategories.joinedLFGStarting.description}
          />
          <SwitchRow
            key={contentNotificationCategories.addedToLFG.configKey}
            testID={`${contentNotificationCategories.addedToLFG.configKey}-switch`}
            label={contentNotificationCategories.addedToLFG.title}
            value={isPushEnabled('addedToLFG')}
            onValueChange={() => togglePush(contentNotificationCategories.addedToLFG.configKey)}
            disabled={!canEdit || !hasNotificationPermission}
            helperText={contentNotificationCategories.addedToLFG.description}
          />
          <SwitchRow
            key={contentNotificationCategories.lfgCanceled.configKey}
            testID={`${contentNotificationCategories.lfgCanceled.configKey}-switch`}
            label={contentNotificationCategories.lfgCanceled.title}
            value={isPushEnabled('lfgCanceled')}
            onValueChange={() => togglePush(contentNotificationCategories.lfgCanceled.configKey)}
            disabled={!canEdit || !hasNotificationPermission}
            helperText={contentNotificationCategories.lfgCanceled.description}
          />
        </FormSection>
      </ScrollingContentView>
    </AppView>
  );
};
