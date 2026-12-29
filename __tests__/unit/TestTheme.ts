import {navThemeDark, navThemeLight} from '#src/Styles/NavigationTheme';
import {twitarrTheme, twitarrThemeDark} from '#src/Styles/Theme';

describe('twitarrThemeDark', () => {
  it('is marked dark, so libraries and Markdown code blocks pick colors for a dark surface', () => {
    expect(twitarrTheme.dark).toBe(false);
    expect(twitarrThemeDark.dark).toBe(true);
  });

  it('has a black background', () => {
    expect(twitarrThemeDark.colors.background).toBe('rgb(0, 0, 0)');
    expect(twitarrThemeDark.colors.surface).toBe('rgb(0, 0, 0)');
  });

  it('draws the tablet rail and headers on the background color', () => {
    expect(twitarrThemeDark.colors.navigationChrome).toBe(twitarrThemeDark.colors.background);
  });
});

describe('navigation themes', () => {
  it('use the app background, which shows behind screens during transitions', () => {
    expect(navThemeLight.colors.background).toBe(twitarrTheme.colors.background);
    expect(navThemeDark.colors.background).toBe(twitarrThemeDark.colors.background);
  });

  it('match the app on which theme is dark', () => {
    expect(navThemeLight.dark).toBe(false);
    expect(navThemeDark.dark).toBe(true);
  });
});
