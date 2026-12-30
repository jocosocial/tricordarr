import {getHeaderSpace, type HeaderSpaceInput} from '#src/Libraries/Layout/HeaderLayout';

const input: HeaderSpaceInput = {
  headerWidth: 402,
  outerSpacing: 0,
  titleAlign: 'center',
  leftWidth: 44,
  leftPadding: 10,
  rightWidth: 176,
  rightPadding: 10,
};

describe('getHeaderSpace', () => {
  it('leaves a header without right buttons alone', () => {
    expect(getHeaderSpace({...input, rightWidth: 0})).toBeUndefined();
  });

  it('counts the container padding and the title margins', () => {
    expect(getHeaderSpace(input)).toEqual({leftMinWidth: 54, rightMinWidth: 186, titleMaxWidth: 130});
  });

  it('keeps only a small margin after a left button when left-aligned', () => {
    expect(getHeaderSpace({...input, titleAlign: 'left'})?.titleMaxWidth).toBe(158);
  });

  it('keeps both margins when left-aligned with no left button', () => {
    expect(getHeaderSpace({...input, titleAlign: 'left', leftWidth: 0})?.titleMaxWidth).toBe(174);
  });

  it('never gives a negative title width', () => {
    expect(getHeaderSpace({...input, rightWidth: 500})?.titleMaxWidth).toBe(0);
  });
});
