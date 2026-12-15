import type {StackScreenProps} from '@react-navigation/stack';
import type {FormikHelpers} from 'formik';
import React, {useCallback, useEffect} from 'react';
import {View} from 'react-native';
import {Text} from 'react-native-paper';
import {Item} from 'react-navigation-header-buttons';

import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {ReportContentForm} from '#src/Components/Forms/ReportContentForm';
import {ListSection} from '#src/Components/Lists/ListSection';
import {ListSubheader} from '#src/Components/Lists/ListSubheader';
import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {ReportContentPreview} from '#src/Components/Views/Report/ReportContentPreview';
import {useSnackbar} from '#src/Context/Contexts/SnackbarContext';
import {AppIcons} from '#src/Enums/Icons';
import {useReportPreview} from '#src/Hooks/Moderation/useReportPreview';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import {CommonStackComponents, type CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useReportMutation} from '#src/Queries/Moderation/ModerationMutations';
import {LoggedInScreen} from '#src/Screens/Checkpoint/LoggedInScreen';
import {PreRegistrationScreen} from '#src/Screens/Checkpoint/PreRegistrationScreen';
import type {ReportData} from '#src/Structs/ControllerStructs';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.reportScreen>;

export const ReportScreen = (props: Props) => {
  return (
    <LoggedInScreen>
      <PreRegistrationScreen helpScreen={CommonStackComponents.reportHelpScreen}>
        <ReportScreenInner {...props} />
      </PreRegistrationScreen>
    </LoggedInScreen>
  );
};

const ReportScreenInner = ({route, navigation}: Props) => {
  const openPath = useOpenPath();
  const reportMutation = useReportMutation();
  // Seeded by whoever opened the screen, so the reporter can confirm what they are reporting.
  const content = useReportPreview(route.params.contentType, route.params.contentID);
  const {setSnackbarPayload} = useSnackbar();

  const getNavButtons = useCallback(() => {
    return (
      <View>
        <MaterialHeaderButtons>
          <Item title={'Help'} iconName={AppIcons.help} onPress={() => openPath(AppPaths.reportHelp())} />
        </MaterialHeaderButtons>
      </View>
    );
  }, [openPath]);

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
    });
  }, [getNavButtons, navigation]);

  const onSubmit = (values: ReportData, formikHelpers: FormikHelpers<ReportData>) => {
    reportMutation.mutate(
      {
        contentType: route.params.contentType,
        contentID: route.params.contentID,
        reportData: values,
      },
      {
        onSuccess: () => {
          formikHelpers.resetForm();
          setSnackbarPayload({message: 'Report submitted successfully!', messageType: 'success'});
          navigation.goBack();
        },
        onSettled: () => {
          formikHelpers.setSubmitting(false);
        },
      },
    );
  };

  return (
    <AppView>
      <ScrollingContentView isStack={true}>
        <ListSection>
          <ListSubheader>Form</ListSubheader>
        </ListSection>
        <PaddedContentView padTop={true}>
          <Text>
            Use this form to report content or users to the Twitarr Moderation Team. We'll review it within 24 hours,
            and if deemed inappropriate the content will be removed and we may take actions against its author.
          </Text>
        </PaddedContentView>
        <PaddedContentView>
          <Text>
            {content
              ? 'The content you are reporting is attached and shown below. You can add additional information here.'
              : 'The content you are reporting is attached. You can add additional information here.'}
          </Text>
        </PaddedContentView>
        <ReportContentForm onSubmit={onSubmit} />
        {content && (
          <ListSection>
            <ListSubheader>Content</ListSubheader>
            <ReportContentPreview content={content} />
          </ListSection>
        )}
      </ScrollingContentView>
    </AppView>
  );
};
