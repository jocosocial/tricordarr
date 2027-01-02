import {getFieldFeedback, REQUIRED_SUFFIX} from '#src/Libraries/FormFieldFeedback';

const error = 'Cannot be empty.';
const untouched = {touched: false, submitCount: 0, value: '', initialValue: '', label: 'Title'};
const required = `Title${REQUIRED_SUFFIX}`;

describe('getFieldFeedback', () => {
  it('marks the label of an empty field with an error as required instead of showing the error', () => {
    expect(getFieldFeedback({...untouched, error})).toEqual({errorText: undefined, label: required});
    expect(getFieldFeedback({...untouched, error, value: '   '}).label).toBe(required);
    expect(getFieldFeedback({...untouched, error, value: []}).label).toBe(required);
  });

  it('shows the error under the plain label once the field was touched or the form submitted', () => {
    expect(getFieldFeedback({...untouched, error, touched: true})).toEqual({errorText: error, label: 'Title'});
    expect(getFieldFeedback({...untouched, error, submitCount: 1})).toEqual({errorText: error, label: 'Title'});
  });

  it('shows the error of a value the form opened with at once', () => {
    const tooShort = 'Must be at least 4 characters.';
    expect(getFieldFeedback({...untouched, error: tooShort, value: '12', initialValue: '12'})).toEqual({
      errorText: tooShort,
      label: 'Title',
    });
  });

  it('holds every error back while the first value is being typed', () => {
    // Formik still reports the empty field's error for a moment after the first character.
    expect(getFieldFeedback({...untouched, error, value: 'T'})).toEqual({errorText: undefined, label: 'Title'});
    expect(getFieldFeedback({...untouched, error: 'Must be at least 3 characters.', value: 'Tr'})).toEqual({
      errorText: undefined,
      label: 'Title',
    });
  });

  it('raises no new error while the field is quiet', () => {
    expect(getFieldFeedback({...untouched, error, touched: true, isQuiet: true}).errorText).toBeUndefined();
    expect(getFieldFeedback({...untouched, error, submitCount: 1, isQuiet: true}).errorText).toBeUndefined();
  });

  it('leaves the label of a field with no error alone', () => {
    expect(getFieldFeedback(untouched)).toEqual({errorText: undefined, label: 'Title'});
    expect(getFieldFeedback({...untouched, value: 'Trivia'})).toEqual({errorText: undefined, label: 'Title'});
  });

  it('gives a field without a label none', () => {
    expect(getFieldFeedback({...untouched, error, label: undefined}).label).toBeUndefined();
  });
});
