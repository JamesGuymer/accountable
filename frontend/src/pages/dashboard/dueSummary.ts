const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine']

const word = (count: number) => WORDS[count] ?? String(count)
const are = (count: number) => (count === 1 ? 'is' : 'are')
const followUps = (count: number) => `${word(count)} ${count === 1 ? 'follow-up' : 'follow-ups'} ${are(count)}`
const sentence = (text: string) => `${text[0].toUpperCase()}${text.slice(1)}.`

/** The line beside the dashboard's heading, from the dates of the follow-ups that aren't done. */
export function dueSummary(days: string[], today: string) {
  const overdue = days.filter((day) => day < today).length
  const due = days.filter((day) => day === today).length
  if (overdue && due) return sentence(`${followUps(overdue)} overdue and ${word(due)} ${are(due)} due today`)
  if (overdue) return sentence(`${followUps(overdue)} overdue`)
  if (due) return sentence(`${followUps(due)} due today`)
  return 'No follow-ups are overdue or due today.'
}
