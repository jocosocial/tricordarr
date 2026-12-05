/**
 * Pins the process time zone to UTC so tests do not depend on the machine they run on. Tests that
 * care about a zone pass it explicitly (moment-timezone IDs, injected tz functions).
 */
module.exports = async () => {
  process.env.TZ = 'UTC';
};
