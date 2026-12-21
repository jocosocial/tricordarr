const mockDebug = jest.fn();
jest.mock('#src/Libraries/Logger', () => ({
  createLogger: () => ({debug: (...args: unknown[]) => mockDebug(...args), error: jest.fn(), info: jest.fn()}),
}));

import {fetchSchedIcs, fetchSchedSessions, fetchSchedVenues, SchedClientError} from '#src/Libraries/Admin/SchedClient';

const BASE = 'https://example.sched.com';
const KEY = 'super-secret-key';

const mockFetch = jest.fn();

beforeEach(() => {
  mockFetch.mockReset();
  mockDebug.mockReset();
  global.fetch = mockFetch as unknown as typeof fetch;
});

const respond = (body: string, status = 200) => mockFetch.mockResolvedValue(new Response(body, {status}));

/** Runs a failing call and returns the SchedClientError it threw. */
const failure = async (call: () => Promise<unknown>): Promise<SchedClientError> => {
  try {
    await call();
  } catch (error) {
    expect(error).toBeInstanceOf(SchedClientError);
    return error as SchedClientError;
  }
  throw new Error('expected the call to fail');
};

describe('fetchSchedSessions', () => {
  it('requests the session export with the key and format, and returns the sessions', async () => {
    respond('[{"id":"a"},{"id":"b"}]');
    await expect(fetchSchedSessions({baseUrl: BASE, apiKey: KEY})).resolves.toEqual([{id: 'a'}, {id: 'b'}]);
    const requested = new URL(mockFetch.mock.calls[0][0]);
    expect(requested.origin + requested.pathname).toBe(`${BASE}/api/session/export`);
    expect(requested.searchParams.get('api_key')).toBe(KEY);
    expect(requested.searchParams.get('format')).toBe('json');
  });

  it('tolerates a trailing slash on the base URL and spaces around the key', async () => {
    respond('[]');
    await fetchSchedSessions({baseUrl: `${BASE}/`, apiKey: `  ${KEY}  `});
    const requested = new URL(mockFetch.mock.calls[0][0]);
    expect(requested.pathname).toBe('/api/session/export');
    expect(requested.searchParams.get('api_key')).toBe(KEY);
  });

  it('reports a Sched ERR body as an error', async () => {
    respond('ERR: Invalid API key');
    const error = await failure(() => fetchSchedSessions({baseUrl: BASE, apiKey: KEY}));
    expect(error.message).toContain('ERR: Invalid API key');
  });

  it('rejects a response that is not a list of sessions', async () => {
    respond('{"id":"a"}');
    await expect(fetchSchedSessions({baseUrl: BASE, apiKey: KEY})).rejects.toBeInstanceOf(SchedClientError);
    respond('<html>blocked</html>');
    await expect(fetchSchedSessions({baseUrl: BASE, apiKey: KEY})).rejects.toBeInstanceOf(SchedClientError);
  });

  it('reports an HTTP failure without the URL or key', async () => {
    respond('Forbidden', 403);
    const error = await failure(() => fetchSchedSessions({baseUrl: BASE, apiKey: KEY}));
    expect(error.message).toContain('403');
    expect(error.message).not.toContain(KEY);
    expect(error.message).not.toContain('example.sched.com');
  });

  it('reports a network failure without the URL or key', async () => {
    mockFetch.mockRejectedValue(new Error(`Network request failed: ${BASE}/api/session/export?api_key=${KEY}`));
    const error = await failure(() => fetchSchedSessions({baseUrl: BASE, apiKey: KEY}));
    expect(error.message).not.toContain(KEY);
    expect(error.message).not.toContain('example.sched.com');
  });

  it('refuses a missing key or a bad base URL without making a request', async () => {
    await failure(() => fetchSchedSessions({baseUrl: BASE, apiKey: '   '}));
    await failure(() => fetchSchedSessions({baseUrl: '', apiKey: KEY}));
    await failure(() => fetchSchedSessions({baseUrl: 'not a url', apiKey: KEY}));
    await failure(() => fetchSchedSessions({baseUrl: 'ftp://example.sched.com', apiKey: KEY}));
    expect(mockFetch).not.toHaveBeenCalled();
  });
});

