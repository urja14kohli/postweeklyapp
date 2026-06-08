/** Strip em/en dashes from captions — use hyphen instead. */
export function sanitizeCaption(text: string): string {
  return text
    .replace(/\u2014/g, "-")
    .replace(/\u2013/g, "-")
    .replace(/—/g, "-")
    .replace(/–/g, "-");
}
