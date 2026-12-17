import {useNavigation} from '@react-navigation/native';
import React, {type ReactNode, useEffect} from 'react';
import {StyleSheet, View} from 'react-native';

import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {HalNetworkIcon} from '#src/Components/Icons/HalNetworkIcon';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useHalNetworkLocationQuery} from '#src/Queries/Dining/DiningQueries';

/**
 * Puts the ship-network or internet icon in the navigation header, for the dining screens, with the screen's own
 * header buttons (`actions`, memoized by the caller) beside it. The icon shows once the network probe has answered.
 */
export const useHalNetworkHeader = (actions?: ReactNode) => {
  const navigation = useNavigation();
  const {commonStyles} = useStyles();
  const {data: location} = useHalNetworkLocationQuery();

  useEffect(() => {
    const styles = StyleSheet.create({row: {...commonStyles.flexRow, ...commonStyles.alignItemsCenter}});
    navigation.setOptions({
      headerRight: () => (
        <View style={styles.row}>
          {location && <HalNetworkIcon location={location} />}
          {actions && <MaterialHeaderButtons>{actions}</MaterialHeaderButtons>}
        </View>
      ),
    });
  }, [actions, commonStyles, location, navigation]);
};
