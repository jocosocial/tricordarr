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

/**
 * Filename with extension for sharing, e.g. `event_feedback_reports.csv`.
 */
export const getDownloadFileName = (content: DownloadSheetContent): string => {
  return `${content.baseName}.${getDownloadFileExtension(content.mimeType)}`;
};

/**
 * A file name that is not already taken, numbered the way Files does it: `report.html` becomes `report 2.html`, then
 * `report 3.html`. A name that is free is returned unchanged.
 *
 * @param fileName Filename with extension.
 * @param taken Names already in the destination folder.
 */
export const getAvailableFileName = (fileName: string, taken: ReadonlySet<string>): string => {
  if (!taken.has(fileName)) {
    return fileName;
  }
  const dot = fileName.lastIndexOf('.');
  const base = dot > 0 ? fileName.slice(0, dot) : fileName;
  const extension = dot > 0 ? fileName.slice(dot) : '';
  let count = 2;
  while (taken.has(`${base} ${count}${extension}`)) {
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
