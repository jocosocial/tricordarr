import React, {useEffect, useState} from 'react';
import DeviceInfo from 'react-native-device-info';

import {DataFieldListItem} from '#src/Components/Lists/Items/DataFieldListItem';
import {RowGroup} from '#src/Components/Lists/RowGroup';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {useSnackbar} from '#src/Context/Contexts/SnackbarContext';
import {isAndroid} from '#src/Libraries/Platform/Detection';

import NativeAudioEngineModule from '#specs/NativeAudioEngine';

export const AboutSettingsScreen = () => {
  const [apiLevel, setApiLevel] = useState<number>();
  const [manufacturer, setManufacturer] = useState('');
  const [pressCount, setPressCount] = useState(0);
  const {setSnackbarPayload} = useSnackbar();

  const handleBuildPress = () => {
    // Needs to be separate var because the state hasn't updated in time.
    const newPressCount = pressCount + 1;
    setPressCount(newPressCount);
    if (newPressCount % 5 === 0) {
      setSnackbarPayload({
        message:
          'Well look at you being all sneaky. Right idea but wrong component. The developer toggle is hidden elsewhere. Good hunting!',
        messageType: 'secret',
      });
    }
  };

  useEffect(() => {
    void DeviceInfo.getApiLevel().then(value => {
      setApiLevel(value);
    });
    void DeviceInfo.getManufacturer().then(value => {
      setManufacturer(value);
    });
  }, []);

  return (
    <AppView>
      <ScrollingContentView isStack={true}>
        <RowGroup title={'This App'}>
          <DataFieldListItem inline={true} title={'App Name'} description={DeviceInfo.getApplicationName()} />
          <DataFieldListItem
            inline={true}
            title={'App Version'}
            description={DeviceInfo.getVersion()}
            onPress={handleBuildPress}
          />
          <DataFieldListItem
            inline={true}
            title={'Build'}
            description={DeviceInfo.getBuildNumber()}
            onPress={handleBuildPress}
          />
          <DataFieldListItem
            inline={true}
            title={'Audio Engine Enabled'}
            description={NativeAudioEngineModule ? 'Yes' : 'No'}
          />
        </RowGroup>
        <RowGroup title={'Your Device'}>
          <DataFieldListItem inline={true} title={'System Version'} description={DeviceInfo.getSystemVersion()} />
          {isAndroid && <DataFieldListItem inline={true} title={'API Level'} description={apiLevel?.toString()} />}
          <DataFieldListItem inline={true} title={'Device ID'} description={DeviceInfo.getDeviceId()} />
          <DataFieldListItem inline={true} title={'Manufacturer'} description={manufacturer} />
        </RowGroup>
      </ScrollingContentView>
    </AppView>
  );
};
