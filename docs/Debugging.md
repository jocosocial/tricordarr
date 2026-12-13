Debugging
=========

## Development build on physical device

```sh
npx expo run:android --device Pixel_8 # or without a device name to get a list
```

Pass the model name from `adb devices -l` (`model:Pixel_8`), not the wireless-debugging serial. To run `adb`
commands against the device, use its serial: `adb -s adb-yadayada-abc123._adb-tls-connect._tcp <command>`.

## Logs

```sh
adb logcat | grep ReactNativeJS
```
