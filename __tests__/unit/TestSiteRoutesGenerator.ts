import {findRoutes} from '#scripts/generate-site-routes';

const pathsOf = (src: string) => findRoutes(src, 'SiteTest.swift').routes.map(route => route.path);

describe('site routes generator', () => {
  it('reads literal and parameter segments, and stops at the handler', () => {
    const src = `
      let openRoutes = getOpenRoutes(app)
      openRoutes.get("forums", categoryIDParam, "edit", use: handler).destination("somewhere")
    `;
    expect(pathsOf(src)).toEqual(['/forums/:categoryID/edit']);
  });

  it('prefixes the path given to the route builder, however many segments it has', () => {
    const src = `
      let routes = getPrivateRoutes(app, minAccess: .twitarrteam, path: "admin", "dailyreport")
      routes.get(use: list)
      routes.get(dailyReportParam, "print", use: export)
    `;
    expect(pathsOf(src)).toEqual(['/admin/dailyreport', '/admin/dailyreport/:dailyReport/print']);
  });

  it('reads a builder call that spans lines', () => {
    const src = `
      let teamRoutes = getPrivateRoutes(
        app,
        feature: .communitySupport,
        path: "communitysupport"
      )
      teamRoutes.get("log", use: log)
    `;
    expect(pathsOf(src)).toEqual(['/communitysupport/log']);
  });

  it('adds .grouped segments and ignores middleware', () => {
    const src = `
      let routes = getGlobalRoutes(app).grouped("lfg")
        .grouped(DisabledSiteSectionMiddleware(feature: .friendlyfez))
      routes.get("", use: root)
      routes.get(fezIDParam, use: single)
    `;
    expect(pathsOf(src)).toEqual(['/lfg', '/lfg/:fezID']);
  });

  it('reads a route with no segments as its builder path, and the root as /', () => {
    const src = `
      let openRoutes = getOpenRoutes(app)
      openRoutes.get(use: root)
    `;
    expect(pathsOf(src)).toEqual(['/']);
  });

  it('reads GET routes registered with on, and skips the other methods', () => {
    const src = `
      let routes = getPrivateRoutes(app)
      routes.on(.GET, "photos", use: list)
      routes.on(.POST, "photos", body: .collect(maxSize: 1), use: create)
      routes.post("photos", use: create)
      routes.delete("photos", photoIDParam, use: remove)
      routes.webSocket("seamail", fezIDParam, "socket", onUpgrade: upgrade)
    `;
    expect(pathsOf(src)).toEqual(['/photos']);
  });

  it('reads a route with a trailing closure instead of a handler', () => {
    const src = `
      let routes = getPrivateRoutes(app, path: "communitysupport")
      routes.get("seamail") { req -> Response in req.redirect(to: "/seamail") }
    `;
    expect(pathsOf(src)).toEqual(['/communitysupport/seamail']);
  });

  it('reads a builder made from app.grouped with middleware only', () => {
    const src = `
      let calendaringRoute = app.grouped([
        CalendarSessionFixerMiddleware(),
        app.sessions.middleware,
      ])
      calendaringRoute.get("dayplanner", usernameParam, "jocoDayPlanner.ics", use: download)
    `;
    expect(pathsOf(src)).toEqual(['/dayplanner/:username/jocoDayPlanner.ics']);
  });

  it('ignores .get calls that are not on a route builder', () => {
    const src = `
      let openRoutes = getOpenRoutes(app)
      let name = req.parameters.get("name")
      openRoutes.get("about", use: about)
    `;
    expect(pathsOf(src)).toEqual(['/about']);
  });

  it('reports a segment it does not understand instead of guessing', () => {
    const src = `
      let routes = getOpenRoutes(app)
      routes.get("a", someVariable, use: handler)
    `;
    expect(findRoutes(src, 'SiteTest.swift').errors).toEqual([
      'SiteTest.swift:3: unrecognised route segment "someVariable"',
    ]);
  });
});
