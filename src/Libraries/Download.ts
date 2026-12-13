import * as mime from 'react-native-mime-types';

/**
 * Payload for the download bottom sheet. Contents are UTF-8 text;
 * the mime type selects the file extension when saving or sharing.
 */
export interface DownloadSheetContent {
  /** Sheet title. Defaults to "Download". */
  title?: string;
  /** Filename without extension; SAF/createFile and share add it from the mime type. Required in 'file' mode. */
  baseName?: string;
  mimeType: string;
  contents: string;
  /**
   * 'file' (default): offers Save to Folder and shares as a file attachment.
   * 'text': no save option; shares as a plain-text message instead of a file.
   * Use 'text' for content too small/ephemeral to be worth a file, e.g. a single log line.
   */
  mode?: 'file' | 'text';
}

/**
 * File extension (no leading dot) for a download mime type.
 *
 * text/vcard is overridden to vcf: mime-db's IANA-registered extension is
 * "vcard", but "vcf" is the extension every contacts app actually expects.
 */
export const getDownloadFileExtension = (mimeType: string): string => {
  if (mimeType === 'text/vcard') {
    return 'vcf';
  }
  return mime.extension(mimeType) || 'txt';
};

/** Longest base file name `sanitizeDownloadBaseName` allows, in characters. */
const MAX_DOWNLOAD_BASE_NAME_LENGTH = 100;

/** Characters file systems reserve, which can't appear in a file name. */
const RESERVED_FILE_NAME_CHARACTERS = '\\/:*?"<>|';

/**
 * Makes text safe to use as the base of a file name. Path separators, control characters and the characters file
 * systems reserve become underscores, leading dots and spaces are dropped so the name can't be hidden or point at a
 * parent folder, and the length is capped. Falls back to "download" when nothing is left.
 *
 * @param baseName Filename without extension, often built from a title that someone else wrote.
 */
export const sanitizeDownloadBaseName = (baseName?: string): string => {
  const replaced = Array.from(baseName ?? '')
    .map(character => {
      const code = character.charCodeAt(0);
      return code < 32 || code === 127 || RESERVED_FILE_NAME_CHARACTERS.includes(character) ? '_' : character;
    })
    .join('');
  const cleaned = replaced
    .replace(/^[.\s]+/, '')
    .slice(0, MAX_DOWNLOAD_BASE_NAME_LENGTH)
    .trim();
  return cleaned || 'download';
};

/**
 * Filename with extension for sharing, e.g. `event_feedback_reports.csv`. The base name is sanitized.
 */
export const getDownloadFileName = (content: DownloadSheetContent): string => {
  return `${sanitizeDownloadBaseName(content.baseName)}.${getDownloadFileExtension(content.mimeType)}`;
};

/**
 * A file name that is not already taken, numbered the way Files does it: `report.html` becomes `report 2.html`, then
 * `report 3.html`. A name that is free is returned unchanged.
 *
 * @param fileName Filename with extension.
 * @param taken Names already in the destination folder.
 */
export const getAvailableFileName = (fileName: string, taken: ReadonlySet<string>): string => {
  // Folders on iOS ignore case, so "Report.html" and "report.html" are the same file.
  const takenLowerCase = new Set([...taken].map(name => name.toLowerCase()));
  const isTaken = (name: string) => takenLowerCase.has(name.toLowerCase());
  if (!isTaken(fileName)) {
    return fileName;
  }
  const dot = fileName.lastIndexOf('.');
  const base = dot > 0 ? fileName.slice(0, dot) : fileName;
  const extension = dot > 0 ? fileName.slice(dot) : '';
  let count = 2;
  while (isTaken(`${base} ${count}${extension}`)) {
    count += 1;
  }
  return `${base} ${count}${extension}`;
};

/**
 * User-facing title for the download sheet.
 */
export const getDownloadSheetTitle = (content?: DownloadSheetContent): string => {
  return content?.title ?? 'Download';
};
