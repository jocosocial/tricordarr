import type {PerformerData, PerformerUploadData} from '#src/Structs/ControllerStructs';
import type {PerformerFormValues} from '#src/Types/FormValues';

/** Splits what someone typed as a comma-separated list, dropping blanks and repeats. */
const splitList = (value: string): string[] => [
  ...new Set(
    value
      .split(',')
      .map(entry => entry.trim())
      .filter(entry => entry !== ''),
  ),
];

/** Whether every entry of a comma-separated list is a four-digit year of this century. An empty list is valid. */
export const isYearList = (value: string): boolean => splitList(value).every(entry => /^20\d\d$/.test(entry));

/** What the performer form starts with: the performer's own values, or blanks for a new one. */
export const getPerformerFormValues = (performer?: PerformerData): PerformerFormValues => ({
  name: performer?.header.name ?? '',
  pronouns: performer?.pronouns ?? '',
  organization: performer?.organization ?? '',
  title: performer?.title ?? '',
  bio: performer?.bio ?? '',
  photo: performer?.header.photo ? {filename: performer.header.photo} : {},
  website: performer?.website ?? '',
  facebookURL: performer?.facebookURL ?? '',
  xURL: performer?.xURL ?? '',
  instagramURL: performer?.instagramURL ?? '',
  youtubeURL: performer?.youtubeURL ?? '',
  yearsAttended: performer?.yearsAttended.join(', ') ?? '',
  alternativeNames: performer?.alternativeNames?.join(', ') ?? '',
});

/**
 * The upload for a filled in performer form. Swiftarr replaces every field of the performer with what it is sent, so the
 * values must include the ones the form didn't show, which `getPerformerFormValues` sees to.
 */
export const toPerformerUploadData = (
  values: PerformerFormValues,
  {performer, isOfficialPerformer}: {performer?: PerformerData; isOfficialPerformer: boolean},
): PerformerUploadData => {
  const optional = (value: string) => value.trim() || undefined;
  return {
    performerID: performer?.header.id,
    name: values.name.trim(),
    pronouns: optional(values.pronouns),
    organization: optional(values.organization),
    title: optional(values.title),
    bio: optional(values.bio),
    photo: values.photo,
    website: optional(values.website),
    facebookURL: optional(values.facebookURL),
    xURL: optional(values.xURL),
    instagramURL: optional(values.instagramURL),
    youtubeURL: optional(values.youtubeURL),
    yearsAttended: splitList(values.yearsAttended).map(Number),
    alternativeNames: splitList(values.alternativeNames),
    isOfficialPerformer,
    eventUIDs: performer?.events.map(event => event.uid) ?? [],
  };
};
