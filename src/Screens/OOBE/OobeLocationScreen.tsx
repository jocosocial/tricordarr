import type {StackScreenProps} from '@react-navigation/stack';
import React, {useState} from 'react';
import {StyleSheet, View} from 'react-native';
import {Text} from 'react-native-paper';

import {OobeLocationCard} from '#src/Components/Cards/OobeLocationCard';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {OobeButtonsView} from '#src/Components/Views/OobeButtonsView';
import {useAppImage} from '#src/Context/Contexts/AppImageContext';
import {useOobe} from '#src/Context/Contexts/OobeContext';
import {useSession} from '#src/Context/Contexts/SessionContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {styleDefaults} from '#src/Context/Providers/StyleProvider';
import {OobeLocation} from '#src/Enums/OobeLocation';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppConstants} from '#src/Libraries/AppConstants';
import {AppPaths} from '#src/Libraries/AppPaths';
import type {OobeStackComponents, OobeStackParamList} from '#src/Navigation/Stacks/Oobe/OobeStackComponents';

// @ts-ignore
import mainviewDay from '#assets/mainview_day.jpg';
// @ts-ignore
import preregistration from '#assets/preregistration.jpg';

type Props = StackScreenProps<OobeStackParamList, typeof OobeStackComponents.oobeLocationScreen>;

// A plain View with its own style rather than PaddedContentView: this screen wants wider side
// margins than PaddedContentView's default (marginSize / 2), so most of its behavior would be
// getting overridden anyway. paddingHorizontal is doubled to the full marginSize to narrow the
// cards; paddingBottom mirrors PaddedContentView's default (small) spacing between sections.
const screenStyles = StyleSheet.create({
  titleContainer: {
    flex: 1,
    paddingHorizontal: styleDefaults.marginSize,
    paddingBottom: styleDefaults.marginSize / 2,
  },
  section: {
    flex: 1,
    paddingHorizontal: styleDefaults.marginSize,
    paddingBottom: styleDefaults.marginSize,
  },
});

/**
 * First-run setup asks where the user is, which decides the server the next step starts on.
 */
export const OobeLocationScreen = ({navigation}: Props) => {
  const openPath = useOpenPath();
  const {commonStyles} = useStyles();
  const {currentSession} = useSession();
  const {oobeCompleted} = useOobe();
  const {fromAsset} = useAppImage();
  const [selectedLocation, setSelectedLocation] = useState<OobeLocation | undefined>(undefined);

  const styles = StyleSheet.create({
    text: commonStyles.textCenter,
  });

  const onNextPress = () => {
    if (!selectedLocation) {
      return;
    }
    const locationServerUrl =
      selectedLocation === OobeLocation.land ? AppConstants.preRegistrationServerUrl : AppConstants.serverUrl;
    // Preserve the existing server when re-running setup after completion. Otherwise start on the
    // chosen location's server. Nothing is switched here; the account step does that.
    const serverUrl = oobeCompleted && currentSession ? currentSession.serverUrl : locationServerUrl;
    openPath(AppPaths.oobeServer({mode: 'firstRun', location: selectedLocation, serverUrl}));
  };

  const onBackPress = () => {
    navigation.goBack();
  };

  return (
    <AppView>
      <ScrollingContentView isStack={false}>
        <View style={screenStyles.titleContainer}>
          <Text style={styles.text} variant={'headlineMedium'}>
            Select your location:
          </Text>
        </View>
        <View style={screenStyles.section}>
          <OobeLocationCard
            title={'On Land'}
            description={
              "The cruise hasn't sailed yet. You're probably still packing, or having dreams of forgetting that extra cosplay you made."
            }
            image={fromAsset(preregistration, 'preregistration.jpg')}
            selected={selectedLocation === OobeLocation.land}
            onPress={() => setSelectedLocation(OobeLocation.land)}
            testID={'oobeLocationLand-card'}
          />
        </View>
        <View style={screenStyles.section}>
          <OobeLocationCard
            title={'On Ship'}
            description={
              "You're here! Standing on the ship, connected to ship WiFi, ready to sail. Or maybe you're already at sea."
            }
            image={fromAsset(mainviewDay, 'mainview_day.jpg')}
            selected={selectedLocation === OobeLocation.ship}
            onPress={() => setSelectedLocation(OobeLocation.ship)}
            testID={'oobeLocationShip-card'}
          />
        </View>
      </ScrollingContentView>
      <OobeButtonsView leftOnPress={onBackPress} rightOnPress={onNextPress} rightDisabled={!selectedLocation} />
    </AppView>
  );
};
