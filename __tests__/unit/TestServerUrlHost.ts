import {serverUrlHost, wrappableServerUrlHost} from '#src/Libraries/ServerUrl';

const parts = (url: string) => wrappableServerUrlHost(url).split('\u200B');

describe('wrappable server host', () => {
  it('can wrap after each dot', () => {
    expect(parts('https://twitarr-test.apps.harbor.example.com')).toEqual([
      'twitarr-test.',
      'apps.',
      'harbor.',
      'example.',
      'com',
    ]);
  });

  it('reads the same as the plain host', () => {
    const url = 'https://twitarr-test.apps.harbor.example.com:8081';
    expect(parts(url).join('')).toBe(serverUrlHost(url));
  });

  it('leaves a host with nowhere to wrap alone', () => {
    expect(wrappableServerUrlHost('http://localhost:8081')).toBe('localhost:8081');
  });
});
