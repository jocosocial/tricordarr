import React, {useCallback, useMemo, useRef, useState} from 'react';
import {type LayoutChangeEvent, ScrollView, type ScrollViewInstance, StyleSheet, View} from 'react-native';

import {AccountCard} from '#src/Components/Cards/Account/AccountCard';
import {AppBottomSheet, bottomSheetItemGap} from '#src/Components/Sheets/AppBottomSheet';
import {AppBottomSheetButton} from '#src/Components/Sheets/AppBottomSheetButton';
import {useFormFactor} from '#src/Context/Contexts/FormFactorContext';
import {useSession} from '#src/Context/Contexts/SessionContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {AppIcons} from '#src/Enums/Icons';
import {useAccountSwitcher} from '#src/Hooks/Account/useAccountSwitcher';
import {useCanAddAccount} from '#src/Hooks/Account/useCanAddAccount';
import {type AccountListEntry, getAccountListEntries, isServerPreRegistration} from '#src/Libraries/Account';
import {AppPaths} from '#src/Libraries/AppPaths';
import {ACCOUNT_CARD_GAP, getAccountCardSize, getAccountRowOffset} from '#src/Libraries/Layout/AccountCards';
import {navigateToAddAccount} from '#src/Libraries/Navigation';
import {openPath} from '#src/Libraries/OpenPath';

/** Everything in the sheet but the picture, at the default text size. Only used until the sheet has measured itself. */
const ESTIMATED_HEIGHT_AROUND_PICTURE = 154;

interface AccountSwitcherSheetProps {
  isPresented: boolean;
  onDismiss: () => void;
}

/**
 * Quick account switcher: a row of cards, one per account or anonymous session, above Add Account and Manage Accounts.
 * Opened by long-pressing the account avatar.
 */
export const AccountSwitcherSheet = ({isPresented, onDismiss}: AccountSwitcherSheetProps) => {
  const {isCompact} = useFormFactor();
  const [measuredHeight, setMeasuredHeight] = useState<number | undefined>(undefined);
  const height = measuredHeight ?? getAccountCardSize(isCompact).picture + ESTIMATED_HEIGHT_AROUND_PICTURE;

  return (
    <AppBottomSheet
      title={'Accounts'}
      isPresented={isPresented}
      onDismiss={onDismiss}
      buttonCount={0}
      extraHeight={height + bottomSheetItemGap}
      scrollsSideways={true}>
      <AccountSwitcherSheetContent onHeight={setMeasuredHeight} />
    </AppBottomSheet>
  );
};

interface AccountSwitcherSheetContentProps {
  /** Called with the height of the content, which grows with the text size and when the buttons don't fit side by side. */
  onHeight: (height: number) => void;
}

/**
 * The cards and buttons, sized for the sheet's own width. The row opens with the current account in view. Everything
 * that starts a switch is disabled while one is in flight.
 */
const AccountSwitcherSheetContent = ({onHeight}: AccountSwitcherSheetContentProps) => {
  const {accounts, sessions, currentSession, serverProfiles, switchToSession} = useSession();
  const canAddAccount = useCanAddAccount();
  const {switchAccount, isSwitching} = useAccountSwitcher();
  const {isCompact} = useFormFactor();
  const {commonStyles, styleDefaults} = useStyles();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const hasScrolledRef = useRef(false);
  const cardSize = getAccountCardSize(isCompact);
  const padding = styleDefaults.marginSize;

  const isCurrentEntry = (entry: AccountListEntry) =>
    entry.kind === 'account'
      ? entry.account.accountID === currentSession?.accountID
      : entry.session.sessionID === currentSession?.sessionID;

  const entries = getAccountListEntries(accounts, sessions);
  const currentIndex = entries.findIndex(isCurrentEntry);

  // No explicit dismiss: a switch remounts the scope (sheet included), and a login redirect is a
  // navigation, which closes the sheet.
  const onSwitch = async (entry: AccountListEntry) => {
    if (isCurrentEntry(entry)) {
      return;
    }
    if (entry.kind === 'anonymous') {
      await switchToSession(entry.session.sessionID);
    } else {
      await switchAccount(entry.account);
    }
  };

  const onManage = () => openPath(AppPaths.accountsSettings(), {mode: 'popToOrPush'});

  /** Brings the current account into view once, when the sheet opens. After that the row is the user's to scroll. */
  const onRowLayout = (event: LayoutChangeEvent) => {
    if (hasScrolledRef.current) {
      return;
    }
    hasScrolledRef.current = true;
    const x = getAccountRowOffset({
      index: currentIndex,
      count: entries.length,
      cardWidth: cardSize.width,
      viewportWidth: event.nativeEvent.layout.width,
      padding,
    });
    if (x > 0) {
      scrollRef.current?.scrollTo({x, animated: false});
    }
  };

  const onLayout = useCallback(
    (event: LayoutChangeEvent) => onHeight(Math.ceil(event.nativeEvent.layout.height)),
    [onHeight],
  );

  const styles = useMemo(
    () =>
      StyleSheet.create({
        container: {
          alignSelf: 'stretch',
          ...commonStyles.gapSmall,
        },
        // The row runs to the edges of the sheet, past the sheet's own padding, so a cut off card shows there is more.
        row: {
          marginHorizontal: -padding,
        },
        rowContent: {
          flexGrow: 1,
          justifyContent: 'center',
          gap: ACCOUNT_CARD_GAP,
          paddingHorizontal: padding,
          // Room for the cards' shadow, which the scroll view would clip.
          paddingVertical: 4,
        },
        // Wraps when large text leaves no room for both buttons.
        buttons: {
          ...commonStyles.flexRow,
          ...commonStyles.gapSmall,
          flexWrap: 'wrap',
          justifyContent: 'center',
        },
        button: isCompact ? {flexGrow: 1} : {minWidth: 200},
      }),
    [commonStyles, isCompact, padding],
  );

  return (
    <View style={styles.container} onLayout={onLayout}>
      <ScrollView
        ref={scrollRef}
        horizontal={true}
        showsHorizontalScrollIndicator={false}
        scrollsToTop={false}
        style={styles.row}
        contentContainerStyle={styles.rowContent}
        onLayout={onRowLayout}
        testID={'accountSwitcher-row'}>
        {entries.map(entry => {
          const serverUrl = entry.kind === 'account' ? entry.account.serverUrl : entry.session.serverUrl;
          return (
            <AccountCard
              key={entry.key}
              entry={entry}
              size={cardSize}
              isCurrent={isCurrentEntry(entry)}
              isPreRegistration={isServerPreRegistration(serverProfiles.find(p => p.serverUrl === serverUrl))}
              onPress={() => onSwitch(entry)}
              testID={entry.kind === 'account' ? `switchAccount-${entry.key}` : `switchSession-${entry.key}`}
              disabled={isSwitching}
            />
          );
        })}
      </ScrollView>
      <View style={styles.buttons}>
        <AppBottomSheetButton
          buttonText={'Add Account'}
          icon={AppIcons.new}
          onPress={() => navigateToAddAccount()}
          testID={'addAccount-button'}
          disabled={!canAddAccount}
          compact={true}
          viewStyle={styles.button}
        />
        <AppBottomSheetButton
          buttonText={'Manage Accounts'}
          icon={AppIcons.altAccount}
          onPress={onManage}
          testID={'manageAccounts-button'}
          compact={true}
          viewStyle={styles.button}
        />
      </View>
    </View>
  );
};
