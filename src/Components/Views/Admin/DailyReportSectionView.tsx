import React, {useMemo} from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import {Text} from 'react-native-paper';

import {AppIcon} from '#src/Components/Icons/AppIcon';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {AppIcons} from '#src/Enums/Icons';
import {
  DAILY_REPORT_DRAFTED_LABEL,
  DAILY_REPORT_FREE_FORM_LABEL,
  type DailyReportSection,
} from '#src/Libraries/DailyReport';

interface DailyReportSectionViewProps {
  section: DailyReportSection;
  /** The section's current text. */
  text: string;
  /** True while the report is a draft. Makes the section tappable and shows the edit icon. */
  editable: boolean;
  onPress: () => void;
}

/**
 * One text section of a daily report: a banded heading with who writes the section, then its text. Tapping a
 * section of a draft opens its editor.
 */
export const DailyReportSectionView = ({section, text, editable, onPress}: DailyReportSectionViewProps) => {
  const {commonStyles} = useStyles();
  const hasText = text.trim().length > 0;

  const styles = useMemo(
    () =>
      StyleSheet.create({
        header: {
          ...commonStyles.surfaceVariant,
          ...commonStyles.flexRow,
          ...commonStyles.alignItemsCenter,
          ...commonStyles.justifySpaceBetween,
          ...commonStyles.paddingHorizontalSmall,
          ...commonStyles.paddingVerticalSmall,
        },
        heading: {
          ...commonStyles.flex,
          ...commonStyles.bold,
          ...commonStyles.onBackground,
        },
        origin: {
          ...commonStyles.flexRow,
          ...commonStyles.alignItemsCenter,
          ...commonStyles.marginLeftSmall,
        },
        originText: {
          ...commonStyles.onSurfaceVariant,
          ...commonStyles.marginRightSmall,
        },
        body: {
          ...commonStyles.background,
          ...commonStyles.paddingHorizontal,
          ...commonStyles.paddingVertical,
        },
        text: {
          ...commonStyles.onBackground,
        },
        emptyText: {
          ...commonStyles.onSurfaceVariant,
          ...commonStyles.italics,
        },
      }),
    [commonStyles],
  );

  return (
    <View>
      <View style={styles.header}>
        <Text variant={'titleSmall'} style={styles.heading}>
          {section.label}
        </Text>
        <View style={styles.origin}>
          <Text variant={'labelSmall'} style={styles.originText}>
            {section.drafted ? DAILY_REPORT_DRAFTED_LABEL : DAILY_REPORT_FREE_FORM_LABEL}
          </Text>
          {editable && <AppIcon icon={AppIcons.edit} small={true} />}
        </View>
      </View>
      <Pressable
        onPress={onPress}
        disabled={!editable}
        accessibilityRole={editable ? 'button' : undefined}
        accessibilityLabel={editable ? `Edit ${section.label}` : undefined}
        testID={`dailyReportSection-${section.key}`}>
        <View style={styles.body}>
          <Text variant={'bodyMedium'} style={hasText ? styles.text : styles.emptyText}>
            {hasText ? text : editable ? 'Nothing yet. Tap to write this section.' : 'Nothing written.'}
          </Text>
        </View>
      </Pressable>
    </View>
  );
};
