import type {FormikHelpers} from 'formik';
import React, {useCallback, useEffect, useState} from 'react';
import {View} from 'react-native';
import {Text} from 'react-native-paper';
import {Item} from 'react-navigation-header-buttons';

import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {KeywordChip} from '#src/Components/Chips/KeywordChip';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {KeywordForm} from '#src/Components/Forms/KeywordForm';
import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {AppIcons} from '#src/Enums/Icons';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import {useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useUserKeywordMutation} from '#src/Queries/User/UserMutations';
import {useUserKeywordQuery} from '#src/Queries/User/UserQueries';
import {LoggedInScreen} from '#src/Screens/Checkpoint/LoggedInScreen';
import type {KeywordFormValues} from '#src/Types/FormValues';

export const AlertKeywordsScreen = () => {
  return (
    <LoggedInScreen>
      <AlertKeywordsScreenInner />
    </LoggedInScreen>
  );
};

const AlertKeywordsScreenInner = () => {
  const [refreshing, setIsRefreshing] = useState(false);
  const {commonStyles} = useStyles();
  const navigation = useCommonStack();
  const openPath = useOpenPath();

  const {data, refetch} = useUserKeywordQuery({
    keywordType: 'alertwords',
  });
  const keywordMutation = useUserKeywordMutation();

  /** Remove a keyword. The mutation hook writes the returned list to the query this screen reads. */
  const handleChipPress = (keyword: string) => {
    if (keywordMutation.isPending) {
      return;
    }
    keywordMutation.mutate({
      keywordType: 'alertwords',
      keyword: keyword,
      action: 'remove',
    });
  };

  const handleNewWord = (values: KeywordFormValues, helpers: FormikHelpers<KeywordFormValues>) => {
    keywordMutation.mutate(
      {
        keywordType: 'alertwords',
        keyword: values.keyword,
        action: 'add',
      },
      {
        onSuccess: () => {
          helpers.resetForm();
        },
        onSettled: () => helpers.setSubmitting(false),
      },
    );
  };

  const onRefresh = async () => {
    setIsRefreshing(true);
    await refetch();
    setIsRefreshing(false);
  };

  const getNavButtons = useCallback(() => {
    return (
      <View>
        <MaterialHeaderButtons>
          <Item title={'Help'} iconName={AppIcons.help} onPress={() => openPath(AppPaths.keywordsHelp())} />
        </MaterialHeaderButtons>
      </View>
    );
  }, [openPath]);

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
    });
  }, [getNavButtons, navigation]);

  const keywords = data?.keywords ?? [];

  return (
    <AppView>
      <ScrollingContentView
        isStack={true}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        <PaddedContentView padTop={true}>
          <Text>Generate an alert/notification whenever new content is made containing these keywords.</Text>
        </PaddedContentView>
        <PaddedContentView>
          <Text variant={'labelMedium'}>Current Words:</Text>
          <View style={[commonStyles.flexRow, commonStyles.flexWrap, commonStyles.marginTopSmall]}>
            {keywords.length === 0 && <Text style={[commonStyles.italics]}>You have not set any words.</Text>}
            {keywords.map(keyword => (
              <KeywordChip key={keyword} keyword={keyword} onClose={() => handleChipPress(keyword)} />
            ))}
          </View>
        </PaddedContentView>
        <PaddedContentView padBottom={false}>
          <Text variant={'labelMedium'}>Add New Word:</Text>
        </PaddedContentView>
        <KeywordForm onSave={handleNewWord} />
      </ScrollingContentView>
    </AppView>
  );
};
