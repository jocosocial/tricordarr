import React, {useCallback, useState} from 'react';
import {View} from 'react-native';

import {QuartermasterCategoryButtons} from '#src/Components/Buttons/SegmentedButtons/QuartermasterCategoryButtons';
import {SearchBarBase} from '#src/Components/Search/SearchBarBase';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {useQuartermasterFilter} from '#src/Context/Contexts/QuartermasterFilterContext';
import {QuartermasterCategoryHelpers} from '#src/Helpers/Enums/QuartermasterCategoryHelpers';

/**
 * Header of the Quartermastarr list: the Have/Need buttons and the search bar. It reads the filters from
 * `QuartermasterFilterContext` itself and keeps the search text local until it is submitted, so it takes no props.
 * That keeps it a single stable component type for the list: a header that changed with every keystroke would
 * remount and steal focus from the text input.
 */
export const QuartermasterListHeader = () => {
  const {
    quartermasterCategory,
    setQuartermasterCategory,
    quartermasterMine,
    quartermasterSearch,
    setQuartermasterSearch,
  } = useQuartermasterFilter();
  // Typing doesn't fire a request per keystroke; the text is only committed to the filter (and so to the
  // query) when the user submits it.
  const [searchInput, setSearchInput] = useState(quartermasterSearch);

  const onSearch = useCallback(() => {
    setQuartermasterSearch(searchInput.trim());
  }, [searchInput, setQuartermasterSearch]);

  const onClearSearch = useCallback(() => {
    setSearchInput('');
    setQuartermasterSearch('');
  }, [setQuartermasterSearch]);

  return (
    <View>
      <PaddedContentView padTop={true}>
        <QuartermasterCategoryButtons category={quartermasterCategory} setCategory={setQuartermasterCategory} />
      </PaddedContentView>
      <SearchBarBase
        testID={'quartermasterSearch-input'}
        placeholder={QuartermasterCategoryHelpers.getSearchPlaceholder(quartermasterCategory, quartermasterMine)}
        searchQuery={searchInput}
        onChangeSearch={setSearchInput}
        onSearch={onSearch}
        onClear={onClearSearch}
      />
    </View>
  );
};
