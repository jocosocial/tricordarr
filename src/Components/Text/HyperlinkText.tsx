import LinkifyIt from 'linkify-it';
import React, {type ReactElement, type ReactNode} from 'react';
import type {TextProps, ViewProps} from 'react-native';
import {Hyperlink} from 'react-native-hyperlink';

import {TwitarrLinkPillText} from '#src/Components/Text/TwitarrLinkPillText';
import {useLinking} from '#src/Context/Contexts/LinkingContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import {AppIcons} from '#src/Enums/Icons';
import {useServerProfile} from '#src/Hooks/Server/useServerProfile';
import {useClipboard} from '#src/Hooks/UI/useClipboard';
import {openInBrowser} from '#src/Libraries/Browser';
import {createLogger} from '#src/Libraries/Logger';
import {appLinkPrefix, isTwitarrUrl} from '#src/Libraries/UrlParser';

const logger = createLogger('HyperlinkText.tsx');

// linkify-it schema keys are `scheme:` (no slashes). appLinkPrefix is `tricordarr://`.
const appLinkify = new LinkifyIt().add(`${appLinkPrefix.split(':')[0]}:`, 'http:');

type ReactElementWithType = ReactElement<TextProps | ViewProps> & {
  type?: {
    displayName?: string;
  };
  props: (TextProps | ViewProps) & {
    children?: ReactNode;
    style?: TextProps['style'] | ViewProps['style'];
    [key: string]: unknown;
  };
};

// https://github.com/jocosocial/swiftarr/blob/master/Sources/App/Site/Utilities/CustomLeafTags.swift
const urlPathLabelMappings = [
  {pattern: /\/tweets.*/, label: 'Twarrt Link', icon: AppIcons.postSelf},
  {pattern: /\/forums\/[a-zA-Z0-9]+$/, label: 'Forum Category Link', icon: AppIcons.forum},
  {pattern: /\/forums$/, label: 'Forum Categories Link', icon: AppIcons.forum},
  {pattern: /\/forum\/[a-zA-Z0-9]+/, label: 'Forum Link', icon: AppIcons.forum},
  {pattern: /\/seamail.*/, label: 'Seamail Link', icon: AppIcons.seamail},
  {pattern: /\/lfg\/joined/, label: 'Joined LFGs Link', icon: AppIcons.lfg},
  {pattern: /\/lfg\/owned/, label: 'Your LFGs Link', icon: AppIcons.lfg},
  {pattern: /\/lfg\/faq/, label: 'LFG FAQ Link', icon: AppIcons.lfg},
  {pattern: /\/lfg.*/, label: 'LFG Link', icon: AppIcons.lfg},
  {pattern: /\/events.*/, label: 'Events Link', icon: AppIcons.events},
  {pattern: /\/(user|profile).*/, label: 'User Link', icon: AppIcons.user},
  {pattern: /\/boardgames.*/, label: 'Boardgame Link', icon: AppIcons.games},
  {pattern: /\/karaoke.*/, label: 'Karaoke Link', icon: AppIcons.karaoke},
  {pattern: /\/hunts.*/, label: 'Puzzle Hunts Link', icon: AppIcons.hunts},
  {pattern: /\/hunt.*/, label: 'Puzzle Hunt Link', icon: AppIcons.hunts},
  {pattern: /\/puzzle.*/, label: 'Puzzle Link', icon: AppIcons.hunts},
  {pattern: /\/quartermaster\/need/, label: 'Quartermastarr Need Link', icon: AppIcons.quartermaster},
  {pattern: /\/quartermaster\/owned/, label: 'Your Quartermastarr Items Link', icon: AppIcons.quartermaster},
  {pattern: /\/quartermaster\/about/, label: 'Quartermastarr Info Link', icon: AppIcons.quartermaster},
  {pattern: /\/quartermaster\/[^/?#]+/, label: 'Quartermastarr Item Link', icon: AppIcons.quartermaster},
  {pattern: /\/quartermaster.*/, label: 'Quartermastarr Have Link', icon: AppIcons.quartermaster},
  {
    pattern: /\/communitysupport\/report\/[^/?#]+/,
    label: 'Community Support Report Link',
    icon: AppIcons.communitySupport,
  },
  {pattern: /\/communitysupport.*/, label: 'Community Support Link', icon: AppIcons.communitySupport},
];

interface HyperlinkTextProps {
  children: ReactElementWithType | undefined;
  disableLinkInterpolation?: boolean;
}

export const HyperlinkText = ({children, disableLinkInterpolation = false}: HyperlinkTextProps) => {
  const {openWebUrl} = useLinking();
  const serverProfile = useServerProfile();
  const {serverUrl} = useSwiftarrQueryClient();
  const {commonStyles} = useStyles();
  const {setString} = useClipboard();

  const handleLink = (linkUrl?: string) => {
    if (linkUrl) {
      logger.debug(`Opening link to ${linkUrl}`);
      if (disableLinkInterpolation) {
        // Open externally, not using the openWebUrl function.
        openInBrowser(linkUrl).catch(err => logger.error('Failed to open URL in browser:', err));
      } else {
        openWebUrl(linkUrl);
      }
    }
  };

  const onLongPress = (linkUrl?: string) => {
    if (linkUrl) {
      setString(linkUrl);
    }
  };

  const handleText = (linkUrl: string): ReactNode => {
    if (isTwitarrUrl(linkUrl, serverUrl, serverProfile.canonicalHostnames)) {
      const matchedMapping = urlPathLabelMappings.find(mapping => {
        return mapping.pattern.test(linkUrl);
      });
      if (matchedMapping) {
        return <TwitarrLinkPillText url={linkUrl} icon={matchedMapping.icon} fallbackLabel={matchedMapping.label} />;
      } else {
        return <TwitarrLinkPillText url={linkUrl} icon={AppIcons.twitarr} fallbackLabel={'Twitarr Link'} />;
      }
    }

    // ChatGPT
    const prefixes = ['mailto:', 'http://', 'https://'];
    for (const prefix of prefixes) {
      if (linkUrl.startsWith(prefix) && linkUrl.length > prefix.length) {
        return linkUrl.slice(prefix.length);
      }
    }

    return linkUrl;
  };

  return (
    <Hyperlink
      linkify={appLinkify}
      onPress={handleLink}
      onLongPress={onLongPress}
      linkStyle={commonStyles.linkText}
      // react-native-hyperlink types linkText as returning string, but it only uses the value as JSX children.
      linkText={disableLinkInterpolation ? undefined : (handleText as unknown as (url: string) => string)}>
      {children}
    </Hyperlink>
  );
};
