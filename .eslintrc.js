// A raw react-native-paper <Menu> renders its children in the Paper Portal, where navigation
// and screen-scoped contexts are lost (hooks in menu items then crash or read defaults).
// MenuContextBridge re-provides them and must be the Menu's ONLY direct child: any other
// element, fragment or {expression} child is flagged. AppMenu does this for you; prefer it.
// `Menu.Item` is a JSXMemberExpression, so it is not treated as a Menu here.
const PAPER_MENU_SYNTAX = {
  selector:
    "JSXElement[openingElement.name.type='JSXIdentifier'][openingElement.name.name='Menu'] > " +
    ":matches(JSXElement[openingElement.name.name!='MenuContextBridge'], JSXExpressionContainer, JSXFragment)",
  message:
    'A raw Paper <Menu> must render <MenuContextBridge> as its only direct child (or use AppMenu). ' +
    'See docs/conventions/navigation/navigation.md, "MenuContextBridge".',
};

// Every screen is opened by path (`openPath(AppPaths.x())`, `useOpenPath`), never by name. A call that names a
// screen on a navigation object is flagged: `navigation.push(...)`, `navigationRef.navigate(...)`, a dispatched
// `StackActions` or `CommonActions` action. The navigation plumbing (listed in the override below) is exempt.
// See docs/conventions/navigation/navigation.md, "Navigating by path".
const NAVIGATION_RECEIVER = '/^(nav|.*[nN]avigation|navigationRef|.*Stack|.*Navigator)$/';
const BY_NAME_MESSAGE =
  'Open a screen by path: `openPath(AppPaths.x())` from `useOpenPath` (or `openPath` outside a component). ' +
  'See docs/conventions/navigation/navigation.md, "Navigating by path".';
const BY_NAME_SYNTAX = [
  {
    selector:
      'CallExpression[callee.property.name=/^(push|navigate|navigateDeprecated|replace|popTo|jumpTo|reset|resetRoot|dispatch)$/]' +
      `:matches([callee.object.name=${NAVIGATION_RECEIVER}], [callee.object.property.name=${NAVIGATION_RECEIVER}])`,
    message: BY_NAME_MESSAGE,
  },
  {
    selector: 'CallExpression[callee.object.name=/^(StackActions|CommonActions|TabActions)$/]',
    message: BY_NAME_MESSAGE,
  },
  {
    selector: "CallExpression[callee.property.name='getParent']",
    message: BY_NAME_MESSAGE,
  },
];

// The window size comes from the form factor and layout hooks, so a screen follows the space it really has.
const WINDOW_SIZE_MESSAGE = 'Use useFormFactor() or useStyles().layout. See docs/conventions/interface/layout.md.';
const WINDOW_SIZE_SYNTAX = [
  {
    selector: "CallExpression[callee.object.name='Dimensions'][callee.property.name='get']",
    message: WINDOW_SIZE_MESSAGE,
  },
  {selector: "CallExpression[callee.name='useWindowDimensions']", message: WINDOW_SIZE_MESSAGE},
  {selector: "CallExpression[callee.property.name='isTablet']", message: WINDOW_SIZE_MESSAGE},
];

const FONT_SIZE_SYNTAX = {
  selector: "Property[key.name='fontSize'] > Literal[raw=/^[0-9.]+$/]",
  message:
    'A fixed fontSize ignores the Text Size setting. Use the theme, useStyles() or useTextScale().toToken(). ' +
    'See docs/conventions/interface/text.md.',
};

const CANCEL_QUERIES_SYNTAX = {
  selector: "CallExpression[callee.property.name='cancelQueries']",
  message:
    'Use cancelQueriesWithData(), which leaves an initial load alone. ' +
    'See docs/conventions/data/cache-and-state.md, "cancelQueries only where there is data".',
};

// A split view has two screens in the window, so a banner a screen drew itself would show twice.
const APP_BANNER_SYNTAX = {
  selector:
    'JSXOpeningElement[name.name=/^(PreRegistration|MinAccessLevel|ConnectionDisrupted|Timezone|EventFeedbackHost)WarningView$/]',
  message: 'AppBanners draws this once per window. See docs/conventions/interface/screens.md, "Banners".',
};

const FORM_NESTING_MESSAGE =
  'FormView owns form spacing and never nests with PaddedContentView. See docs/conventions/interface/forms.md.';

