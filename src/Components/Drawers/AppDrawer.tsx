import {useBackHandler} from '@react-native-community/hooks';
import {useNavigation} from '@react-navigation/native';
import * as React from 'react';
import {type PropsWithChildren, useCallback, useEffect, useMemo} from 'react';
import {ScrollView, StyleSheet} from 'react-native';
import DeviceInfo from 'react-native-device-info';
import {Drawer} from 'react-native-drawer-layout';
import {Badge, Drawer as PaperDrawer} from 'react-native-paper';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {useDrawer} from '#src/Context/Contexts/DrawerContext';
import {useOobe} from '#src/Context/Contexts/OobeContext';
import {usePreRegistration} from '#src/Context/Contexts/PreRegistrationContext';
import {usePrivilege} from '#src/Context/Contexts/PrivilegeContext';
import {useRoles} from '#src/Context/Contexts/RoleContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {AppIcons} from '#src/Enums/Icons';
import {useCommunitySupportAccess} from '#src/Hooks/CommunitySupport/useCommunitySupportAccess';
import {useOpenExternalUrl} from '#src/Hooks/UI/useOpenExternalUrl';
import {appSiteUrl, appUrl} from '#src/Libraries/UrlParser';
import {useUserNotificationDataQuery} from '#src/Queries/Alert/NotificationQueries';
import {useUserProfileQuery} from '#src/Queries/User/UserQueries';

