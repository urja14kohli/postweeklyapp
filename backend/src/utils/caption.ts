/** Strip em/en dashes from captions — use hyphen instead.
 *  Force all hashtags to lowercase (e.g. #FragranceSet → #fragranceset). */
export function sanitizeCaption(text: string): string {
  return text
    .replace(/\u2014/g, "-")
    .replace(/\u2013/g, "-")
    .replace(/—/g, "-")
    .replace(/–/g, "-")
    .replace(/#\w+/g, (tag) => tag.toLowerCase());
}