// Rules with no exceptions in the app's code.
const APP_SYNTAX = [
  {
    selector: "Property[key.name='maxWidth'] > Literal[raw=/^[0-9.]+$/]",
    message: 'Use the content column styles from useStyles(). See docs/conventions/interface/layout.md.',
  },
  {
    selector:
      "CallExpression[callee.object.name='JSON'][callee.property.name='parse'] > MemberExpression[property.name='data']",
    message: 'Use parseSocketMessage() for socket data. See docs/conventions/structure/errors.md.',
  },
  {
    selector: "CallExpression[callee.property.name='reset'][callee.object.name=/[sS]wipeable/]",
    message: 'Use close(). reset() leaves the row swallowing taps. See docs/conventions/interface/lists.md.',
  },
  {
    selector:
      "JSXElement[openingElement.name.name='FormView'] > JSXElement[openingElement.name.name='PaddedContentView']",
    message: FORM_NESTING_MESSAGE,
  },
  {
    selector:
      "JSXElement[openingElement.name.name='PaddedContentView'] > JSXElement[openingElement.name.name='FormView']",
    message: FORM_NESTING_MESSAGE,
  },
];

// Every syntax rule for the app's code. An override that needs an exception lists the rest again without it, because
// ESLint replaces a rule's options instead of merging them.
const appSyntaxWithout = (...exceptions) => [
  'error',
  ...[
    PAPER_MENU_SYNTAX,
    ...BY_NAME_SYNTAX,
    ...WINDOW_SIZE_SYNTAX,
    FONT_SIZE_SYNTAX,
    CANCEL_QUERIES_SYNTAX,
    APP_BANNER_SYNTAX,
    ...APP_SYNTAX,
  ].filter(rule => !exceptions.includes(rule)),
];

const IMPORT_PATTERNS = [
  {group: ['./*', '../*']},
  {
    // Generated code is re-exported from a hand-written module (e.g. NotificationTypeData from
    // SocketStructs); import it from there so the generated file stays an implementation detail.
    group: ['**/*.generated'],
    message: 'Import generated code through the module that re-exports it, not from the *.generated file.',
  },
];

// Library exports the app wraps. The wrapper is the only file that imports the original.
const WRAPPED_IMPORTS = [
  {
    name: 'react-native',
    importNames: ['RefreshControl'],
    message: 'Use AppRefreshControl with useRefresh(). See docs/conventions/interface/lists.md.',
  },
  {
    name: 'react-native-paper',
    importNames: ['Badge', 'Chip', 'HelperText'],
    message: 'Use AppBadge, AppChip or our HelperText. See docs/conventions/interface/text.md.',
  },
  {
    name: '@react-native-clipboard/clipboard',
    message: 'Use useClipboard(), which tells iOS users that something was copied.',
  },
  {
    name: '@react-native-community/hooks',
    importNames: ['useAppState'],
    message: 'Use our useAppState(). The library one can miss the app becoming active at launch.',
  },
  {
    name: 'react-native-keyboard-controller',
    importNames: ['KeyboardStickyView', 'useKeyboardChatComposerInset'],
    message: 'These hide a composer behind the keyboard. See docs/conventions/interface/screens.md, "The keyboard".',
  },
];

