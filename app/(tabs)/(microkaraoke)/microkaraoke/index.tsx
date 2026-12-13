import {Probe} from '#spike/Probe';
export default function Root() {
  return <Probe title='microkaraoke root' links={[
    {label: 'forum-uuid', href: '/forum/11111111-1111-1111-1111-111111111111'},
    {label: 'forum-search', href: '/forum/search'},
    {label: 'forum-with-group', href: '/(microkaraoke)/forum/22222222-2222-2222-2222-222222222222'},
  ]} />;
}
