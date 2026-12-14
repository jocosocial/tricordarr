import {Formik, type FormikProps} from 'formik';
import * as React from 'react';
import {act, create, type ReactTestRenderer} from 'react-test-renderer';
import * as Yup from 'yup';

import {ContentPostDraftSync} from '#src/Components/Forms/ContentPostDraftSync';
import type {ComposerDraftTarget} from '#src/Libraries/Storage/ComposerDraftStorage';
import type {PostContentData} from '#src/Structs/ControllerStructs';

/**
 * ContentPostDraftSync restores a saved draft into the composer and saves changes back. The restore once set
 * `text` and `images` with two setFieldValue calls in a row; Formik validated the second against the state from
 * before the first, which left a stale "Post is required" error and a disabled send button. These tests drive
 * a real Formik form with the same validation the composer uses.
 */

let mockSession: {sessionID: string; accountID: string | null} | null = {sessionID: 's1', accountID: 'a1'};
jest.mock('#src/Context/Contexts/SessionContext', () => ({
  useSession: () => ({currentSession: mockSession}),
}));

const mockGet = jest.fn();
const mockSetText = jest.fn();
const mockSetImages = jest.fn();
jest.mock('#src/Libraries/Storage/ComposerDraftStorage', () => ({
  ComposerDraftStorage: {
    get: (...args: unknown[]) => mockGet(...args),
    setText: (...args: unknown[]) => mockSetText(...args),
    setImages: (...args: unknown[]) => mockSetImages(...args),
  },
  getComposerDraftID: (target: {kind: string; forumID?: string; fezID?: string}) =>
    target.kind === 'forum' ? `forum_${target.forumID}` : `fez_${target.fezID}`,
}));

const target: ComposerDraftTarget = {kind: 'forum', forumID: 'f1', title: 'Thread'};

const emptyValues: PostContentData = {
  text: '',
  images: [],
  postAsCommunitySupport: false,
  postAsModerator: false,
  postAsTwitarrTeam: false,
};

// The same rule the composer uses for its text.
const validationSchema = Yup.object().shape({
  text: Yup.string().required('Post is required.').min(1, 'Post cannot be empty.'),
});

let formik: FormikProps<PostContentData>;

const Probe = ({form}: {form: FormikProps<PostContentData>}) => {
  formik = form;
  return null;
};

const renderSync = (initialValues: PostContentData = emptyValues, maxPhotos = 4) => {
  let renderer: ReactTestRenderer;
  act(() => {
    renderer = create(
      <Formik initialValues={initialValues} validationSchema={validationSchema} onSubmit={jest.fn()}>
        {form => (
          <>
            <Probe form={form} />
            <ContentPostDraftSync target={target} maxPhotos={maxPhotos} />
          </>
        )}
      </Formik>,
    );
  });
  // @ts-expect-error assigned inside act
  return renderer;
};

// Lets the restore's promise and Formik's validation settle.
const flush = async () => {
  await act(async () => {
    for (let i = 0; i < 6; i++) {
      await Promise.resolve();
    }
  });
};

beforeEach(() => {
  jest.clearAllMocks();
  mockSession = {sessionID: 's1', accountID: 'a1'};
  mockGet.mockResolvedValue(null);
});

describe('restoring a draft', () => {
  it('fills an empty composer and leaves it valid so it can be sent', async () => {
    mockGet.mockResolvedValue({text: 'saved words', images: [{image: 'AAAA', _shouldSaveToRoll: false}]});
    renderSync();
    await flush();

    expect(mockGet).toHaveBeenCalledWith('s1', 'forum_f1');
    expect(formik.values.text).toBe('saved words');
    expect(formik.values.images).toEqual([{image: 'AAAA', _shouldSaveToRoll: false}]);
    // The regression: a stale "Post is required" error from validating the second of two field writes.
    expect(formik.errors).toEqual({});
    expect(formik.isValid).toBe(true);
  });

  it('does not touch a composer the user has already typed into', async () => {
    mockGet.mockResolvedValue({text: 'saved words', images: []});
    renderSync({...emptyValues, text: 'typed first'});
    await flush();

    expect(formik.values.text).toBe('typed first');
  });

  it('clamps restored photos to the composer limit', async () => {
    mockGet.mockResolvedValue({
      text: 'saved words',
      images: [{image: 'A'}, {image: 'B'}, {image: 'C'}],
    });
    renderSync(emptyValues, 2);
    await flush();

    expect(formik.values.images).toHaveLength(2);
  });

  it('does nothing without an account session', async () => {
    mockSession = {sessionID: 's1', accountID: null};
    mockGet.mockResolvedValue({text: 'saved words', images: []});
    renderSync();
    await flush();

    expect(mockGet).not.toHaveBeenCalled();
    expect(formik.values.text).toBe('');
  });

  it('does not write back what it just restored', async () => {
    jest.useFakeTimers();
    try {
      mockGet.mockResolvedValue({text: 'saved words', images: [{image: 'AAAA'}]});
      renderSync();
      await flush();
      await act(async () => {
        jest.advanceTimersByTime(2000);
      });

      expect(mockSetText).not.toHaveBeenCalled();
      expect(mockSetImages).not.toHaveBeenCalled();
    } finally {
      jest.useRealTimers();
    }
  });
});

describe('saving changes', () => {
  it('writes the text after it has been left alone briefly', async () => {
    jest.useFakeTimers();
    try {
      renderSync();
      await flush();

      await act(async () => {
        await formik.setFieldValue('text', 'half a thought');
      });
      expect(mockSetText).not.toHaveBeenCalled();

      await act(async () => {
        jest.advanceTimersByTime(800);
      });
      expect(mockSetText).toHaveBeenCalledWith('s1', target, 'half a thought');
    } finally {
      jest.useRealTimers();
    }
  });

  it('flushes pending text when the screen goes away', async () => {
    jest.useFakeTimers();
    try {
      const renderer = renderSync();
      await flush();

      await act(async () => {
        await formik.setFieldValue('text', 'about to leave');
      });
      expect(mockSetText).not.toHaveBeenCalled();

      act(() => {
        renderer.unmount();
      });
      expect(mockSetText).toHaveBeenCalledWith('s1', target, 'about to leave');
    } finally {
      jest.useRealTimers();
    }
  });

  it('writes photos as soon as they change', async () => {
    renderSync();
    await flush();

    const images = [{image: 'AAAA', _shouldSaveToRoll: true}];
    await act(async () => {
      await formik.setFieldValue('images', images);
    });

    expect(mockSetImages).toHaveBeenCalledWith('s1', target, images);
  });
});
