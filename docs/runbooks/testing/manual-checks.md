# Manual Checks

Things to try by hand before a release, because no automated test covers them. When you automate one, remove it here.

## Account
### Registration
- Forgot password
- Forgot username

### Self Profile
- Edit
- Upload Photo
- delete photo
- change photo
- profile link to forums
- profile link to forum posts for moderators

### Manage
- change username
- change password
- logout all

## Drawer
- directory search

### User Profile
- view
- favorite / unfavorite
- create private note
- edit private note
- delete private note
- block / unblock
- mute / unmute
- report
- start seamail with user

### Navigation
- board games
- karaoke
- lighter
- themes
  - view theme
- deck map
  - change decks
- time zone check
- FAQ
- Code of Conduct
- About Twitarr
- About Tricordarr
- Web UI

## Today Screen
- Account Management (see actions above)
- Theme card view theme
- Announcement
- Next event if present
  - tap opens event

## Settings
- search: a result opens its page, scrolled to the setting, whose row is outlined for a moment
  - on a tablet, also when that page is already open beside the list
- Your account (same as above)
- server url
  - healthcheck
  - change signs you out
- change push notifications
  - enable / disable all
- background worker
  - enable / disable
  - start/stop (Android)
  - keep running after the cruise (Android)
  - notify when not active
  - change healthcheck interval (iOS)
- polling
  - enable / disable
  - change poll interval

## Forums
- Mentioned notification opens the mentions page and clears the unread

## Schedule
- favorite event (should also update UND)
- unfavorite event (should also update UND)

## Outbox (offline Seamail, LFG and private event creation)
- Create a Seamail and an LFG while unreachable: each offers Queue to Send / Save as Draft, is listed under Drafts & Pending with the right label, reopens prefilled from Edit (the Seamail with its message), and sends on recovery
- A Seamail queued while posting as moderator or TwitarrTeam arrives as that user
- Save a private event while the server hangs (not yet marked disrupted): after the timeout the prompt offers only Queue to Send and Keep Editing
- Save as Draft: listed under Drafts, no badge, not sent after the server returns until Send Now
- Edit a draft or a never-attempted queued event: the form reopens prefilled, and saving replaces the item
- An event whose last send got no answer has Edit disabled and is sent once when the server returns
- Kill and relaunch the app with something queued: it is still listed and still sends
- Queued events show "Not Sent" on the Schedule day list and the Day Planner; drafts do not
- Sign out with something queued: it is gone after signing back in
- Swipe actions on Drafts & Pending: Send Now, Edit and Discard on unsent events; Discard on reply drafts (the composer in that thread opens empty afterwards)
- Tablet: the yellow count shows on the Schedule row of the drawer and rail
- The gear in the Drafts & Pending header opens Query Client settings; both list sections always show, with an empty message when they have nothing
- Queue When Offline (Settings > Query Client) off: saving while unreachable fails with the usual error and no prompt
- Turning Queue When Offline off with items waiting asks first, then discards them and keeps drafts; the badge and Not Sent cards go away

## LFG
- favorite / unfavorite
- Favorites filter on the Joined and Owned lists returns the starred set
- unfavoriting with the Favorites filter active removes the row from the list
- favorite is unavailable while muted, and mute is unavailable while favorited

## Seamail
- favorite / unfavorite a conversation via the list swipe
- Favorites filter returns the starred set

## Socket Events
- new announcement generates notification
  - tapping notification opens home screen with announcement

## Text size
- Settings > Appearance > Text Size: dragging the slider resizes the preview live; the app changes on release
- Default follows the device text size; 100% overrides a large device text size
- At 150% and 200%: tab bar and header keep their height, chips and badges stop at 130%, nothing is clipped on the
  Today, schedule, Day Planner, Seamail, forum thread and form screens, phone and tablet, both orientations
- Settings > Developers > Text Gallery lists every Paper variant with its expected and measured size

## Chat scenarios
Run these on iOS and Android, and once on a tablet, after changing `ChatList` or upgrading FlashList.

- A long chat you have read opens at the end, with no flash of older posts. Scrolling up loads two older pages without a jump
- The same with a page size of 5. Loading older posts doesn't jump to the end
- A chat with unread posts across a page boundary opens at the "New" divider. The scroll buttons go to both ends, and
  sending a post clears the divider
- A chat with two messages and an empty chat both show, and sending works
- A post from someone else scrolls into view when you are at the end, and doesn't when you have scrolled up
- Opening and closing the keyboard at the end keeps the last post above the composer
- A long thread full of images opens at the first unread post and scrolls both ways without blanks or jumps
- A link to one post opens at that post, and you can scroll back to the first

## Notification scenarios
Run these on a real phone after changing the background connection. On iOS, use a Wi-Fi network from the server's list.

- A message arrives with the app open, in the background, swiped away, and after a restart
- Android: also in Doze, and with battery optimization on and off
- Turning airplane mode on and off reconnects
- Signing out everywhere from another device stops notifications for that account
- Tapping a notification opens the right screen, including one for another account and one with the app closed
- Android: Mark as Read works without opening the app
- A call rings with the app closed. Declining works, and it stops ringing when answered on another device
