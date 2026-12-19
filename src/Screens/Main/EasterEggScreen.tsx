import type {StackScreenProps} from '@react-navigation/stack';
import React, {useCallback, useEffect} from 'react';
import {StyleSheet, View} from 'react-native';
import {Text} from 'react-native-paper';
import {Item} from 'react-navigation-header-buttons';

import ArcadeButton from '#src/Components/Buttons/ArcadeButton';
import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {AppView} from '#src/Components/Views/AppView';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {AppIcons} from '#src/Enums/Icons';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {useSoundEffect} from '#src/Hooks/UI/useSoundEffect';
import {AppPaths} from '#src/Libraries/AppPaths';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.easterEggScreen>;

export const EasterEggScreen = ({navigation}: Props) => {
  const openPath = useOpenPath();
  const {commonStyles} = useStyles();
  const {theme} = useAppTheme();
  const {playSound} = useSoundEffect('yeah.mp3');

  const getHeaderButtons = useCallback(() => {
    return (
      <View>
        <MaterialHeaderButtons>
          <Item title={'Help'} iconName={AppIcons.help} onPress={() => openPath(AppPaths.easterEggHelp())} />
        </MaterialHeaderButtons>
      </View>
    );
  }, [openPath]);

  useEffect(() => {
    navigation.setOptions({
      headerRight: getHeaderButtons,
    });
  }, [getHeaderButtons, navigation]);

  const styles = StyleSheet.create({
    container: {
      ...commonStyles.flex,
      ...commonStyles.alignItemsCenter,
      ...commonStyles.justifyCenter,
    },
    text: {
      ...commonStyles.bold,
      ...commonStyles.onNoteContainer,
    },
  });

  return (
    <AppView>
      <View style={styles.container}>
        <ArcadeButton testID={'easterEggYeah-button'} color={theme.colors.twitarrYellow} onPressIn={playSound}>
          <Text style={styles.text} variant={'displayMedium'}>
            YEAH
          </Text>
        </ArcadeButton>
      </View>
    </AppView>
  );
};
