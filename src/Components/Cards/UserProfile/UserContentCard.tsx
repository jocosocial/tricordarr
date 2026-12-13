import React from 'react';
import {Card, List} from 'react-native-paper';

import {AppIcon} from '#src/Components/Icons/AppIcon';
import {ListSection} from '#src/Components/Lists/ListSection';
import {usePreRegistration} from '#src/Context/Contexts/PreRegistrationContext';
import {usePrivilege} from '#src/Context/Contexts/PrivilegeContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {AppIcons} from '#src/Enums/Icons';
import {useOpenUserContent} from '#src/Hooks/User/useOpenUserContent';
import {CommonStackComponents} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import type {ProfilePublicData} from '#src/Structs/ControllerStructs';

interface UserContentCardProps {
  user: ProfilePublicData;
}

/**
 * This used to have a button to your owned LFGs. But doing that with the common screens pattern
 * got super complicated and not worth it. Maybe some day.
 * The links stay visible but disabled in pre-registration mode, where the screens aren't available.
 */
export const UserContentCard = ({user}: UserContentCardProps) => {
  const {commonStyles} = useStyles();
  const openUserContent = useOpenUserContent();
  const {hasModerator} = usePrivilege();
  const {preRegistrationMode} = usePreRegistration();
  const linkStyle = preRegistrationMode ? commonStyles.disabled : undefined;

  const getIcon = (icon: string) => <AppIcon style={[commonStyles.marginLeft]} icon={icon} />;

  return (
    <Card>
      <Card.Title title={`Content by @${user.header.username}`} />
      <Card.Content style={[commonStyles.paddingHorizontalZero]}>
        <ListSection>
          <List.Item
            title={'Forums'}
            left={() => getIcon(AppIcons.forum)}
            disabled={preRegistrationMode}
            style={linkStyle}
            onPress={() => openUserContent(CommonStackComponents.forumThreadUserScreen, user.header)}
          />
          <List.Item
            title={'Photostream'}
            left={() => getIcon(AppIcons.photostream)}
            disabled={preRegistrationMode}
            style={linkStyle}
            onPress={() => openUserContent(CommonStackComponents.photostreamUserScreen, user.header)}
          />
          {hasModerator && (
            <List.Item
              title={'Forum Posts'}
              left={() => getIcon(AppIcons.moderator)}
              disabled={preRegistrationMode}
              style={linkStyle}
              onPress={() => openUserContent(CommonStackComponents.forumPostUserScreen, user.header)}
            />
          )}
        </ListSection>
      </Card.Content>
    </Card>
  );
};
