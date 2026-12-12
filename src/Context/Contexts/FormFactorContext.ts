import {createContext, useContext} from 'react';

import type {WidthClass, WidthClassOptions} from '#src/Libraries/Layout/FormFactor';

export interface FormFactorContextType {
  widthClass: WidthClass;
  isCompact: boolean;
  isMedium: boolean;
  isExpanded: boolean;
  /** compact */
  isPhoneLayout: boolean;
  /** medium | expanded */
  isTabletLayout: boolean;
  isLandscape: boolean;
  /** DeviceInfo.isTablet(). Device-level quirks only; layout decisions use widthClass. */
  isTabletDevice: boolean;
  width: number;
  height: number;
  select: <T>(options: WidthClassOptions<T>) => T | undefined;
}

export const FormFactorContext = createContext<FormFactorContextType>({} as FormFactorContextType);

export const useFormFactor = () => useContext(FormFactorContext);
