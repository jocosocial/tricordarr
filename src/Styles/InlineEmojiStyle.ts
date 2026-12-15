import {type ImageStyle, Platform} from 'react-native';

/** An inline emoji's height in ems. Slightly taller than the letters, as chat apps draw them. */
const INLINE_EMOJI_EM = 1.25;
/** How far below the baseline an inline emoji hangs on iOS, in ems; about the depth of a descender. */
const INLINE_EMOJI_DROP_EM_IOS = 0.2;
/**
 * How far an inline emoji is nudged down on Android, in ems. Android centres an inline view on the line
 * box, which sits slightly above where the letters and Unicode emoji glyphs are drawn.
 */
const INLINE_EMOJI_DROP_EM_ANDROID = 0.2;

/**
 * Sizes and places a custom emoji image relative to the text around it, the way CSS does with
 * `height: 1.25em; vertical-align: -0.2em`. Both numbers follow the font size, so the emoji fits its
 * line and sits level with the letters whatever the text variant or accessibility text size.
 *
 * `textFontSize` is the size the text is drawn at, system font scaling included: inline views do
 * not scale with the text on their own.
 *
 * Both platforms get a drop, a different one each. iOS stands an inline view on the baseline, where a
 * view taller than the letters pokes out of the top of its line. Android centres inline views on the
 * line box, which leaves a custom emoji a little higher than the Unicode emoji beside it.
 */
export const getInlineEmojiStyle = (textFontSize: number, platform: string = Platform.OS): ImageStyle => {
  const size = Math.round(textFontSize * INLINE_EMOJI_EM);
  const dropEm = platform === 'ios' ? INLINE_EMOJI_DROP_EM_IOS : INLINE_EMOJI_DROP_EM_ANDROID;
  return {
    width: size,
    height: size,
    transform: [{translateY: textFontSize * dropEm}],
  };
};
