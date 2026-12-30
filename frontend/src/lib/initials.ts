/** A person's initials: the first letters of the first and last words of their display name, or of their email. */
export function initials(name: string | null, email: string) {
  const words = (name ?? email).trim().split(/\s+/)
  const ends = words.length > 1 ? [words[0], words.at(-1)!] : words
  return ends
    .map((word) => word[0])
    .join('')
    .toUpperCase()
}
