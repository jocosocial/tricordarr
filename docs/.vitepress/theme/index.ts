import DefaultTheme from 'vitepress/theme';
import {h} from 'vue';
import RawMarkdownLink from './RawMarkdownLink.vue';
import './custom.css';

// The default theme with the app's palette (custom.css) and a raw-Markdown link on every doc page.
export default {
  extends: DefaultTheme,
  Layout: () =>
    h(DefaultTheme.Layout, null, {
      'aside-outline-before': () => h(RawMarkdownLink, {placement: 'aside'}),
      'doc-before': () => h(RawMarkdownLink, {placement: 'inline'}),
    }),
};
