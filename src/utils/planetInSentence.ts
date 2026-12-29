/** "Sun" becomes "the Sun" and "Moon" becomes "the Moon". Other planet names take no article. */
export function planetInSentence(name: string): string {
  return name.replace(/\b(Sun|Moon)\b/g, 'the $1');
}
