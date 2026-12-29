import {completeServerUrl, isCleartextPermitted, parseServerUrl} from '#src/Libraries/ServerUrl';
import {ServerURLValidation} from '#src/Libraries/ValidationSchema';

describe('typed server address', () => {
  it('gets https when it has no scheme', () => {
    expect(completeServerUrl('beta.twitarr.com')).toBe('https://beta.twitarr.com');
    expect(completeServerUrl('localhost:3050')).toBe('https://localhost:3050');
  });

  it('keeps a typed scheme', () => {
    expect(completeServerUrl('http://10.0.2.2:3050')).toBe('http://10.0.2.2:3050');
    expect(completeServerUrl('HTTPS://Beta.Twitarr.com')).toBe('HTTPS://Beta.Twitarr.com');
  });

  it('loses stray spaces', () => {
    expect(completeServerUrl('  beta. twitarr.com \n')).toBe('https://beta.twitarr.com');
    expect(completeServerUrl('   ')).toBe('');
  });

  it.each(['beta.twitarr.com', ' Beta.Twitarr.com/ ', 'https://joco.local:3050', 'localhost:3050', '[::1]:3050'])(
    'accepts %p',
    value => {
      expect(ServerURLValidation.isValidSync(value)).toBe(true);
    },
  );

  it.each(['', 'beta', 'beta,twitarr.com', 'https:/beta.twitarr.com', 'ftp://beta.twitarr.com', 'me@twitarr.com'])(
    'rejects %p',
    value => {
      expect(ServerURLValidation.isValidSync(value)).toBe(false);
    },
  );
});

describe('plain http', () => {
  const allowed = (url: string, build: {isIOS: boolean; isDev: boolean}) =>
    isCleartextPermitted(parseServerUrl(url)!.host, build);

  it('is for debug builds only on Android', () => {
    expect(allowed('http://app.twitarr.com', {isIOS: false, isDev: true})).toBe(true);
    expect(allowed('http://10.0.2.2:3050', {isIOS: false, isDev: false})).toBe(false);
  });

  it('is for local addresses only on iOS', () => {
    for (const isDev of [true, false]) {
      expect(allowed('http://127.0.0.1:3050', {isIOS: true, isDev})).toBe(true);
      expect(allowed('http://joco.local', {isIOS: true, isDev})).toBe(true);
      expect(allowed('http://app.twitarr.com', {isIOS: true, isDev})).toBe(false);
    }
  });
});
