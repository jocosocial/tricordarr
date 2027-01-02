import {Formik} from 'formik';
import React, {useEffect, useState} from 'react';
import {Text} from 'react-native-paper';

import {useAdminHeaderButtons} from '#src/Components/Buttons/HeaderButtons/AdminHeaderButtons';
import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {DirtyDetectionField} from '#src/Components/Forms/Fields/DirtyDetectionField';
import {TextField} from '#src/Components/Forms/Fields/TextField';
import {FormSection} from '#src/Components/Forms/FormSection';
import {FormView} from '#src/Components/Forms/FormView';
import {GroupedFormView} from '#src/Components/Forms/GroupedFormView';
import {DataFieldListItem} from '#src/Components/Lists/Items/DataFieldListItem';
import {RowGroup} from '#src/Components/Lists/RowGroup';
import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {usePrivilege} from '#src/Context/Contexts/PrivilegeContext';
import {useSnackbar} from '#src/Context/Contexts/SnackbarContext';
import {AppPaths} from '#src/Libraries/AppPaths';
import {displayString} from '#src/Libraries/RegistrationCode';
import {useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useAllocateDiscordRegCodeMutation} from '#src/Queries/Admin/DiscordRegCodeMutations';
import {useRegCodeStatsQuery} from '#src/Queries/Admin/RegCodeQueries';
import {LoggedInScreen} from '#src/Screens/Checkpoint/LoggedInScreen';
import {NoAccessScreen} from '#src/Screens/Checkpoint/NoAccessScreen';
import type {RegistrationCodeUserData} from '#src/Structs/AdminControllerStructs';

export const AdminDiscordRegCodeScreen = () => {
  const {hasTwitarrTeam} = usePrivilege();
  return (
    <LoggedInScreen>
      <NoAccessScreen hasAccess={hasTwitarrTeam}>
        <AdminDiscordRegCodeScreenInner />
      </NoAccessScreen>
    </LoggedInScreen>
  );
};

const AdminDiscordRegCodeScreenInner = () => {
  const navigation = useCommonStack();
  const {data: stats} = useRegCodeStatsQuery();
  const mutation = useAllocateDiscordRegCodeMutation();
  const {setSnackbarPayload} = useSnackbar();
  const [result, setResult] = useState<RegistrationCodeUserData>();
  const getNavButtons = useAdminHeaderButtons(AppPaths.registrationCodeHelp());

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
    });
  }, [getNavButtons, navigation]);

  return (
    <AppView>
      <ScrollingContentView isStack={true}>
        <PaddedContentView padTop={true}>
          <Text>
            Allocate a pre-prod registration code to a Discord username. Production servers typically have zero Discord
            codes.
          </Text>
        </PaddedContentView>
        <RowGroup title={'Discord Codes'}>
          <DataFieldListItem inline={true} title={'Allocated'} description={stats?.allocatedDiscordCodes} />
          <DataFieldListItem inline={true} title={'Assigned'} description={stats?.assignedDiscordCodes} />
          <DataFieldListItem inline={true} title={'Used'} description={stats?.usedDiscordCodes} />
        </RowGroup>
        <Formik
          initialValues={{discordUsername: ''}}
          onSubmit={(values, helpers) => {
            mutation.mutate(values.discordUsername, {
              onSuccess: data => {
                setResult(data);
                setSnackbarPayload({message: 'Registration code allocated.', messageType: 'success'});
                // The name was used, so it is no longer an unsaved change.
                helpers.resetForm({values});
              },
              onSettled: () => helpers.setSubmitting(false),
            });
          }}>
          {({handleSubmit, isSubmitting}) => (
            <GroupedFormView>
              <DirtyDetectionField />
              <FormSection title={'Allocate a Code'}>
                <TextField
                  name={'discordUsername'}
                  testID={'discordUsername-field'}
                  label={'Discord Username'}
                  autoCapitalize={'none'}
                />
              </FormSection>
              <FormView>
                <PrimaryActionButton
                  testID={'allocateDiscord-button'}
                  keyboardSubmit={true}
                  buttonText={'Allocate'}
                  onPress={handleSubmit}
                  disabled={isSubmitting}
                  isLoading={mutation.isPending}
                />
              </FormView>
            </GroupedFormView>
          )}
        </Formik>
        {result && (
          <RowGroup>
            <DataFieldListItem title={'Assigned Code'} description={displayString(result.regCode)} />
          </RowGroup>
        )}
      </ScrollingContentView>
    </AppView>
  );
};
