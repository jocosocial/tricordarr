# Every Drawer Destination Is a Tab

Each place in the drawer, such as Settings, is a hidden tab with its own history. This is the same on phones and
tablets.

**Instead of pushing onto the current tab.** The same screen could then be open in several places, and the drawer
couldn't show where you are.

**Instead of one shared "More" tab.** We built that for tablets only. Where you were then depended on the size of the
window, so rotating or resizing needed special handling. With one tab each, rotating changes nothing.

**Back always ends at Today.** It retraces the tabs you visited since you were last there, and Back from Today leaves the
app. With plain tab history, Back from Today could return to an event opened from a notification long before.

The cost is memory, since each visited destination stays mounted. We haven't measured it.

How it works is in [Tabs and Back](../architecture/interface/tabs-and-back.md).
