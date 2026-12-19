import {getInlineEmojiStyle} from '#src/Styles/InlineEmojiStyle';

describe('getInlineEmojiStyle', () => {
  it('sizes the emoji from the text, so it matches body text and follows other sizes', () => {
    expect(getInlineEmojiStyle(16, 'android')).toMatchObject({width: 20, height: 20});
    expect(getInlineEmojiStyle(12, 'android')).toMatchObject({width: 15, height: 15});
    // 16pt text at the largest accessibility size.
    expect(getInlineEmojiStyle(16 * 2, 'android')).toMatchObject({width: 40, height: 40});
  });

  it('drops the emoji in proportion to the text, further on iOS than on Android', () => {
    expect(getInlineEmojiStyle(16, 'ios').transform).toEqual([{translateY: 16 * 0.2}]);
    expect(getInlineEmojiStyle(32, 'ios').transform).toEqual([{translateY: 32 * 0.2}]);
    expect(getInlineEmojiStyle(16, 'android').transform).toEqual([{translateY: 16 * 0.2}]);
    expect(getInlineEmojiStyle(32, 'android').transform).toEqual([{translateY: 32 * 0.2}]);
  });
});
