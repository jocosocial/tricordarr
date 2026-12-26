import React from 'react';
import {Text} from 'react-native-paper';

import {AppIcon} from '#src/Components/Icons/AppIcon';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {AppIcons} from '#src/Enums/Icons';

export const ModeratorBlockText = () => {
  const {commonStyles, styleDefaults} = useStyles();
  return (
    <Text style={commonStyles.textCenter}>
      <AppIcon icon={AppIcons.moderator} size={styleDefaults.iconSizeSmall} />
      &nbsp; You're a Moderator. You'll still see their content. Blocking does hide your non-Mod alt accounts from this
      person, and vice-versa.
    </Text>
  );
};

export const UserBlockText = () => {
  const {commonStyles} = useStyles();
  return (
    <Text style={commonStyles.textCenter}>
      Blocking a user will hide all that user's content from you, and also hide all your content from them.
    </Text>
  );
};

export const ModeratorMuteText = () => {
  const {commonStyles, styleDefaults} = useStyles();
  return (
    <Text style={commonStyles.textCenter}>
      <AppIcon icon={AppIcons.moderator} size={styleDefaults.iconSizeSmall} />
      &nbsp; You're a Moderator. You'll still see their content.
    </Text>
  );
};

export const UserMuteText = () => {
  const {commonStyles} = useStyles();
  return <Text style={commonStyles.textCenter}>Muting a user will hide all that user's content from you.</Text>;
};

export const UserFavoriteText = () => {
  const {commonStyles} = useStyles();
  return <Text style={commonStyles.textCenter}>Favoriting a user allows them to call you with KrakenTalk™.</Text>;
};

export const UserDirectoryText = () => {
  const {commonStyles} = useStyles();
  return (
    <Text style={[commonStyles.marginBottomSmall]}>
      Enter part of a name to find a user, then tap a match to view their profile, or swipe it for more actions.
    </Text>
  );
};
