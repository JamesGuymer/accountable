/** "1 deal", "3 activities" */
export const count = (number: number, noun: string) =>
  `${number} ${number === 1 ? noun : noun.replace(/y$/, 'ie') + 's'}`
