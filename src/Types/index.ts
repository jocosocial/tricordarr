// https://www.reddit.com/r/typescript/comments/vdk8we/is_there_a_type_for_objects_with_arbitrary_keys/
import type {Animated, ColorValue, GestureResponderEvent, StyleProp, TextStyle, ViewStyle} from 'react-native';
import type Button from 'react-native-paper/lib/typescript/components/Button/Button';
import type {IconSource} from 'react-native-paper/lib/typescript/components/Icon';
import type {$RemoveChildren} from 'react-native-paper/lib/typescript/types';

import type {AgeRatingFilterKey} from '#src/Enums/AgeRating';
import type {EventType} from '#src/Enums/EventType';
import type {ScheduleSourceKey} from '#src/Enums/ScheduleSource';
import type {ShutternautFilterKey} from '#src/Enums/ShutternautFilter';

export type StringOrError = string | Error | undefined;

// Taken from the WebSocket class.
export type WebSocketOptions = {
  headers: {[headerName: string]: string};
  [optionName: string]: any;
} | null;

export type KeywordAction = 'add' | 'remove';

export type KeywordType = 'alertwords' | 'mutewords';

export type CruiseDayData = {
  date: Date;
  cruiseDay: number;
};

export type CruiseDayTime = {
  dayMinutes: number;
  cruiseDay: number;
};

export type ScheduleFilterSettings = {
  /** Sources to include. Empty = no restriction; resolveScheduleSources() falls back to config. */
  eventSources: ScheduleSourceKey[];
  eventTypeFilter?: keyof typeof EventType;
  eventFavoriteFilter: boolean;
  eventShutternautFilter?: ShutternautFilterKey;
  eventAgeRatingFilter?: AgeRatingFilterKey;
  /** `LocationData.displayName` of the venue to narrow Official Events to. Sent to the server as `location`. */
  eventLocationFilter?: string;
  eventPersonalUnreadFilter: boolean;
  showJoinedLfgs: boolean;
  showOpenLfgs: boolean;
  preRegistrationMode: boolean;
};

export type ScheduleCardMarkerType = 'now' | 'soon' | undefined;

/**
 * @deprecated Use APIImageV2Data instead.
 */
export interface ImageQueryData {
  base64?: string;
  mimeType: string;
  dataURI: string;
  fileName: string;
}

export interface SegmentedButtonType {
  value: string;
  icon?: IconSource;
  disabled?: boolean;
  accessibilityLabel?: string;
  checkedColor?: string;
  uncheckedColor?: string;
  onPress?: (event: GestureResponderEvent) => void;
  label?: string;
  showSelectedCheck?: boolean;
  style?: StyleProp<ViewStyle>;
  labelStyle?: StyleProp<TextStyle>;
  testID?: string;
}

// This came from the upstream.
export interface FabGroupActionType {
  icon: IconSource;
  label?: string;
  color?: string;
  labelTextColor?: string;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  style?: Animated.WithAnimatedValue<StyleProp<ViewStyle>>;
  containerStyle?: Animated.WithAnimatedValue<StyleProp<ViewStyle>>;
  labelStyle?: StyleProp<TextStyle>;
  labelMaxFontSizeMultiplier?: number;
  onPress: (e: GestureResponderEvent) => void;
  size?: 'small' | 'medium';
  testID?: string;
  rippleColor?: ColorValue;
}

export interface FlatListSeparatorProps<TItem> {
  highlighted: boolean;
  leadingItem: TItem;
}

export type ScheduleFlatListSeparator = 'day' | 'time' | 'none';

export type FezListEndpoints = 'open' | 'joined' | 'owner' | 'former';

/**
 * The LFG list sources. 'all' is the default list: LFGs open to join plus the ones the user has
 * joined or created (merged client-side from /fez/open and /fez/joined). 'joined' and 'owner' are
 * filter-menu toggles that narrow it. 'former' is a separate pushed screen.
 */
export type LfgListSource = 'all' | 'joined' | 'owner';

/** Everything the LFG list screen and its search can show: a source, or the separate Former list. */
export type LfgListEndpoint = LfgListSource | 'former';

export interface WithFezID {
  fezID: string;
}

export interface SnackbarPayload {
  action?: $RemoveChildren<typeof Button> & {
    label: string;
  };
  duration?: number;
  message?: string;
  messageType?: 'info' | 'error' | 'success' | 'secret';
  style?: StyleProp<ViewStyle>;
  elevation?: 0 | 1 | 2 | 3 | 4 | 5 | Animated.Value;
}

// This comes from 'react-native/Libraries/Components/TextInput/TextInput'.
// React Native deep imports are deprecated.
export type RNInputModeOptions = 'none' | 'text' | 'decimal' | 'numeric' | 'tel' | 'search' | 'email' | 'url';

export type RNFlatListSeparatorComponent<TItem> = React.ComponentType<{leadingItem: TItem}> | undefined;