export const AppDrawer = ({children}: PropsWithChildren) => {
  const openUrl = useOpenExternalUrl();
  const {drawerOpen, setDrawerOpen} = useDrawer();
  const {oobeCompleted} = useOobe();
  const {preRegistrationMode} = usePreRegistration();
  const {hasTwitarrTeam, hasModerator, hasVerified} = usePrivilege();
  const {hasShutternaut, hasShutternautManager, hasAccountManager, hasHuntManager, hasPerformerSelfEditor} = useRoles();
  const canAccessCommunitySupport = useCommunitySupportAccess();
  const {data: userNotificationData} = useUserNotificationDataQuery({
    enabled: oobeCompleted && !preRegistrationMode,
  });
  const {data: profilePublicData} = useUserProfileQuery({enabled: oobeCompleted});
  const {commonStyles} = useStyles();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();

  const styles = useMemo(
    () =>
      StyleSheet.create({
        drawer: {
          ...commonStyles.background,
          paddingTop: insets.top,
          paddingBottom: insets.bottom,
        },
      }),
    [commonStyles.background, insets.bottom, insets.top],
  );

  /**
   * Close drawer when navigation events occur. Previously this was a function
   * that took a URL and closed the drawer. But that didn't account for tapping
   * a notification quick action (such as notification settings) which would
   * trigger a navigation event but would not close the drawer.
   */
  useEffect(() => {
    if (!drawerOpen) {
      return;
    }
    const unsubscribe = navigation.addListener('state', () => {
      setDrawerOpen(false);
    });
    return unsubscribe;
  }, [navigation, drawerOpen, setDrawerOpen]);

  /**
   * Stable open/close handlers. react-native-drawer-layout restarts its
   * spring whenever these identities change.
   */
  const onDrawerOpen = useCallback(() => {
    setDrawerOpen(true);
  }, [setDrawerOpen]);

  const onDrawerClose = useCallback(() => {
    setDrawerOpen(false);
  }, [setDrawerOpen]);

  /**
   * Close the drawer on Android Back before navigation or the root exit guard.
   */
  const handleDrawerBackPress = useCallback(() => {
    if (drawerOpen) {
      setDrawerOpen(false);
      return true;
    }
    return false;
  }, [drawerOpen, setDrawerOpen]);

  useBackHandler(handleDrawerBackPress);

  const getModBadge = () => {
    let count = 0;
    if (userNotificationData?.moderatorData) {
      count += userNotificationData.moderatorData.openReportCount;
      count += userNotificationData.moderatorData.newModeratorForumMentionCount;
      count += userNotificationData.moderatorData.newModeratorSeamailMessageCount;
    }
    if (count) {
      return <Badge>{count}</Badge>;
    }
  };

  const getCommunitySupportBadge = () => {
    let count = 0;
    if (userNotificationData?.communitySupportData) {
      count += userNotificationData.communitySupportData.openReportCount;
      count += userNotificationData.communitySupportData.newForumMentionCount;
      count += userNotificationData.communitySupportData.newSeamailMessageCount;
    }
    if (count) {
      return <Badge>{count}</Badge>;
    }
  };

  const getTTBadge = () => {
    let count = 0;
    if (userNotificationData?.moderatorData) {
      count += userNotificationData.moderatorData.newTTForumMentionCount;
    }
    if (count) {
      return <Badge>{count}</Badge>;
    }
  };

  return (
    <Drawer
      drawerStyle={styles.drawer}
      open={drawerOpen}
      onOpen={onDrawerOpen}
      onClose={onDrawerClose}
      swipeEnabled={false}
      renderDrawerContent={() => {
        return (
          <ScrollView scrollsToTop={false}>
            <PaperDrawer.Section title={'Community'} showDivider={false}>
              {hasVerified && (
                <>
                  <PaperDrawer.Item
                    label={`Your Profile (${profilePublicData?.header.username})`}
                    icon={AppIcons.profile}
                    onPress={() => openUrl(appUrl('profile'))}
                  />
                  <PaperDrawer.Item
                    label={'Directory'}
                    icon={AppIcons.group}
                    onPress={() => openUrl(appUrl('users'))}
                  />
                  <PaperDrawer.Item
                    label={'Favorite Users'}
                    icon={AppIcons.userFavorite}
                    onPress={() => openUrl(appUrl('favorites'))}
                  />
                </>
              )}
              <PaperDrawer.Item
                label={'Performers'}
                icon={AppIcons.performer}
                onPress={() => openUrl(appUrl('performers'))}
              />
              <PaperDrawer.Item
                label={'Quartermastarr'}
                icon={AppIcons.quartermaster}
                onPress={() => openUrl(appUrl('quartermaster'))}
              />
            </PaperDrawer.Section>
            <PaperDrawer.Section title={'Entertainment'} showDivider={false}>
              {hasVerified && (
                <PaperDrawer.Item
                  label={'Photo Stream'}
                  icon={AppIcons.photostream}
                  onPress={() => openUrl(appUrl('photostream'))}
                />
              )}
              {hasVerified && (
                <PaperDrawer.Item
                  label={'Micro Karaoke'}
                  icon={AppIcons.microKaraoke}
                  onPress={() => openUrl(appUrl('microkaraoke'))}
                />
              )}
              <PaperDrawer.Item
                label={'Board Games'}
                icon={AppIcons.games}
                onPress={() => openUrl(appUrl('boardgames'))}
              />
              <PaperDrawer.Item label={'Karaoke'} icon={AppIcons.karaoke} onPress={() => openUrl(appUrl('karaoke'))} />
              <PaperDrawer.Item label={'Lighter'} icon={AppIcons.lighter} onPress={() => openUrl(appUrl('lighter'))} />
              <PaperDrawer.Item
                label={'Daily Themes'}
                icon={AppIcons.dailyTheme}
                onPress={() => openUrl(appUrl('dailyThemes'))}
              />
              <PaperDrawer.Item label={'Puzzle Hunts'} icon={AppIcons.hunts} onPress={() => openUrl(appUrl('hunts'))} />
            </PaperDrawer.Section>
            <PaperDrawer.Section title={'Documentation'} showDivider={false}>
              <PaperDrawer.Item label={'Deck Map'} icon={AppIcons.map} onPress={() => openUrl(appUrl('map'))} />
              <PaperDrawer.Item label={'Time Zones'} icon={AppIcons.time} onPress={() => openUrl(appUrl('time'))} />
              <PaperDrawer.Item label={'JoCo Cruise FAQ'} icon={AppIcons.faq} onPress={() => openUrl(appUrl('faq'))} />
              <PaperDrawer.Item
                label={'Code of Conduct'}
                icon={AppIcons.codeofconduct}
                onPress={() => openUrl(appUrl('codeOfConduct'))}
              />
              <PaperDrawer.Item label={'Help Manual'} icon={AppIcons.help} onPress={() => openUrl(appUrl('help'))} />
            </PaperDrawer.Section>
            <PaperDrawer.Section title={'Special Roles'} showDivider={false}>
              <PaperDrawer.Item
                label={'Shadow Event Host Form'}
                icon={AppIcons.feedback}
                onPress={() => openUrl(appUrl('eventfeedback'))}
              />
              {(hasPerformerSelfEditor || hasTwitarrTeam) && (
                <PaperDrawer.Item
                  label={'Performer Profile'}
                  icon={AppIcons.performer}
                  onPress={() => openUrl(appUrl('performer', 'shadow', 'self'))}
                />
              )}
              {(hasShutternaut || hasShutternautManager || hasTwitarrTeam) && (
                <PaperDrawer.Item
                  label={'Shutternauts'}
                  icon={AppIcons.shutternaut}
                  onPress={() => openUrl(appUrl('shutternauts'))}
                />
              )}
              {(hasAccountManager || hasTwitarrTeam) && (
                <PaperDrawer.Item
                  label={'Registration Codes'}
                  icon={AppIcons.registrationCode}
                  onPress={() => openUrl(appUrl('admin', 'regcodes'))}
                />
              )}
              {(hasHuntManager || hasTwitarrTeam) && (
                <PaperDrawer.Item
                  label={'Manage Puzzle Hunts'}
                  icon={AppIcons.hunts}
                  onPress={() => openUrl(appUrl('admin', 'hunts'))}
                />
              )}
              {canAccessCommunitySupport && (
                <PaperDrawer.Item
                  label={'Community Support'}
                  icon={AppIcons.communitySupport}
                  onPress={() => openUrl(appUrl('communitysupport'))}
                  right={getCommunitySupportBadge}
                />
              )}
              {hasModerator && (
                <PaperDrawer.Item
                  label={'Moderator Actions'}
                  icon={AppIcons.moderator}
                  onPress={() => openUrl(appUrl('moderator'))}
                  right={getModBadge}
                />
              )}
              {hasTwitarrTeam && (
                <PaperDrawer.Item
                  label={'Server Admin'}
                  icon={AppIcons.admin}
                  onPress={() => openUrl(appUrl('admin'))}
                  right={getTTBadge}
                />
              )}
            </PaperDrawer.Section>
            <PaperDrawer.Section title={'Advanced'} showDivider={false}>
              <PaperDrawer.Item
                label={'Settings'}
                icon={AppIcons.settings}
                onPress={() => openUrl(appUrl('settings'))}
              />
              <PaperDrawer.Item
                label={'Twitarr Web UI'}
                icon={AppIcons.webview}
                onPress={() => openUrl(appSiteUrl())}
              />
            </PaperDrawer.Section>
            <PaperDrawer.Section title={`Version ${DeviceInfo.getVersion()}`} showDivider={false}>
              <></>
            </PaperDrawer.Section>
          </ScrollView>
        );
      }}>
      {children}
    </Drawer>
  );
};
