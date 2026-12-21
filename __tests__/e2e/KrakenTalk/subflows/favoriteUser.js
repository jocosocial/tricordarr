// Makes TWITARR_USER favorite TARGET_USER through the Swiftarr API, so TARGET_USER can later call
// TWITARR_USER's account (KrakenTalk only lets you call someone who has favorited you).
// Read by FavoriteCaller.yaml. Env: SERVER_URL, TWITARR_USER, TWITARR_PASSWORD, TARGET_USER.

/* global http, json, SERVER_URL, TWITARR_USER, TWITARR_PASSWORD, TARGET_USER */

var B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

/** Base64-encodes an ASCII string; the Maestro script engine has no btoa. Arithmetic only, no bit operators. */
function base64(input) {
  var out = '';
  for (var i = 0; i < input.length; i += 3) {
    var a = input.charCodeAt(i);
    var hasB = i + 1 < input.length;
    var hasC = i + 2 < input.length;
    var b = hasB ? input.charCodeAt(i + 1) : 0;
    var c = hasC ? input.charCodeAt(i + 2) : 0;
    out += B64.charAt(Math.floor(a / 4));
    out += B64.charAt((a % 4) * 16 + Math.floor(b / 16));
    out += hasB ? B64.charAt((b % 16) * 4 + Math.floor(c / 64)) : '=';
    out += hasC ? B64.charAt(c % 64) : '=';
  }
  return out;
}

var api = SERVER_URL + '/api/v3';

var login = http.post(api + '/auth/login', {
  headers: {Authorization: 'Basic ' + base64(TWITARR_USER + ':' + TWITARR_PASSWORD)},
  body: '',
});
if (!login.ok) {
  throw new Error('Login as ' + TWITARR_USER + ' failed: ' + login.status + ' ' + login.body);
}
var token = json(login.body).token;

var match = http.get(api + '/users/match/allnames/' + TARGET_USER, {
  headers: {Authorization: 'Bearer ' + token},
});
if (!match.ok) {
  throw new Error('User lookup failed: ' + match.status + ' ' + match.body);
}
var users = json(match.body);
var target = null;
for (var i = 0; i < users.length; i++) {
  if (users[i].username.toLowerCase() === TARGET_USER.toLowerCase()) {
    target = users[i];
  }
}
if (target === null) {
  throw new Error('No user named ' + TARGET_USER);
}

var fav = http.post(api + '/users/' + target.userID + '/favorite', {
  body: '',
  headers: {Authorization: 'Bearer ' + token},
});
// Favoriting twice is harmless; a repeat run must not fail.
if (!fav.ok) {
  throw new Error('Favoriting ' + TARGET_USER + ' failed: ' + fav.status + ' ' + fav.body);
}