module.exports = {
  root: true,
  // https://stackoverflow.com/questions/58065765/eslint-jest-globals-environment-key-unknown
  extends: ['@react-native', 'plugin:jest/recommended', 'plugin:import/recommended', 'plugin:prettier/recommended'],
  plugins: ['unused-imports'],
  parserOptions: {
    project: './tsconfig.json',
    tsconfigRootDir: __dirname,
  },
  settings: {
    'import/resolver': {
      typescript: {
        alwaysTryTypes: true,
        paths: ['./tsconfig.json'],
      },
    },
  },
  rules: {
    'object-curly-spacing': ['error', 'never'],
    'linebreak-style': 0,
    'no-restricted-imports': [
      'error',
      {
        patterns: IMPORT_PATTERNS,
      },
    ],
    'no-restricted-syntax': ['error', PAPER_MENU_SYNTAX],
    // A raw Linking.openURL rejects when the OS can't open the URL, and in an onPress that is an
    // unhandled rejection. Use useOpenExternalUrl instead.
    'no-restricted-properties': [
      'error',
      {
        object: 'Linking',
        property: 'openURL',
        message: 'Use useOpenExternalUrl() instead of Linking.openURL.',
      },
    ],
    // Maximum line length
    'max-len': [
      'error',
      {
        code: 120,
        ignoreComments: true,
        ignoreUrls: true,
        ignoreStrings: true,
        ignoreTemplateLiterals: true,
        ignoreRegExpLiterals: true,
      },
    ],
    // JSX formatting rules - let prettier handle these
    'react/jsx-indent': 'off',
    'react/jsx-indent-props': 'off',
    'react/jsx-closing-bracket-location': 'off',
    'react/jsx-first-prop-new-line': ['error', 'multiline-multiprop'],
    'react/jsx-max-props-per-line': ['error', {maximum: 1, when: 'multiline'}],
    // Unused imports - auto-fixable
    '@typescript-eslint/no-unused-vars': 'off', // Disable base rule to avoid conflicts
    'unused-imports/no-unused-imports': 'error',
    'unused-imports/no-unused-vars': [
      'warn',
      {
        vars: 'all',
        varsIgnorePattern: '^_',
        args: 'after-used',
        argsIgnorePattern: '^_',
      },
    ],
    // Components must be pure: no reading or writing ref.current during render. Use state (the
    // "adjust state while rendering" pattern, e.g. useStickyTrue / useFirstDefined), or write the ref
    // in an effect (useLatestRef / useNonReactiveCallback).
    'react-hooks/refs': 'error',
    // React prop validation
    'react/jsx-no-undef': 'error',
    'react/no-typos': 'error',
    // Enforce curly braces for string props to use {'foo'} instead of "foo"
    'react/jsx-curly-brace-presence': ['error', {props: 'always', children: 'never'}],
    'import/order': [
      'error',
      {
        groups: ['builtin', 'external', 'internal', ['sibling', 'parent'], 'index', 'unknown'],
        'newlines-between': 'always',
        pathGroups: [
          {
            pattern: '#src/**',
            group: 'internal',
            position: 'before',
          },
          {
            pattern: '#assets/**',
            group: 'internal',
            position: 'after',
          },
          {
            pattern: '#specs/**',
            group: 'internal',
            position: 'after',
          },
          {
            pattern: '#scripts/**',
            group: 'internal',
            position: 'after',
          },
        ],
        pathGroupsExcludedImportTypes: ['builtin'],
        alphabetize: {
          order: 'asc',
          caseInsensitive: true,
        },
      },
    ],
    'sort-imports': [
      'error',
      {
        ignoreCase: true,
        ignoreDeclarationSort: true, // Let import/order handle this
        ignoreMemberSort: false,
        memberSyntaxSortOrder: ['none', 'all', 'multiple', 'single'],
      },
    ],
    // Disable import/no-duplicates because some packages (like react-native-gesture-handler)
    // require separate side-effect imports that cannot be consolidated
    'import/no-duplicates': 'off',
    // Disable import resolution errors for React Native internal modules
    'import/namespace': 'off',
    'import/default': 'off',
    'import/no-named-as-default': 'off',
    'import/no-named-as-default-member': 'off',
  },
  overrides: [
    {
      // Type-only imports are marked with `type`, inline and merged into one import per module:
      // `import {type FezPostData, FezPostDataSchema} from '...'`. A module whose names are all
      // types becomes `import type {...}`, so the import is erased at runtime. Babel compiles one
      // file at a time and can't tell types from values on its own, so the marker guarantees the
      // import disappears. `npm run lint:fix` does all of this.
      files: ['**/*.ts', '**/*.tsx'],
      rules: {
        '@typescript-eslint/consistent-type-imports': [
          'error',
          {prefer: 'type-imports', fixStyle: 'inline-type-imports', disallowTypeAnnotations: true},
        ],
        '@typescript-eslint/no-import-type-side-effects': 'error',
        'import/no-duplicates': ['error', {'prefer-inline': true}],
      },
    },
    {
      // A promise that is neither awaited, returned, `void`ed nor `.catch`ed swallows its rejection
      // into an unhandled-rejection LogBox error with no call site. Make every fire-and-forget explicit.
      // See docs/conventions/structure/errors.md, "Floating promises".
      files: ['src/**/*.ts', 'src/**/*.tsx', 'App.tsx'],
      rules: {
        '@typescript-eslint/no-floating-promises': 'error',
        // `void promise();` as a statement is the explicit fire-and-forget form the rule above
        // accepts. Still warn on `void` used as a value (`x = void y`).
        'no-void': ['warn', {allowAsStatement: true}],
      },
    },
    {
      // These own the Linking.openURL call (the hook itself, the deep link router that catches, and tests that spy on it).
      files: ['src/Hooks/UI/useOpenExternalUrl.ts', 'src/Context/Providers/LinkingProvider.tsx', '__tests__/**'],
      rules: {'no-restricted-properties': 'off'},
    },
    {
      // Screens open by path in the app (tests dispatch and inspect navigation actions freely).
      files: ['src/**/*.ts', 'src/**/*.tsx', 'App.tsx'],
      rules: {
        'no-console': 'error',
        'no-restricted-syntax': appSyntaxWithout(),
        'no-restricted-imports': ['error', {patterns: IMPORT_PATTERNS, paths: WRAPPED_IMPORTS}],
      },
    },
    {
      // The wrappers themselves.
      files: [
        'src/Components/Controls/AppRefreshControl.tsx',
        'src/Components/Badges/AppBadge.tsx',
        'src/Components/Chips/AppChip.tsx',
        'src/Components/Text/HelperText.tsx',
        'src/Hooks/UI/useClipboard.ts',
      ],
      rules: {'no-restricted-imports': ['error', {patterns: IMPORT_PATTERNS}]},
    },
    {
      // The layout and text scale sources, and surfaces that clamp themselves against the window's height.
      files: [
        'src/Libraries/Layout/WindowSize.ts',
        'src/Hooks/Layout/useDeviceFontScale.ts',
        'src/Components/Menus/AppMenu.tsx',
        'src/Components/Views/Content/ContentPostMentionSuggestionsView.tsx',
        'src/Components/Lightbox/**',
      ],
      rules: {'no-restricted-syntax': appSyntaxWithout(...WINDOW_SIZE_SYNTAX)},
    },
    {
      // Our logger can't be called from a worklet.
      files: ['src/Components/Lightbox/pager/ImagePager.tsx'],
      rules: {'no-console': 'off'},
    },
    {
      // Where font sizes are defined, and the crash screen, which can't rely on the theme.
      files: [
        'src/Context/Providers/StyleProvider.tsx',
        'src/Styles/Theme.ts',
        'src/Components/Views/Static/RootErrorFallback.tsx',
      ],
      rules: {'no-restricted-syntax': appSyntaxWithout(FONT_SIZE_SYNTAX)},
    },
    {
      // Draw the banners about the app, the server and the device.
      files: ['src/Components/Views/Warnings/AppBanners.tsx', 'src/Components/Views/AppView.tsx'],
      rules: {'no-restricted-syntax': appSyntaxWithout(APP_BANNER_SYNTAX)},
    },
    {
      // Owns cancelQueriesWithData.
      files: ['src/Libraries/CacheReduction.ts'],
      rules: {'no-restricted-syntax': appSyntaxWithout(CANCEL_QUERIES_SYNTAX)},
    },
    {
      // The navigation plumbing, which is the only code that names a screen or dispatches a navigation action: the
      // path opener and its hook, the drawer and tab presses, the tab bars, the root navigator and the split view's panes.
      files: [
        'src/Libraries/OpenPath.ts',
        'src/Hooks/UI/useOpenPath.ts',
        'src/Libraries/Navigation.ts',
        'src/Libraries/NavigationRef.ts',
        'src/Hooks/UI/useRailTabPress.ts',
        'src/Hooks/UI/useOpenDestination.ts',
        'src/Hooks/UI/useDestinationBack.ts',
        'src/Components/Navigation/AppBottomTabBar.tsx',
        'src/Navigation/Tabs/Bottom/BottomTabNavigator.tsx',
        'src/Navigation/Stacks/Root/RootStackNavigator.tsx',
        'src/Navigation/Split/**',
      ],
      rules: {'no-restricted-syntax': appSyntaxWithout(...BY_NAME_SYNTAX)},
    },
    {
      // Enum and struct files hold only types so they can be generated. Their helper logic lives in
      // src/Helpers/{Enums,Structs}/<File>Helpers.ts as one `<Name>Helpers` object per type.
      files: ['src/**/*.ts', 'src/**/*.tsx'],
      excludedFiles: [
        // Written by scripts/generate-notification-events.js.
        'src/Structs/NotificationEvents.generated.ts',
        // Not a Swiftarr struct; left as-is.
        'src/Libraries/Storage/SessionStorage.ts',
      ],
      rules: {'@typescript-eslint/no-namespace': 'error'},
    },
    {
      // The re-exporting modules for generated code, and the generated struct files, which import
      // each other's types and schemas.
      files: [
        'src/Structs/ControllerStructs.tsx',
        'src/Structs/AdminControllerStructs.tsx',
        'src/Structs/DailyReportStructs.tsx',
        'src/Structs/SocketStructs.ts',
        'src/Structs/QueryStructs.ts',
        'src/Structs/SiteQueryStructs.ts',
        'src/Structs/*.generated.ts',
      ],
      rules: {
        'no-restricted-imports': ['error', {patterns: ['./*', '../*']}],
      },
    },
  ],
};
