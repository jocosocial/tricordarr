import {createContext, useContext, useMemo} from 'react';

import {type FormFactor, withContainerWidth} from '#src/Libraries/Layout/FormFactor';

export type FormFactorContextType = FormFactor;

/** The window's form factor, from FormFactorProvider. */
export const FormFactorContext = createContext<FormFactorContextType>({} as FormFactorContextType);

/**
 * The width of the contained surface (bottom sheet, menu, dialog) the caller is rendered in, or undefined
 * when it is rendered directly in the window. Surfaces provide their measured width so content inside them
 * classifies against the surface: a 640 content column would otherwise center itself in an 800 wide sheet.
 */
export const FormFactorWidthContext = createContext<number | undefined>(undefined);

/** The form factor to lay out against: the containing surface's if there is one, else the window's. */
export const useFormFactor = (): FormFactorContextType => {
  const windowFormFactor = useContext(FormFactorContext);
  const containerWidth = useContext(FormFactorWidthContext);
  return useMemo(
    () => (containerWidth === undefined ? windowFormFactor : withContainerWidth(windowFormFactor, containerWidth)),
    [windowFormFactor, containerWidth],
  );
};

/** True inside a contained surface that provides its width. */
export const useIsWithinContainer = (): boolean => useContext(FormFactorWidthContext) !== undefined;

/**
 * True where the width in `FormFactorWidthContext` is a split view pane's, not a sheet's. A pane is part of the screen, so
 * it keeps the content column; a sheet or menu sizes itself and has none. Sheets reset it (`FormFactorWidthProvider`).
 */
export const PaneWidthContext = createContext(false);

/** True inside a bottom sheet, menu or dialog that provides its width, but not inside a split view pane. */
export const useIsWithinSheet = (): boolean => {
  const withinContainer = useIsWithinContainer();
  const isPane = useContext(PaneWidthContext);
  return withinContainer && !isPane;
};
