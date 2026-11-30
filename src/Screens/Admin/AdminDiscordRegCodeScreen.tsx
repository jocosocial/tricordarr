import {Formik} from 'formik';
import React, {useEffect, useState} from 'react';
import {Text} from 'react-native-paper';

import {useAdminHeaderButtons} from '#src/Components/Buttons/HeaderButtons/AdminHeaderButtons';
import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {DirtyDetectionField} from '#src/Components/Forms/Fields/DirtyDetectionField';
import {TextField} from '#src/Components/Forms/Fields/TextField';
import {FormView} from '#src/Components/Forms/FormView';
import {DataFieldListItem} from '#src/Components/Lists/Items/DataFieldListItem';
import {ListSection} from '#src/Components/Lists/ListSection';
import {ListSubheader} from '#src/Components/Lists/ListSubheader';
import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {usePrivilege} from '#src/Context/Contexts/PrivilegeContext';
import {useSnackbar} from '#src/Context/Contexts/SnackbarContext';
import {displayString} from '#src/Libraries/RegistrationCode';
import {CommonStackComponents, useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useAllocateDiscordRegCodeMutation} from '#src/Queries/Admin/DiscordRegCodeMutations';
import {useRegCodeStatsQuery} from '#src/Queries/Admin/RegCodeQueries';
import {LoggedInScreen} from '#src/Screens/Checkpoint/LoggedInScreen';
import {NoAccessScreen} from '#src/Screens/Checkpoint/NoAccessScreen';
import {RegistrationCodeUserData} from '#src/Structs/ControllerStructs';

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
  const getNavButtons = useAdminHeaderButtons(CommonStackComponents.registrationCodeHelpScreen);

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
        <ListSection>
          <ListSubheader>Discord Codes</ListSubheader>
        </ListSection>
        <DataFieldListItem title={'Allocated'} description={stats?.allocatedDiscordCodes} />
        <DataFieldListItem title={'Assigned'} description={stats?.assignedDiscordCodes} />
        <DataFieldListItem title={'Used'} description={stats?.usedDiscordCodes} />
        <PaddedContentView padTop={true}>
          <Formik
            initialValues={{discordUsername: ''}}
            onSubmit={(values, helpers) => {
              mutation.mutate(values.discordUsername, {
                onSuccess: data => {
                  setResult(data);
                  setSnackbarPayload({message: 'Registration code allocated.', messageType: 'success'});
                },
                onSettled: () => helpers.setSubmitting(false),
              });
            }}>
            {({handleSubmit, isSubmitting}) => (
              <FormView>
                <DirtyDetectionField />
                <TextField
                  name={'discordUsername'}
                  testID={'discordUsername-field'}
                  label={'Discord Username'}
                  autoCapitalize={'none'}
                />
                <PrimaryActionButton
                  testID={'allocateDiscord-button'}
                  buttonText={'Allocate'}
                  onPress={handleSubmit}
                  disabled={isSubmitting}
                  isLoading={mutation.isPending}
                />
              </FormView>
            )}
          </Formik>
        </PaddedContentView>
        {result && <DataFieldListItem title={'Assigned Code'} description={displayString(result.regCode)} />}
      </ScrollingContentView>
    </AppView>
  );
};
