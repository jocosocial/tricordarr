import type {Image} from 'react-native-image-crop-picker';

import {
  assertPhotostreamCaptureDateAllowed,
  getImageCaptureDate,
  getPhotostreamCreatedAt,
  parseExifDateTime,
  PHOTOSTREAM_CAPTURE_FUTURE_TOLERANCE_SECONDS,
} from '#src/Libraries/ImageCaptureDate';

const baseImage: Image = {path: '/tmp/x.jpg', size: 1, width: 1, height: 1, mime: 'image/jpeg'};

describe('parseExifDateTime', () => {
  it('parses an EXIF date as local time', () => {
    expect(parseExifDateTime('2026:11:02 13:45:10')).toEqual(new Date(2026, 10, 2, 13, 45, 10));
  });

  it('rejects malformed or missing values', () => {
    expect(parseExifDateTime(undefined)).toBeUndefined();
    expect(parseExifDateTime(null)).toBeUndefined();
    expect(parseExifDateTime('')).toBeUndefined();
    expect(parseExifDateTime('0000:00:00 00:00:00')).toBeUndefined();
    expect(parseExifDateTime('2026:02:31 10:00:00')).toBeUndefined();
    expect(parseExifDateTime('not a date')).toBeUndefined();
  });
});

describe('getImageCaptureDate', () => {
  it('prefers the iOS creationDate', () => {
    const image = {
      ...baseImage,
      creationDate: '1793630000',
      exif: {'{Exif}': {DateTimeOriginal: '2020:01:01 00:00:00'}},
    };
    expect(getImageCaptureDate(image)).toEqual(new Date(1793630000 * 1000));
  });

  it('reads the iOS nested {Exif} dictionary', () => {
    const image = {...baseImage, exif: {'{Exif}': {DateTimeOriginal: '2026:11:02 10:00:00'}}};
    expect(getImageCaptureDate(image)).toEqual(new Date(2026, 10, 2, 10, 0, 0));
  });

  it('reads Android flat EXIF keys, preferring DateTimeDigitized over DateTime', () => {
    const image = {...baseImage, exif: {DateTime: '2026:11:02 12:00:00', DateTimeDigitized: '2026:11:02 11:00:00'}};
    expect(getImageCaptureDate(image)).toEqual(new Date(2026, 10, 2, 11, 0, 0));
    expect(getImageCaptureDate({...baseImage, exif: {DateTime: '2026:11:02 12:00:00'}})).toEqual(
      new Date(2026, 10, 2, 12, 0, 0),
    );
  });

  it('ignores modificationDate', () => {
    expect(getImageCaptureDate({...baseImage, modificationDate: String(Date.now())})).toBeUndefined();
    expect(getImageCaptureDate({...baseImage, exif: {DateTime: null}})).toBeUndefined();
  });
});

describe('assertPhotostreamCaptureDateAllowed', () => {
  const now = new Date(2026, 10, 2, 12, 0, 0);
  const secondsAgo = (s: number) => new Date(now.getTime() - s * 1000);
  const maxAge = 7200;

  it('allows photos up to the maximum age', () => {
    expect(() => assertPhotostreamCaptureDateAllowed(now, maxAge, now)).not.toThrow();
    expect(() => assertPhotostreamCaptureDateAllowed(secondsAgo(maxAge), maxAge, now)).not.toThrow();
  });

  it('rejects photos older than the maximum age', () => {
    expect(() => assertPhotostreamCaptureDateAllowed(secondsAgo(maxAge + 1), maxAge, now)).toThrow(/too old.*2 hours/);
  });

  it('follows the limit it is given', () => {
    expect(() => assertPhotostreamCaptureDateAllowed(secondsAgo(601), 600, now)).toThrow(/too old.*10 minutes/);
    expect(() => assertPhotostreamCaptureDateAllowed(secondsAgo(maxAge + 1), 86400, now)).not.toThrow();
    expect(() => assertPhotostreamCaptureDateAllowed(secondsAgo(86401), 86400, now)).toThrow(/too old.*1 day/);
  });

  it('has no age limit when the maximum is 0', () => {
    expect(() => assertPhotostreamCaptureDateAllowed(secondsAgo(365 * 86400), 0, now)).not.toThrow();
    expect(() => assertPhotostreamCaptureDateAllowed(undefined, 0, now)).toThrow(/without a capture date/);
  });

  it('tolerates small future skew but rejects larger', () => {
    expect(() => assertPhotostreamCaptureDateAllowed(secondsAgo(-60), maxAge, now)).not.toThrow();
    expect(() =>
      assertPhotostreamCaptureDateAllowed(secondsAgo(-PHOTOSTREAM_CAPTURE_FUTURE_TOLERANCE_SECONDS - 1), maxAge, now),
    ).toThrow(/future/);
  });

  it('rejects an unknown capture date', () => {
    expect(() => assertPhotostreamCaptureDateAllowed(undefined, maxAge, now)).toThrow(/Could not determine/);
    expect(() => assertPhotostreamCaptureDateAllowed(new Date(NaN), maxAge, now)).toThrow(/Could not determine/);
  });
});

describe('getPhotostreamCreatedAt', () => {
  const capturedAt = new Date('2026-11-02T12:00:00.000Z');

  it('sends the capture time unchanged when the clock needs no correction', () => {
    expect(getPhotostreamCreatedAt(capturedAt, 0)).toBe('2026-11-02T12:00:00.000Z');
  });

  it('moves the capture time onto the server clock', () => {
    expect(getPhotostreamCreatedAt(capturedAt, 3 * 3600 * 1000)).toBe('2026-11-02T15:00:00.000Z');
    expect(getPhotostreamCreatedAt(capturedAt, -3600 * 1000)).toBe('2026-11-02T11:00:00.000Z');
  });
});
