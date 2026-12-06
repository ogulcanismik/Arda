export function suggestCategoryId(
  labels: string[],
  categories: { id: string }[],
  fallback: string,
): string {
  const haystack = labels.join(' ').toLowerCase()
  const rules: { test: RegExp; id: string }[] = [
    { test: /philosopher/, id: 'philosopher' },
    { test: /painter|visual artist|sculptor|printmaker|illustrator/, id: 'painter' },
    { test: /writer|novelist|poet|author|playwright|dramatist|essayist|journalist|literary/, id: 'author' },
    { test: /composer|musician|conductor/, id: 'composer' },
  ]
  for (const rule of rules) {
    if (rule.test.test(haystack) && categories.some((category) => category.id === rule.id)) return rule.id
  }
  if (categories.some((category) => category.id === fallback)) return fallback
  return categories[0]?.id ?? fallback
}
