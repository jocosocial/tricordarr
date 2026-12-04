import React from 'react';
import {type StyleProp, StyleSheet, View, type ViewStyle} from 'react-native';
import {IconButton} from 'react-native-paper';

import {useStyles} from '#src/Context/Contexts/StyleContext';
import {AppIcons} from '#src/Enums/Icons';

interface ImageButtonsProps {
  style?: StyleProp<ViewStyle>;
  disableAttach?: boolean;
  disableTake?: boolean;
  disableDelete?: boolean;
  hideAttach?: boolean;
  pickImage: () => void;
  takeImage: () => void;
  clearImage: () => void;
  testIDPrefix: string;
}

/**
 * Buttons to manage taking/uploading/deleting an image. This is not intended for "Content" post purposes
 * such as Forums or LFGs. More useful for Photo Stream or User Profile.
 * @constructor
 */
export const ImageButtons = (props: ImageButtonsProps) => {
  const {commonStyles} = useStyles();

  // https://stackoverflow.com/questions/51189388/typescript-spread-types-may-only-be-created-from-object-types
  const styles = StyleSheet.create({
    outerView: {
      ...commonStyles.flexRow,
      ...(props.style as object),
    },
  });

  return (
    <View style={styles.outerView}>
      {!props.hideAttach && (
        <IconButton
          testID={`${props.testIDPrefix}Attach-button`}
          icon={AppIcons.newImage}
          onPress={props.pickImage}
          disabled={props.disableAttach}
        />
      )}
      <IconButton
        testID={`${props.testIDPrefix}Take-button`}
        icon={AppIcons.newImageCamera}
        onPress={props.takeImage}
        disabled={props.disableTake}
      />
      <IconButton
        testID={`${props.testIDPrefix}Delete-button`}
        icon={AppIcons.delete}
        onPress={props.clearImage}
        disabled={props.disableDelete}
      />
    </View>
  );
};