describe('fetchSchedIcs', () => {
  it('requests all.ics and returns the calendar text', async () => {
    respond('BEGIN:VCALENDAR\nEND:VCALENDAR');
    await expect(fetchSchedIcs({baseUrl: BASE})).resolves.toContain('BEGIN:VCALENDAR');
    expect(mockFetch.mock.calls[0][0]).toBe(`${BASE}/all.ics`);
  });

  it('rejects a response that is not a calendar', async () => {
    respond('<html>login</html>');
    await expect(fetchSchedIcs({baseUrl: BASE})).rejects.toBeInstanceOf(SchedClientError);
  });

  it('reports an HTTP failure and refuses a bad base URL', async () => {
    respond('nope', 500);
    const error = await failure(() => fetchSchedIcs({baseUrl: BASE}));
    expect(error.message).toContain('500');
    mockFetch.mockClear();
    await failure(() => fetchSchedIcs({baseUrl: ''}));
    expect(mockFetch).not.toHaveBeenCalled();
  });
});

describe('debug logging', () => {
  const logged = () => mockDebug.mock.calls.map(call => call.join(' ')).join('\n');

  it('logs the ICS request URL and the failing response', async () => {
    mockFetch.mockResolvedValue(new Response('Forbidden by filter', {status: 403, statusText: 'Forbidden'}));
    await failure(() => fetchSchedIcs({baseUrl: BASE}));
    expect(logged()).toContain(`GET ${BASE}/all.ics`);
    expect(logged()).toContain('403 Forbidden');
    expect(logged()).toContain('Forbidden by filter');
  });

  it('logs the session request with the API key redacted, including from an error body that echoes it', async () => {
    mockFetch.mockResolvedValue(new Response(`bad key ${KEY}`, {status: 403}));
    await failure(() => fetchSchedSessions({baseUrl: BASE, apiKey: KEY}));
    expect(logged()).toContain('/api/session/export?api_key=REDACTED');
    expect(logged()).not.toContain(KEY);
  });

  it('redacts the key from a network failure message', async () => {
    mockFetch.mockRejectedValue(new Error(`Network request failed: ${BASE}/api/session/export?api_key=${KEY}`));
    await failure(() => fetchSchedSessions({baseUrl: BASE, apiKey: KEY}));
    expect(logged()).not.toContain(KEY);
  });
});

describe('fetchSchedVenues', () => {
  it('requests the venue list with the key and format, and returns the venues', async () => {
    respond('[{"id":"1","name":"Atrium","address":"Deck 1, Midship"}]');
    await expect(fetchSchedVenues({baseUrl: BASE, apiKey: KEY})).resolves.toEqual([
      {id: '1', name: 'Atrium', address: 'Deck 1, Midship'},
    ]);
    const requested = new URL(mockFetch.mock.calls[0][0]);
    expect(requested.origin + requested.pathname).toBe(`${BASE}/api/venue/list`);
    expect(requested.searchParams.get('api_key')).toBe(KEY);
    expect(requested.searchParams.get('format')).toBe('json');
  });

  it('reports a Sched ERR body as an error', async () => {
    respond('ERR: Invalid API key');
    const error = await failure(() => fetchSchedVenues({baseUrl: BASE, apiKey: KEY}));
    expect(error.message).toContain('ERR: Invalid API key');
  });

  it('rejects an empty list or a response that is not a list', async () => {
    respond('[]');
    await expect(fetchSchedVenues({baseUrl: BASE, apiKey: KEY})).rejects.toBeInstanceOf(SchedClientError);
    respond('{"id":"1"}');
    await expect(fetchSchedVenues({baseUrl: BASE, apiKey: KEY})).rejects.toBeInstanceOf(SchedClientError);
  });

  it('never puts the key in an error message', async () => {
    respond('nope', 500);
    const error = await failure(() => fetchSchedVenues({baseUrl: BASE, apiKey: KEY}));
    expect(error.message).not.toContain(KEY);
  });
});
