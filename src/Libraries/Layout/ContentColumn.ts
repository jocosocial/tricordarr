import type {WidthClass} from '#src/Libraries/Layout/FormFactor';

export interface ContentColumnInputs {
  widthClass: WidthClass;
  /** An ancestor has already capped the width (AppView's wrapper, a scroll container, a ContentColumnView). */
  isWithinContentColumn: boolean;
  /** Inside a bottom sheet, dialog or menu, which size themselves. */
  isWithinSheet: boolean;
  /** Inside one pane of a split view. */
  isWithinSplitView: boolean;
  /** The caller opted out, such as AppView `contentWidth='full'`. */
  disabled: boolean;
}

/**
 * Whether a container should cap its width to the content column. Phones never cap, and a container
 * inside a surface that already constrains the width never caps again, so a ContentColumnView placed
 * in a capped AppView does not center a second column inside the first.
 */
export const shouldApplyContentColumn = ({
  widthClass,
  isWithinContentColumn,
  isWithinSheet,
  isWithinSplitView,
  disabled,
}: ContentColumnInputs): boolean => {
  if (widthClass === 'compact' || disabled) {
    return false;
  }
  return !(isWithinContentColumn || isWithinSheet || isWithinSplitView);
};
