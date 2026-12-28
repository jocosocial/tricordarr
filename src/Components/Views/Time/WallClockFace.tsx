import React, {useMemo} from 'react';
import {StyleSheet} from 'react-native';
import Svg, {Circle, Line, Text as SvgText} from 'react-native-svg';

import {useAppTheme} from '#src/Context/Contexts/ThemeContext';

/** The face is drawn in a square of this many units and scaled to the space it gets. */
const SIZE = 120;
const CENTER = SIZE / 2;
const MARKS = Array.from({length: 12}, (_, hour) => hour);
const NUMERALS = [
  {label: '12', x: CENTER, y: 34},
  {label: '3', x: 86, y: 64.5},
  {label: '6', x: CENTER, y: 94},
  {label: '9', x: 34, y: 64.5},
];

/** The point at a distance from the center of the face, at an angle clockwise from 12. */
const pointAt = (degrees: number, distance: number) => {
  const radians = (degrees * Math.PI) / 180;
  return {x: CENTER + distance * Math.sin(radians), y: CENTER - distance * Math.cos(radians)};
};

interface HandProps {
  degrees: number;
  length: number;
  width: number;
  color: string;
  /** How far the hand sticks out behind the center. */
  tail?: number;
}

/** One line on the face, from near the center outward. */
const Hand = ({degrees, length, width, color, tail = 0}: HandProps) => {
  const from = pointAt(degrees, -tail);
  const to = pointAt(degrees, length);
  return (
    <Line x1={from.x} y1={from.y} x2={to.x} y2={to.y} stroke={color} strokeWidth={width} strokeLinecap={'round'} />
  );
};

interface WallClockFaceProps {
  hours: number;
  minutes: number;
  seconds: number;
  rimColor: string;
  /** How much of its box's width the clock takes. */
  width: `${number}%`;
}

/**
 * An analog wall clock. It is a picture only, so whatever draws it must also say the time as text.
 */
export const WallClockFace = ({hours, minutes, seconds, rimColor, width}: WallClockFaceProps) => {
  const {theme} = useAppTheme();
  const ink = theme.colors.onSurface;
  const styles = useMemo(() => StyleSheet.create({face: {width, aspectRatio: 1}}), [width]);
  return (
    <Svg viewBox={`0 0 ${SIZE} ${SIZE}`} style={styles.face}>
      <Circle cx={CENTER} cy={CENTER} r={56} fill={theme.colors.surface} stroke={rimColor} strokeWidth={6} />
      {MARKS.map(hour => {
        const isQuarter = hour % 3 === 0;
        const from = pointAt(hour * 30, isQuarter ? 44 : 47);
        const to = pointAt(hour * 30, 50);
        return (
          <Line
            key={hour}
            x1={from.x}
            y1={from.y}
            x2={to.x}
            y2={to.y}
            stroke={ink}
            strokeWidth={isQuarter ? 3 : 1.5}
            strokeLinecap={'round'}
          />
        );
      })}
      {NUMERALS.map(({label, x, y}) => (
        <SvgText key={label} x={x} y={y} textAnchor={'middle'} fontSize={13} fontWeight={'600'} fill={ink}>
          {label}
        </SvgText>
      ))}
      <Hand degrees={((hours % 12) + minutes / 60) * 30} length={25} width={5} color={ink} />
      <Hand degrees={(minutes + seconds / 60) * 6} length={38} width={3.5} color={ink} />
      <Hand degrees={seconds * 6} length={42} width={1.5} color={theme.colors.error} tail={9} />
      <Circle cx={CENTER} cy={CENTER} r={3.5} fill={theme.colors.error} />
    </Svg>
  );
};
