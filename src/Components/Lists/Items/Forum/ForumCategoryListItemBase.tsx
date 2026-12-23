import React, {type ReactNode} from 'react';
import {Text} from 'react-native-paper';

import {ListItem} from '#src/Components/Lists/ListItem';
import {ContentText} from '#src/Components/Text/ContentText';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {usePane} from '#src/Navigation/Split/Panes';

interface ForumCategoryListItemBaseProps {
  title: string;
  description?: string;
  onPress?: () => void;
  right?: () => ReactNode;
}

export const ForumCategoryListItemBase = ({title, description, onPress, right}: ForumCategoryListItemBaseProps) => {
  const {commonStyles} = useStyles();

  const compact = usePane() === 'list';

  // The narrow row keeps to one line of plain text; the full row renders the description's markup.
  const getDescription = () => {
    if (!description) {
      return null;
    }
    return compact ? (
      <Text variant={'bodyMedium'} numberOfLines={1}>
        {description}
      </Text>
    ) : (
      <ContentText textVariant={'bodyMedium'} text={description} />
    );
  };

  return (
    <ListItem
      title={title}
      titleStyle={commonStyles.bold}
      titleNumberOfLines={compact ? 1 : undefined}
      description={getDescription}
      onPress={onPress}
      right={right}
    />
  );
};
