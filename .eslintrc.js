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
        patterns: [
          {group: ['./*', '../*']},
          {
            // Generated code is re-exported from a hand-written module (e.g. NotificationTypeData from
            // SocketStructs); import it from there so the generated file stays an implementation detail.
            group: ['**/*.generated'],
            message: 'Import generated code through the module that re-exports it, not from the *.generated file.',
          },
        ],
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
      // import disappears. See AGENTS.md, "Imports".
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
      // See docs/Code Notes.md, "Floating promises".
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
      rules: {'no-restricted-syntax': ['error', PAPER_MENU_SYNTAX, ...BY_NAME_SYNTAX]},
    },
    {
      // The navigation plumbing, which is the only code that names a screen or dispatches a navigation action: the
      // path opener and its hook, the drawer and tab presses, the tab bars, and the root navigator.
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
      ],
      rules: {'no-restricted-syntax': ['error', PAPER_MENU_SYNTAX]},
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
