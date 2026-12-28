import type {StackScreenProps} from '@react-navigation/stack';
import type {AxiosError} from 'axios';
import type {FormikHelpers} from 'formik';
import React, {useCallback, useEffect} from 'react';
import {View} from 'react-native';
import {Text} from 'react-native-paper';

import {HuntHeaderButtons} from '#src/Components/Buttons/HeaderButtons/HuntHeaderButtons';
import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {HuntPuzzleCallInForm} from '#src/Components/Forms/HuntPuzzleCallInForm';
import {APIImage} from '#src/Components/Images/APIImage';
import {HuntPuzzleCallInListItem} from '#src/Components/Lists/Items/Hunts/HuntPuzzleCallInListItem';
import {RowGroup} from '#src/Components/Lists/RowGroup';
import {ContentText} from '#src/Components/Text/ContentText';
import {AppView} from '#src/Components/Views/AppView';
import {ColumnsView} from '#src/Components/Views/Content/ColumnsView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {HuntLoadErrorView} from '#src/Components/Views/Hunts/HuntLoadErrorView';
import {ListTitleView} from '#src/Components/Views/ListTitleView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {useSession} from '#src/Context/Contexts/SessionContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {useHuntPuzzleData} from '#src/Hooks/Hunt/useHuntPuzzleData';
import {usePageSpace} from '#src/Hooks/Layout/usePageSpace';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {useOpenExternalUrl} from '#src/Hooks/UI/useOpenExternalUrl';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import {ShareContentType} from '#src/Libraries/Sharing';
import {appUrl} from '#src/Libraries/UrlParser';
import {CommonStackComponents, type CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useHuntPuzzleCallInMutation} from '#src/Queries/Hunts/HuntMutations';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {PreRegistrationScreen} from '#src/Screens/Checkpoint/PreRegistrationScreen';
import type {ErrorResponse} from '#src/Structs/ControllerStructs';
import type {HuntPuzzleCallInFormValues} from '#src/Types/FormValues';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.huntPuzzleScreen>;

/**
 * Puzzle detail: markdown body, answer form if unsolved or its sticker if solved, and call-in history.
 */
export const HuntPuzzleScreen = (props: Props) => {
  return (
    <PreRegistrationScreen helpPath={AppPaths.huntHelp()}>
      <DisabledFeatureScreen feature={SwiftarrFeature.hunts} urlPath={`/puzzle/${props.route.params.puzzleID}`}>
        <HuntPuzzleScreenInner {...props} />
      </DisabledFeatureScreen>
    </PreRegistrationScreen>
  );
};

/**
 * Puzzle body, call-in form, and prior submissions for one puzzle. Where the page has room and there are submissions,
 * they go in a narrow column after the puzzle and its form.
 */
const HuntPuzzleScreenInner = ({navigation, route}: Props) => {
  const openPath = useOpenPath();
  const openUrl = useOpenExternalUrl();
  const {puzzle, isLoading, error, isSolved, callInsNewestFirst, refetch} = useHuntPuzzleData({
    puzzleID: route.params.puzzleID,
  });
  const {refreshing, onRefresh} = useRefresh({refresh: refetch});
  const callInMutation = useHuntPuzzleCallInMutation();
  const {isLoggedIn} = useSession();
  const {commonStyles, layout} = useStyles();
  const {pageSpace, onLayout} = usePageSpace();

  const getNavButtons = useCallback(() => {
    const state = navigation.getState();
    const previous = state.routes[state.index - 1];
    // Back already returns to the hunt; the Hunt action is for deep links and other entry points.
    const cameFromHuntScreen = previous?.name === CommonStackComponents.huntScreen;

    return (
      <HuntHeaderButtons
        onHelp={() => openPath(AppPaths.huntHelp())}
        onHuntPress={puzzle && !cameFromHuntScreen ? () => openPath(AppPaths.hunt(puzzle.huntID)) : undefined}
        shareContentType={ShareContentType.puzzle}
        shareContentID={route.params.puzzleID}
      />
    );
  }, [navigation, openPath, puzzle, route.params.puzzleID]);

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
    });
  }, [getNavButtons, navigation]);

  const onSubmit = useCallback(
    (values: HuntPuzzleCallInFormValues, helpers: FormikHelpers<HuntPuzzleCallInFormValues>) => {
      if (!puzzle) {
        helpers.setSubmitting(false);
        return;
      }
      callInMutation.mutate(
        {
          puzzleID: puzzle.puzzleID,
          huntID: puzzle.huntID,
          answer: values.puzzleAnswer.trim(),
        },
        {
          onSuccess: () => {
            helpers.resetForm();
          },
          onSettled: () => helpers.setSubmitting(false),
        },
      );
    },
    [callInMutation, puzzle],
  );

  if (isLoading) {
    return (
      <AppView>
        <LoadingView />
      </AppView>
    );
  }

  if (!puzzle) {
    return (
      <HuntLoadErrorView
        resource={'puzzle'}
        status={(error as AxiosError<ErrorResponse>)?.response?.status}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      />
    );
  }

  const callIns = callInsNewestFirst.length > 0 && (
    <RowGroup>
      {callInsNewestFirst.map((callIn, index) => (
        <HuntPuzzleCallInListItem key={`${callIn.creationTime}-${callIn.rawSubmission}-${index}`} callIn={callIn} />
      ))}
    </RowGroup>
  );

  const hasAnswerColumn = !isLoggedIn || !isSolved || !!callIns;
  // Columns only when there is a puzzle to read beside the answers; the answer column is the narrow one.
  const inColumns = pageSpace === 'columns' && !!puzzle.body && hasAnswerColumn;
  const padAnswerTop = inColumns || !puzzle.body;

  // Each piece sits in a plain View: PaddedContentView is flex: 1, which would stretch it down a column beside a
  // taller one.
  const body = !!puzzle.body && (
    <View>
      <PaddedContentView padTop={true}>
        <ContentText text={puzzle.body} forceMarkdown={true} />
      </PaddedContentView>
    </View>
  );
  const answer = (
    <>
      {isLoggedIn && !isSolved && (
        <View>
          <PaddedContentView padTop={padAnswerTop}>
            <HuntPuzzleCallInForm onSubmit={onSubmit} />
          </PaddedContentView>
        </View>
      )}
      {!!puzzle.stickerFilename && (
        <View>
          <PaddedContentView padTop={padAnswerTop}>
            <APIImage path={puzzle.stickerFilename} maxWidth={layout.imageMaxWidth} />
          </PaddedContentView>
        </View>
      )}
      {!isLoggedIn && (
        <View>
          <PaddedContentView padTop={padAnswerTop}>
            <Text style={commonStyles.onBackground}>Log in to check your answers and track your progress.</Text>
            <PrimaryActionButton
              testID={'puzzleLogin-button'}
              buttonText={'Login'}
              onPress={() => openUrl(appUrl('login'))}
              style={commonStyles.marginTopSmall}
            />
          </PaddedContentView>
        </View>
      )}
    </>
  );
  return (
    <AppView>
      <ScrollingContentView
        isStack={true}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        <ListTitleView title={puzzle.title} subtitle={puzzle.huntTitle} />
        <View onLayout={onLayout}>
          {inColumns ? (
            <ColumnsView
              preset={'sidebar'}
              columns={[
                <>
                  {answer}
                  {callIns}
                </>,
                body,
              ]}
            />
          ) : (
            <>
              {body}
              {answer}
              {callIns}
            </>
          )}
        </View>
      </ScrollingContentView>
    </AppView>
  );
};
