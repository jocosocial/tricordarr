/** React Navigation's space on each side of a centered title, or of a title with no left button. */
const TITLE_MARGIN = 16;
/** React Navigation's space before a left-aligned title that follows a left button. */
const TITLE_MARGIN_AFTER_BUTTON = 4;

export interface HeaderSpaceInput {
  headerWidth: number;
  /** Safe area insets and any other space the header keeps outside its three containers. */
  outerSpacing: number;
  titleAlign: 'left' | 'center';
  /** Width of the left buttons without their container's padding. Zero when there are none. */
  leftWidth: number;
  leftPadding: number;
  /** Width of the right buttons without their container's padding. Zero when there are none. */
  rightWidth: number;
  rightPadding: number;
}

export interface HeaderSpace {
  /** The narrowest the left button container may be. */
  leftMinWidth: number;
  /** The narrowest the right button container may be. */
  rightMinWidth: number;
  /** The widest the title may be without reaching either set of buttons. */
  titleMaxWidth: number;
}

/**
 * How much of a navigation header its buttons need, and what that leaves for the title. Undefined when there are no
 * right buttons, so that such a header is laid out by React Navigation alone.
 */
export const getHeaderSpace = ({
  headerWidth,
  outerSpacing,
  titleAlign,
  leftWidth,
  leftPadding,
  rightWidth,
  rightPadding,
}: HeaderSpaceInput): HeaderSpace | undefined => {
  if (rightWidth <= 0) {
    return undefined;
  }
  const leftMinWidth = leftWidth + leftPadding;
  const rightMinWidth = rightWidth + rightPadding;
  const titleMargins = titleAlign === 'left' && leftWidth > 0 ? TITLE_MARGIN_AFTER_BUTTON : TITLE_MARGIN * 2;
  return {
    leftMinWidth,
    rightMinWidth,
    titleMaxWidth: Math.max(0, headerWidth - outerSpacing - leftMinWidth - rightMinWidth - titleMargins),
  };
};
