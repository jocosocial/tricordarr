import React from 'react';

import {AppImage} from '#src/Components/Images/AppImage';
import {useAppImage} from '#src/Context/Contexts/AppImageContext';
import {useTimeZone} from '#src/Hooks/Time/useTimeZone';
import useDateTime from '#src/Libraries/DateTime';
import {wallClockOfInstant} from '#src/Libraries/Time/ShipTime';

// @ts-ignore
import DayImage from '#assets/mainview_day.jpg';
// @ts-ignore
import HappyHourImage from '#assets/mainview_happy.jpg';
// @ts-ignore
import LateShowImage from '#assets/mainview_lateshow.jpg';
// @ts-ignore
import MainShowImage from '#assets/mainview_mainshow.jpg';
// @ts-ignore
import NightImage from '#assets/mainview_night.jpg';
// @ts-ignore
import SunsetImage from '#assets/mainview_sunset.jpg';

/**
 * Display a pretty image in the app based on the time of day.
 */
export const MainImageCardCover = () => {
  // const {userNotificationData} = useUserNotificationData();
  const {fromAsset} = useAppImage();

  const {tzAtTime} = useTimeZone();
  const now = useDateTime('minute');

  // The hour on the ship's clocks, not the device's: a phone left on its home zone would show the wrong time of day.
  const currentHour = wallClockOfInstant(now, tzAtTime(now)).hours;

  // 9PM-5AM (21:00-05:00) Night
  // 6AM-3PM (06:00-15:00) Day
  // 4PM (16:00) Wang Wang Happy Hour
  // 5PM (17:00) Main Show
  // 7PM (19:00) Sunset
  // 9PM (21:00) Night
  let sourceImage = NightImage;
  let viewerIndex = 5;
  if (currentHour >= 6 && currentHour <= 15) {
    sourceImage = DayImage;
    viewerIndex = 0;
  } else if (currentHour === 16) {
    sourceImage = HappyHourImage;
    viewerIndex = 1;
  } else if (currentHour >= 17 && currentHour <= 18) {
    sourceImage = MainShowImage;
    viewerIndex = 2;
  } else if (currentHour >= 19 && currentHour <= 20) {
    sourceImage = SunsetImage;
    viewerIndex = 3;
  } else if (currentHour >= 21 && currentHour <= 23) {
    sourceImage = LateShowImage;
    viewerIndex = 4;
  }

  const viewerImages = React.useMemo(
    () => [
      fromAsset(DayImage, 'mainview_day.jpg'),
      fromAsset(HappyHourImage, 'mainview_happy.jpg'),
      fromAsset(MainShowImage, 'mainview_mainshow.jpg'),
      fromAsset(SunsetImage, 'mainview_sunset.jpg'),
      fromAsset(LateShowImage, 'mainview_lateshow.jpg'),
      fromAsset(NightImage, 'mainview_night.jpg'),
    ],
    [fromAsset],
  );

  return (
    <AppImage
      mode={'cardcover'}
      image={fromAsset(sourceImage, 'current_image.jpg')}
      viewerImages={viewerImages}
      initialViewerIndex={viewerIndex}
    />
  );
};
