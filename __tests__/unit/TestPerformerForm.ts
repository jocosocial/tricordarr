import {getPerformerFormValues, isYearList, toPerformerUploadData} from '#src/Libraries/Performer/PerformerForm';
import type {EventData, PerformerData} from '#src/Structs/ControllerStructs';

const performer: PerformerData = {
  header: {id: 'p1', name: 'Jonathan Coulton', photo: 'photo.jpg', isOfficialPerformer: true},
  pronouns: 'he/him',
  bio: 'Sings.',
  organization: 'Org',
  title: 'Title',
  website: 'https://example.com',
  facebookURL: 'https://example.com/f',
  xURL: 'https://example.com/x',
  instagramURL: 'https://example.com/i',
  youtubeURL: 'https://example.com/y',
  yearsAttended: [2011, 2012],
  alternativeNames: ['JoCo', 'John Coulton'],
  scrapedEventRefs: [],
  events: [{eventID: 'e1', uid: 'uid1'} as EventData],
};

describe('toPerformerUploadData', () => {
  it('sends back every field of an unchanged performer, since Swiftarr replaces them all', () => {
    expect(toPerformerUploadData(getPerformerFormValues(performer), {performer, isOfficialPerformer: true})).toEqual({
      performerID: 'p1',
      name: 'Jonathan Coulton',
      photo: {filename: 'photo.jpg'},
      isOfficialPerformer: true,
      pronouns: 'he/him',
      bio: 'Sings.',
      organization: 'Org',
      title: 'Title',
      website: 'https://example.com',
      facebookURL: 'https://example.com/f',
      xURL: 'https://example.com/x',
      instagramURL: 'https://example.com/i',
      youtubeURL: 'https://example.com/y',
      yearsAttended: [2011, 2012],
      alternativeNames: ['JoCo', 'John Coulton'],
      eventUIDs: ['uid1'],
    });
  });

  it('drops blank fields, so clearing one clears it on the server', () => {
    const data = toPerformerUploadData(
      {...getPerformerFormValues(performer), name: ' JoCo ', bio: '  ', website: '', photo: {}},
      {performer, isOfficialPerformer: true},
    );
    expect(data.name).toBe('JoCo');
    expect(data.bio).toBeUndefined();
    expect(data.website).toBeUndefined();
    expect(data.photo).toEqual({});
  });

  it('reads the lists however they are spaced, without blanks or repeats', () => {
    const data = toPerformerUploadData(
      {...getPerformerFormValues(), name: 'A', yearsAttended: '2026,2025 , 2026,', alternativeNames: ' Al B,, Cy '},
      {isOfficialPerformer: true},
    );
    expect(data.performerID).toBeUndefined();
    expect(data.yearsAttended).toEqual([2026, 2025]);
    expect(data.alternativeNames).toEqual(['Al B', 'Cy']);
  });
});

describe('isYearList', () => {
  it.each(['', '2026', '2011, 2012,', ' 2026 '])('accepts %p', value => expect(isYearList(value)).toBe(true));
  it.each(['26', '2026 2027', 'soon', '1999', '20266'])('rejects %p', value => expect(isYearList(value)).toBe(false));
});
