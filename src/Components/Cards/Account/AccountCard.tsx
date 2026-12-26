import React, {useMemo, useState} from 'react';
import {StyleSheet, View} from 'react-native';
import {Surface, Text, TouchableRipple} from 'react-native-paper';

import {AppIcon} from '#src/Components/Icons/AppIcon';
import {APIImage} from '#src/Components/Images/APIImage';
import {useFeature} from '#src/Context/Contexts/FeatureContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {CappedTextScope} from '#src/Context/Providers/CappedTextScope';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {AppIcons} from '#src/Enums/Icons';
import {type AccountListEntry, accountName, accountStatusLabel, anonymousSessionName} from '#src/Libraries/Account';
import type {AccountCardSize} from '#src/Libraries/Layout/AccountCards';
import {serverUrlHost, wrappableServerUrlHost} from '#src/Libraries/ServerUrl';

const BADGE_SIZE = 28;

interface AccountCardProps {
  entry: AccountListEntry;
  size: AccountCardSize;
  /** The account in use, drawn in green with a check. */
  isCurrent: boolean;
  /** Marks an account whose server is in pre-registration mode. */
  isPreRegistration: boolean;
  onPress: () => void;
  disabled: boolean;
  testID: string;
}

/**
 * An account or anonymous session as a card: name, picture and server, in the style of the performer cards. An account
 * that is signed out says so on its picture. A long server wraps, and the card fills the height of the row it is in, so
 * that cards beside each other match.
 */
export const AccountCard = ({
  entry,
  size,
  isCurrent,
  isPreRegistration,
  onPress,
  disabled,
  testID,
}: AccountCardProps) => {
  const {commonStyles} = useStyles();
  const {theme} = useAppTheme();
  const {getIsDisabled} = useFeature();
  const [pictureFailed, setPictureFailed] = useState(false);

  const account = entry.kind === 'account' ? entry.account : undefined;
  const name = entry.kind === 'account' ? accountName(entry.account) : anonymousSessionName;
  const serverUrl = entry.kind === 'account' ? entry.account.serverUrl : entry.session.serverUrl;
  const server = serverUrlHost(serverUrl);
  const statusLabel = account ? accountStatusLabel(account) : undefined;
  const showPicture = account && !pictureFailed && !getIsDisabled(SwiftarrFeature.images);

  const styles = useMemo(() => {
    const cardColor = isCurrent ? theme.colors.twitarrPositiveButton : theme.colors.elevation.level1;
    const textColor = isCurrent ? theme.colors.onTwitarrPositiveButton : theme.colors.onSurface;
    return StyleSheet.create({
      card: {
        ...commonStyles.roundedBorderCard,
        flex: 1,
        backgroundColor: cardColor,
        opacity: disabled ? 0.5 : 1,
      },
      container: {
        width: size.width,
      },
      ripple: {
        flexGrow: 1,
        ...commonStyles.roundedBorderCard,
      },
      content: {
        ...commonStyles.alignItemsCenter,
        gap: 8,
        paddingVertical: 14,
        paddingHorizontal: 8,
      },
      name: {
        ...commonStyles.bold,
        color: textColor,
        textAlign: 'center',
        alignSelf: 'stretch',
      },
      server: {
        color: textColor,
        textAlign: 'center',
        alignSelf: 'stretch',
      },
      picture: {
        ...commonStyles.roundedBorder,
        ...commonStyles.alignItemsCenter,
        ...commonStyles.justifyCenter,
        width: size.picture,
        height: size.picture,
        overflow: 'hidden',
        backgroundColor: theme.colors.surfaceVariant,
      },
      image: {
        borderRadius: 0,
      },
      status: {
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        paddingVertical: 2,
        backgroundColor: theme.colors.inverseSurface,
      },
      statusText: {
        color: theme.colors.inverseOnSurface,
        textAlign: 'center',
      },
      badge: {
        ...commonStyles.alignItemsCenter,
        ...commonStyles.justifyCenter,
        position: 'absolute',
        top: -8,
        width: BADGE_SIZE,
        height: BADGE_SIZE,
        borderRadius: BADGE_SIZE / 2,
        borderWidth: 2,
        borderColor: cardColor,
      },
      checkBadge: {
        right: -8,
        backgroundColor: theme.colors.onTwitarrPositiveButton,
      },
      preRegistrationBadge: {
        left: -8,
        backgroundColor: theme.colors.surface,
      },
    });
  }, [commonStyles, disabled, isCurrent, size, theme.colors]);

  const checkBadgeStyle = {...styles.badge, ...styles.checkBadge};
  const preRegistrationBadgeStyle = {...styles.badge, ...styles.preRegistrationBadge};
  const accessibilityLabel = [name, server, statusLabel, isPreRegistration ? 'Pre-registration' : undefined]
    .filter(Boolean)
    .join(', ');

  return (
    <View style={styles.container}>
      <Surface style={styles.card} elevation={1}>
        <TouchableRipple
          style={styles.ripple}
          borderless={true}
          onPress={onPress}
          disabled={disabled}
          testID={testID}
          accessibilityRole={'button'}
          accessibilityLabel={accessibilityLabel}
          accessibilityState={{selected: isCurrent, disabled}}>
          <View style={styles.content}>
            <Text style={styles.name} numberOfLines={1}>
              {name}
            </Text>
            <View>
              <View style={styles.picture}>
                {showPicture ? (
                  <APIImage
                    path={account.userImage || account.userID}
                    staticSize={account.userImage ? 'thumb' : 'identicon'}
                    mode={'avatar'}
                    size={size.picture}
                    style={styles.image}
                    serverUrl={account.serverUrl}
                    disableTouch={true}
                    onLoadError={() => setPictureFailed(true)}
                  />
                ) : (
                  <AppIcon
                    icon={account ? AppIcons.user : AppIcons.anonymous}
                    size={size.picture / 2}
                    color={theme.colors.onSurfaceVariant}
                  />
                )}
                {statusLabel && (
                  <View style={styles.status}>
                    <CappedTextScope>
                      <Text
                        variant={'labelSmall'}
                        style={styles.statusText}
                        numberOfLines={2}
                        adjustsFontSizeToFit={true}>
                        {statusLabel}
                      </Text>
                    </CappedTextScope>
                  </View>
                )}
              </View>
              {isPreRegistration && (
                <View style={preRegistrationBadgeStyle}>
                  <AppIcon icon={AppIcons.preregistration} small={true} />
                </View>
              )}
              {isCurrent && (
                <View style={checkBadgeStyle}>
                  <AppIcon icon={AppIcons.check} small={true} color={theme.colors.twitarrPositiveButton} />
                </View>
              )}
            </View>
            <Text variant={'bodySmall'} style={styles.server}>
              {wrappableServerUrlHost(serverUrl)}
            </Text>
          </View>
        </TouchableRipple>
      </Surface>
    </View>
  );
};
