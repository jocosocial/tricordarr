import {Formik} from 'formik';
import React, {useState} from 'react';
import {type LayoutChangeEvent, StyleSheet, View} from 'react-native';
import {Button, SegmentedButtons, Text} from 'react-native-paper';
import type {VariantProp} from 'react-native-paper/lib/typescript/components/Typography/types';

import {AppBadge} from '#src/Components/Badges/AppBadge';
import {AppChip} from '#src/Components/Chips/AppChip';
import {SwitchRow} from '#src/Components/Forms/Fields/SwitchRow';
import {TextField} from '#src/Components/Forms/Fields/TextField';
import {FormSection} from '#src/Components/Forms/FormSection';
import {ListItem} from '#src/Components/Lists/ListItem';
import {ContentText} from '#src/Components/Text/ContentText';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {useConfig} from '#src/Context/Contexts/ConfigContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useTextScale} from '#src/Context/Contexts/TextScaleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {formatTextScale, indexToTextScale, TEXT_SCALE_STOPS} from '#src/Libraries/TextScale';

type Variant = NonNullable<VariantProp<never>>;

const variants: Variant[] = [
  'displayLarge',
  'displayMedium',
  'displaySmall',
  'headlineLarge',
  'headlineMedium',
  'headlineSmall',
  'titleLarge',
  'titleMedium',
  'titleSmall',
  'bodyLarge',
  'bodyMedium',
  'bodySmall',
  'labelLarge',
  'labelMedium',
  'labelSmall',
];

const sampleMarkdown = '<Markdown>**Bold**, *italic* and a [link](https://twitarr.com) with :tf: emoji.';

interface VariantRowProps {
  variant: Variant;
}

/**
 * One Paper variant labelled with the size it should render at and the line height measured on screen.
 */
const VariantRow = ({variant}: VariantRowProps) => {
  const {theme} = useAppTheme();
  const {toRendered} = useTextScale();
  const [height, setHeight] = useState<number>();
  const token = theme.fonts[variant].fontSize;
  const onLayout = (event: LayoutChangeEvent) => setHeight(Math.round(event.nativeEvent.layout.height));
  return (
    <View onLayout={onLayout}>
      <Text variant={variant}>
        {variant} {token.toFixed(1)}/{toRendered(token).toFixed(1)}/{height ?? '?'}
      </Text>
    </View>
  );
};

/**
 * Developer reference that renders every Paper text variant and a set of representative rows, with a stop picker
 * that writes the text size immediately. This is the screen to check text scaling on.
 */
export const TextGalleryScreen = () => {
  const {appConfig, updateAppConfig} = useConfig();
  const {commonStyles} = useStyles();
  const {followsDevice, scale, deviceScale} = useTextScale();
  const [segment, setSegment] = useState('one');
  const [enabled, setEnabled] = useState(false);
  const styles = StyleSheet.create({
    stops: {...commonStyles.flexRow, ...commonStyles.flexWrap, ...commonStyles.gapSmall},
  });

  return (
    <AppView>
      <ScrollingContentView isStack={true}>
        <FormSection title={'Text size'}>
          <Text>
            Setting: {formatTextScale(appConfig.accessibility.textScale)}, device multiplier {deviceScale.toFixed(2)},
            {followsDevice ? ' following the device' : ` scale ${scale}`}
          </Text>
          <View style={styles.stops}>
            {TEXT_SCALE_STOPS.map((_, index) => {
              const stop = indexToTextScale(index);
              return (
                <Button
                  key={index}
                  testID={`textGallery-stop-${index}`}
                  mode={appConfig.accessibility.textScale === stop ? 'contained' : 'outlined'}
                  onPress={() => updateAppConfig({accessibility: {textScale: stop}})}>
                  {formatTextScale(stop)}
                </Button>
              );
            })}
          </View>
        </FormSection>
        <FormSection title={'Paper variants'}>
          {variants.map(variant => (
            <VariantRow key={variant} variant={variant} />
          ))}
        </FormSection>
        <FormSection title={'Rows and controls'}>
          <ListItem
            title={'List item title'}
            description={'List item description that is long enough to wrap onto a second line.'}
          />
          <SwitchRow
            testID={'textGallery-switch'}
            label={'Switch row with a long label that wraps'}
            value={enabled}
            onValueChange={setEnabled}
            helperText={'Helper text under a switch.'}
          />
          <View style={styles.stops}>
            <AppChip icon={'information'}>Chip</AppChip>
            <AppBadge>3</AppBadge>
            <Button mode={'contained'}>Button</Button>
          </View>
          <SegmentedButtons
            value={segment}
            onValueChange={setSegment}
            buttons={[
              {value: 'one', label: 'One'},
              {value: 'two', label: 'Two'},
              {value: 'three', label: 'Three'},
            ]}
          />
          <ContentText text={'Plain content text with an emoji :tf: and #hashtag and @mention.'} />
          <ContentText text={sampleMarkdown} />
        </FormSection>
        <Formik initialValues={{text: 'Text field', count: '6'}} onSubmit={() => {}}>
          <FormSection title={'Fields'}>
            <TextField name={'text'} testID={'textGallery-input'} label={'Text field'} />
            <TextField name={'count'} testID={'textGalleryCount-input'} label={'Short number'} inline={true} />
          </FormSection>
        </Formik>
      </ScrollingContentView>
    </AppView>
  );
};
