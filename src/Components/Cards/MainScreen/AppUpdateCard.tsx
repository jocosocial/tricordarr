import React from 'react';
import {Platform, StyleSheet, View} from 'react-native';
import {Card, Text, TouchableRipple} from 'react-native-paper';

import {AppIcon} from '#src/Components/Icons/AppIcon';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {AppIcons} from '#src/Enums/Icons';
import {useServerUrl} from '#src/Hooks/Server/useServerUrl';
import {useOpenExternalUrl} from '#src/Hooks/UI/useOpenExternalUrl';

interface AppUpdateCardProps {
  currentVersion: string;
  latestVersion: string;
}

export const AppUpdateCard = (props: AppUpdateCardProps) => {
  const openUrl = useOpenExternalUrl();
  const serverUrl = useServerUrl();
  const {commonStyles} = useStyles();
  const {theme} = useAppTheme();

  const styles = StyleSheet.create({
    card: {
      ...commonStyles.twitarrNegative,
      ...commonStyles.onTwitarrButton,
    },
    content: {
      ...commonStyles.marginVertical,
    },
    textWrapper: {
      ...commonStyles.flexRow,
      ...commonStyles.alignItemsCenter,
      ...commonStyles.marginBottomSmall,
    },
    headerText: {
      ...commonStyles.flexShrink,
      minWidth: 0,
      ...commonStyles.onTwitarrButton,
      ...commonStyles.bold,
    },
    bodyText: {
      ...commonStyles.onTwitarrButton,
    },
  });

  const onPress = () =>
    openUrl(
      Platform.select({
        android: 'https://play.google.com/store/apps/details?id=com.tricordarr',
        ios: 'https://apps.apple.com/us/app/tricordarr/id6754777522',
        default: serverUrl,
      }),
    );

  return (
    <Card style={styles.card}>
      <TouchableRipple onPress={onPress}>
        <View>
          <Card.Content style={styles.content}>
            <View style={styles.textWrapper}>
              <AppIcon icon={AppIcons.twitarr} color={theme.colors.onTwitarrNegativeButton} />
              <Text style={styles.headerText}>Tricordarr is out of date.</Text>
            </View>
            <View>
              <Text style={styles.bodyText}>
                Update to the latest version ({props.latestVersion}) to ensure a smooth experience. You are currently
                running version {props.currentVersion}.
              </Text>
            </View>
          </Card.Content>
        </View>
      </TouchableRipple>
    </Card>
  );
};
