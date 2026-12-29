import * as fs from 'fs';
import * as path from 'path';

import * as React from 'react';
import {act, create, type ReactTestRenderer} from 'react-test-renderer';

import {ForumSelectionHeaderButtons} from '#src/Components/Buttons/HeaderButtons/ForumSelectionHeaderButtons';
import {SeamailSelectionHeaderButtons} from '#src/Components/Buttons/HeaderButtons/SeamailSelectionHeaderButtons';
import {UserListSelectionHeaderButtons} from '#src/Components/Buttons/HeaderButtons/UserListSelectionHeaderButtons';
import type {FezData, ForumListData, UserHeader} from '#src/Structs/ControllerStructs';

/**
 * A bulk action must not move rows the user is reading, whether its writes succeed or fail. So its buttons send every
 * write with `isBulk`, which keeps a failure from refetching, and never invalidate a cache themselves. See "Bulk
 * actions" in docs/conventions/interface/lists.md.
 */

const mockMutateAsync = jest.fn((_variables: object) => Promise.resolve());
const mockMutation = () => ({mutateAsync: mockMutateAsync});
const mockInvalidate = jest.fn();
jest.mock('#src/Queries/Forum/ForumThreadRelationMutations', () => ({useForumRelationMutation: () => mockMutation()}));
jest.mock('#src/Queries/Forum/ForumThreadMutationQueries', () => ({useForumMarkReadMutation: () => mockMutation()}));
jest.mock('#src/Queries/Fez/FezMuteMutations', () => ({useFezMuteMutation: () => mockMutation()}));
jest.mock('#src/Queries/Fez/FezMutations', () => ({useFezMarkReadMutation: () => mockMutation()}));
jest.mock('#src/Queries/Users/UserFavoriteMutations', () => ({useUserFavoriteMutation: () => mockMutation()}));
jest.mock('#src/Queries/Users/UserMuteMutations', () => ({useUserMuteMutation: () => mockMutation()}));
jest.mock('#src/Queries/Users/UserBlockMutations', () => ({useUserBlockMutation: () => mockMutation()}));
jest.mock('#src/Hooks/Forum/useForumCacheReducer', () => ({
  useForumCacheReducer: () => ({invalidateForum: mockInvalidate}),
}));
jest.mock('#src/Hooks/Fez/useFezCacheReducer', () => ({useFezCacheReducer: () => ({invalidateFez: mockInvalidate})}));
jest.mock('#src/Hooks/User/useUserCacheReducer', () => ({
  useUserCacheReducer: () => ({invalidateUser: mockInvalidate, primeHeaders: jest.fn()}),
}));
jest.mock('#src/Hooks/UI/useOpenPath', () => ({useOpenPath: () => jest.fn()}));
jest.mock('#src/Context/Contexts/PreRegistrationContext', () => ({
  usePreRegistration: () => ({preRegistrationMode: false}),
}));
jest.mock('#src/Context/Contexts/StyleContext', () => ({useStyles: () => ({commonStyles: {}})}));
jest.mock('#src/Components/Buttons/MaterialHeaderButtons', () => ({
  MaterialHeaderButtons: ({children}: {children: React.ReactNode}) => children,
}));
jest.mock('react-navigation-header-buttons', () => ({Item: () => null}));

const thread = {forumID: 'f1', isFavorite: false, isMuted: false} as ForumListData;
const chat = {fezID: 'z1', members: {isMuted: false}} as FezData;
const user = {userID: 'u1', username: 'sam'} as UserHeader;
const complete = jest.fn();

/** Every set of selection buttons, with the titles of the buttons that write. */
const BULK_BUTTONS: {file: string; titles: string[]; element: React.ReactElement}[] = [
  {
    file: 'ForumSelectionHeaderButtons.tsx',
    titles: ['Mark as Read', 'Favorite', 'Mute'],
    element: <ForumSelectionHeaderButtons items={[thread]} selectedItems={[{id: 'f1'}]} onActionComplete={complete} />,
  },
  {
    file: 'SeamailSelectionHeaderButtons.tsx',
    titles: ['Mark as Read', 'Mute'],
    element: <SeamailSelectionHeaderButtons items={[chat]} selectedItems={[{id: 'z1'}]} onActionComplete={complete} />,
  },
  ...(['favorite', 'mute', 'block'] as const).map(mode => ({
    file: 'UserListSelectionHeaderButtons.tsx',
    titles: ['Remove'],
    element: (
      <UserListSelectionHeaderButtons
        mode={mode}
        items={[user]}
        selectedItems={[{id: 'u1'}]}
        onActionComplete={complete}
      />
    ),
  })),
];

describe('Bulk actions', () => {
  beforeEach(() => jest.clearAllMocks());

  it('covers every set of selection buttons', () => {
    const directory = path.join(__dirname, '../../src/Components/Buttons/HeaderButtons');
    const files = fs.readdirSync(directory).filter(file => file.endsWith('SelectionHeaderButtons.tsx'));
    expect(files.sort()).toEqual([...new Set(BULK_BUTTONS.map(buttons => buttons.file))].sort());
  });

  it.each(
    BULK_BUTTONS.flatMap(buttons => buttons.titles.map(title => [buttons.file, title, buttons.element] as const)),
  )('%s %s sends its writes as bulk and invalidates nothing', async (_file, title, element) => {
    let renderer!: ReactTestRenderer;
    act(() => {
      renderer = create(element);
    });

    await act(async () => {
      await renderer.root.findByProps({title}).props.onPress();
    });

    expect(mockMutateAsync.mock.calls).toEqual([[expect.objectContaining({isBulk: true})]]);
    expect(mockInvalidate).not.toHaveBeenCalled();
  });
});
