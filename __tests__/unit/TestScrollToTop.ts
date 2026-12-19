/**
 * Scroll-to-top requests reach a screen by its route name (optionally only when its params match) or by its route
 * key, and no other screen. They are events between mounted screens, so nothing here touches navigation state.
 */
import {
  isScrollToTopRequestFor,
  requestScrollToTop,
  requestScrollToTopOfRoute,
  type ScrollToTopRequest,
  subscribeScrollToTop,
} from '#src/Libraries/ScrollToTop';

const joinedList = {key: 'lfg-1', name: 'LfgListScreen', params: {endpoint: 'joined'}};
const ownedList = {key: 'lfg-2', name: 'LfgListScreen', params: {endpoint: 'owner'}};
const category = {key: 'cat-1', name: 'ForumCategoryScreen', params: {categoryID: 'abc'}};
const noParams = {key: 'photo-1', name: 'PhotostreamScreen'};

describe('isScrollToTopRequestFor', () => {
  it('matches a screen by route name', () => {
    const request: ScrollToTopRequest = {screens: ['ForumCategoryScreen', 'PhotostreamScreen']};
    expect(isScrollToTopRequestFor(request, category)).toBe(true);
    expect(isScrollToTopRequestFor(request, noParams)).toBe(true);
    expect(isScrollToTopRequestFor(request, joinedList)).toBe(false);
  });

  it('applies a value filter to the route params', () => {
    const request: ScrollToTopRequest = {screens: ['LfgListScreen'], filter: {key: 'endpoint', value: 'joined'}};
    expect(isScrollToTopRequestFor(request, joinedList)).toBe(true);
    expect(isScrollToTopRequestFor(request, ownedList)).toBe(false);
  });

  it('applies an anyOf filter, which wins over value', () => {
    const request: ScrollToTopRequest = {
      screens: ['LfgListScreen'],
      filter: {key: 'endpoint', value: 'owner', anyOf: ['all', 'joined']},
    };
    expect(isScrollToTopRequestFor(request, joinedList)).toBe(true);
    expect(isScrollToTopRequestFor(request, ownedList)).toBe(false);
  });

  it('does not match a filtered request against a route with no params', () => {
    const request: ScrollToTopRequest = {screens: ['PhotostreamScreen'], filter: {key: 'endpoint', value: 'joined'}};
    expect(isScrollToTopRequestFor(request, noParams)).toBe(false);
  });

  it('matches one route by key, whatever its name', () => {
    expect(isScrollToTopRequestFor({routeKey: 'lfg-2'}, ownedList)).toBe(true);
    expect(isScrollToTopRequestFor({routeKey: 'lfg-2'}, joinedList)).toBe(false);
  });
});

describe('requestScrollToTop', () => {
  it('sends the screen names and a trailing filter to every listener', () => {
    const first = jest.fn();
    const second = jest.fn();
    const stopFirst = subscribeScrollToTop(first);
    const stopSecond = subscribeScrollToTop(second);

    const filter = {key: 'endpoint', anyOf: ['all', 'joined']};
    requestScrollToTop('LfgListScreen', 'ForumCategoryScreen', filter);

    const expected = {screens: ['LfgListScreen', 'ForumCategoryScreen'], filter};
    expect(first).toHaveBeenCalledWith(expected);
    expect(second).toHaveBeenCalledWith(expected);
    stopFirst();
    stopSecond();
  });

  it('sends no filter when none is given', () => {
    const listener = jest.fn();
    const stop = subscribeScrollToTop(listener);
    requestScrollToTop('PhotostreamScreen');
    expect(listener).toHaveBeenCalledWith({screens: ['PhotostreamScreen'], filter: undefined});
    stop();
  });

  it('stops reaching a listener that unsubscribed', () => {
    const listener = jest.fn();
    const stop = subscribeScrollToTop(listener);
    stop();
    requestScrollToTop('PhotostreamScreen');
    requestScrollToTopOfRoute('photo-1');
    expect(listener).not.toHaveBeenCalled();
  });

  it('still reaches the other listeners when one unsubscribes while handling a request', () => {
    const later = jest.fn();
    const stopEarly = subscribeScrollToTop(() => stopEarly());
    const stopLater = subscribeScrollToTop(later);
    requestScrollToTopOfRoute('photo-1');
    expect(later).toHaveBeenCalledWith({routeKey: 'photo-1'});
    stopLater();
  });
});
