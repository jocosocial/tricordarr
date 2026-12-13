import {Probe} from '#spike/Probe';

/** Shared route: stand-in for ForumThreadScreen. */
export default function ForumThread() {
  return <Probe title='Forum thread [forumID]' links={[{label: 'forum-search', href: '/forum/search'}]} />;
}
