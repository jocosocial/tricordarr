import React, {type PropsWithChildren, useCallback, useMemo} from 'react';
import {useWindowDimensions} from 'react-native';
import DeviceInfo from 'react-native-device-info';

import {FormFactorContext} from '#src/Context/Contexts/FormFactorContext';
import {getWidthClass, selectByWidthClass, type WidthClassOptions} from '#src/Libraries/Layout/FormFactor';

// Static for the life of the process.
const isTabletDevice = DeviceInfo.isTablet();

/**
 * Publishes the window width class (compact / medium / expanded) and related form factor flags.
 * Backed by useWindowDimensions so Split View, Slide Over, rotation and Android freeform resize
 * are all reflected. Must sit above StyleProvider and the navigators.
 */
export const FormFactorProvider = ({children}: PropsWithChildren) => {
  const {width, height} = useWindowDimensions();
  const widthClass = getWidthClass(width);

  const select = useCallback(
    <T,>(options: WidthClassOptions<T>) => selectByWidthClass(widthClass, options),
    [widthClass],
  );

  const contextValue = useMemo(
    () => ({
      widthClass,
      isCompact: widthClass === 'compact',
      isMedium: widthClass === 'medium',
      isExpanded: widthClass === 'expanded',
      isPhoneLayout: widthClass === 'compact',
      isTabletLayout: widthClass !== 'compact',
      isLandscape: width > height,
      isTabletDevice,
      width,
      height,
      select,
    }),
    [widthClass, width, height, select],
  );

  return <FormFactorContext.Provider value={contextValue}>{children}</FormFactorContext.Provider>;
};
