# Help

Guiding principles for what belongs in the in-app Help system. This file is the single source for Help: what to document, and how to build it.

Help is a map of the screen, not a manual of every gesture. If a user would find the thing by looking at the screen, Help does not need to explain it. Err toward leaving things out: every extra entry dilutes the ones that matter.

Document
--------

* **Explicit controls with icons.** Anything the user can see and tap that is drawn as an icon or icon button: FABs, header buttons, Actions Menu items, toolbar/composer buttons, icon buttons on cards. Icons are ambiguous; Help is where they get a name and a meaning.
* **Menu items.** Each Actions Menu item gets an entry (privileged ones under "Privileged Actions").
* **Non-obvious state.** Badges, colors, or indicators whose meaning is not self-evident (e.g. what a muted/favorited/locked marker means).
* **Behavior that surprises.** Things that would cause confusion or data loss if unexplained, e.g. an action that is irreversible, visible to others, or only appears under certain conditions (owner only, moderator only).
* **A short overview of the screen** so the user knows what they are looking at.

Do Not Document
---------------

* **Incidental gestures with no visible affordance**, such as long-press to copy text, tap-to-open on an obvious link or row, or pull to refresh. Users discover these by habit, and the platform conventions carry them.
* **Standard platform behavior** (scrolling, keyboard, back, text selection).
* **Plain text, labels, and rows** that already say what they do.
* **Every row-level swipe or selection mode**, by default. Document one only if it is the *only* way to reach an important action (see below). The grip that marks a swipeable row is explained once, in the shared "Swipe" topic.
* **Implementation details** or anything that changes frequently enough that the Help will be stale.

Platform Wording
----------------

Help describes the device in the user's hand. Never name the other platform, its maker, or its app store in Help text. Apple's review guideline 2.3.10 rejects apps that mention other mobile platforms, and Help is where this creeps in.

* Text that only applies to one platform is gated with `isIOS` / `isAndroid` from `src/Libraries/Platform/Detection.ts`, so each platform sees only its own instructions. Do not show an "iOS" chapter and an "Android" chapter side by side.
* Write gated text without the platform name: "An incoming call rings with Answer and Decline buttons", not "On Android an incoming call rings...". Title a gated chapter by its subject ("Device Settings"), not by the platform.
* Do not explain what the other platform lacks ("This is not available on Android"). Leave the sentence out there.
* When asking the user to change a system setting, say what to change and why Twitarr needs it on the ship's network. Do not editorialize about the platform feature or its vendor (guideline 2.4.4).

Judgment Calls
--------------

When a gesture is the **only** way to do something that matters (e.g. swipe-to-delete with no menu equivalent), document it, ideally once in a shared topic rather than per screen. If the same action is also reachable from a visible button or menu item, document the visible one and skip the gesture.

**Never say which way to swipe.** Users can reverse it with Reverse Swipe Orientation. Say "swipe a user to remove them", not "swipe left".

A quick test before adding an entry:

1. Is there a visible icon or menu item for it? If yes, document it.
2. If not, would a reasonable user never find it *and* miss something important? If yes, document it.
3. Otherwise, leave it out.

Review Note
-----------

When reviewing a change, do not request Help entries for incidental gestures. Missing Help for a new icon button, FAB, or menu item is a valid review finding; missing Help for a long press on text is not.

Mechanics
---------

* A chapter is a `HelpChapterTitleView`, which draws the same outlined box as Settings (see [Row Groups](row-groups.md)).
  Put its topics inside it as children. A topic outside a chapter has no box.
* Text is a `HelpTopicView`. A row that opens another Help screen is a `NavigationListItem` with an `icon`.
* A button that appears on many screens, such as Share, has one shared help entry. Reuse it from
  `src/Components/Views/Help/Common`.
* Link new screens in `HelpManualScreen.tsx`.
* A screen named `...HelpScreen` is part of `HelpScreenComponents` already (it is derived from the route table); a help-like screen with another name goes in the list in `CommonStackComponents.ts`.
* "Actions" lists the screen's icon buttons and menu items (exclude Back).
* Privileged actions go under "Privileged Actions".
* FABs:
  * List them before Actions, in a "Floating Action Button" chapter.
  * `BaseFAB` gets a matching `HelpFABView` and HelpTopicView(s).
  * `BaseFABGroup` gets one `HelpFABView` for the group button. Its individual actions are NOT drawn as FABs in Help.
    List each one like an Actions entry: a `HelpTopicView` with the action's `title` and `icon`. Every action has an
    icon, like the other actions do.
  * A privileged FAB or FAB group is not part of the "Floating Action Button" chapter. Its actions are listed under
    "Privileged Actions" as `HelpTopicView`s with their icons, with no `HelpFABView`.
* Swipe / selection behavior: document only when it is the sole path to an important action (see Judgment Calls).
* `ScrollingContentView`: `isStack={true}`, `overScroll={true}`.
* Screen wrapping passes the help screen to `PreRegistrationScreen(helpScreen)`; see [Screens](screens.md#checkpoints).
