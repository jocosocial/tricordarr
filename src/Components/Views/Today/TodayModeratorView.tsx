import {DismissibleCard} from '#src/Components/Buttons/DismissibleCard';
import {ModeratorCard} from '#src/Components/Cards/MainScreen/ModeratorCard';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {usePreRegistration} from '#src/Context/Contexts/PreRegistrationContext';
import {usePrivilege} from '#src/Context/Contexts/PrivilegeContext';
import {useTodayCard} from '#src/Hooks/Account/useTodayCard';

export const TodayModeratorView = () => {
  const {hasModerator} = usePrivilege();
  const {preRegistrationMode} = usePreRegistration();
  const {visible, canDismiss, dismiss} = useTodayCard('moderator');

  if (preRegistrationMode || !hasModerator || !visible) {
    return <></>;
  }

  return (
    <PaddedContentView>
      <DismissibleCard canDismiss={canDismiss} onDismiss={dismiss} testID={'todayModeratorCardDismiss'}>
        <ModeratorCard />
      </DismissibleCard>
    </PaddedContentView>
  );
};
