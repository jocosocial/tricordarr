import React, {type PropsWithChildren} from 'react';
import {type StyleProp, StyleSheet, View, type ViewStyle} from 'react-native';
import {IconButton, Text} from 'react-native-paper';
import type {IconSource} from 'react-native-paper/lib/typescript/components/Icon';

import {useGroupRowStyle} from '#src/Components/Lists/RowGroup';
import {HyperlinkText} from '#src/Components/Text/HyperlinkText';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {useInsideRowGroup} from '#src/Context/Contexts/RowGroupContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';

interface HelpTopicViewProps extends PropsWithChildren {
  title?: string;
  icon?: IconSource;
  right?: React.JSX.Element;
  style?: StyleProp<ViewStyle>;
}

/**
 * Help topics are sections of Help content with a bold title and maybe an icon.
 * The help content is then provided as a child to this element. In a chapter it is a row of the chapter's box.
 */
export const HelpTopicView = (props: HelpTopicViewProps) => {
  const {commonStyles} = useStyles();

  const inGroup = useInsideRowGroup();
  const groupRowStyle = useGroupRowStyle();

  const styles = StyleSheet.create({
    container: {...(inGroup ? groupRowStyle : undefined), ...StyleSheet.flatten(props.style)},
    titleContainer: {
      ...commonStyles.marginBottomSmall,
    },
    title: {
      ...commonStyles.bold,
    },
    bodyContainer: {
      ...commonStyles.flexRow,
    },
    bodyTextContainer: {
      ...commonStyles.flex,
    },
  });

  return (
    <PaddedContentView style={styles.container} padSides={!inGroup} padBottom={!inGroup}>
      {props.title && (
        <View style={styles.titleContainer}>
          <Text style={styles.title} selectable={true}>
            {props.title}
          </Text>
        </View>
      )}
      <View style={styles.bodyContainer}>
        {props.right
          ? props.right
          : props.icon && (
              <View>
                <IconButton icon={props.icon} />
              </View>
            )}
        <View style={styles.bodyTextContainer}>
          <HyperlinkText>
            <Text selectable={true}>{props.children}</Text>
          </HyperlinkText>
        </View>
      </View>
    </PaddedContentView>
  );
};
