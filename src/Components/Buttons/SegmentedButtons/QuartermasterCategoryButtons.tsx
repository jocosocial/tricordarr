import React from 'react';

import {AppSegmentedButtons} from '#src/Components/Buttons/SegmentedButtons/AppSegmentedButtons';
import {AppIcons} from '#src/Enums/Icons';
import {QuartermasterCategory} from '#src/Enums/QuartermasterCategory';
import {QuartermasterCategoryHelpers} from '#src/Helpers/Enums/QuartermasterCategoryHelpers';
import type {SegmentedButtonType} from '#src/Types';

interface QuartermasterCategoryButtonsProps {
  category: QuartermasterCategory;
  setCategory: (category: QuartermasterCategory) => void;
}

/**
 * Have/Need toggle for the Quartermastarr list, built like the Performers Official/Shadow toggle.
 */
export const QuartermasterCategoryButtons = ({category, setCategory}: QuartermasterCategoryButtonsProps) => {
  const buttons: SegmentedButtonType[] = QuartermasterCategoryHelpers.all.map(c => ({
    value: c,
    label: QuartermasterCategoryHelpers.getLabel(c),
    icon: c === QuartermasterCategory.have ? AppIcons.quartermasterHave : AppIcons.quartermasterNeed,
    testID: `quartermaster${QuartermasterCategoryHelpers.getLabel(c)}-button`,
  }));
  const onChange = (value: string) => setCategory(value as QuartermasterCategory);
  return <AppSegmentedButtons buttons={buttons} value={category} onValueChange={onChange} />;
};
