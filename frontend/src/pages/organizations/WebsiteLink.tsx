/** The address to open for a website, which is often typed without `https://`. Only web addresses become links. */
export function webAddress(website: string) {
  const url = URL.parse(website.includes('://') ? website : `https://${website}`)
  return url && ['http:', 'https:'].includes(url.protocol) ? url.href : null
}

export function WebsiteLink({ website }: { website: string }) {
  const address = webAddress(website)
  if (!address) return website
  return (
    <a href={address} target="_blank" rel="noreferrer" className="underline-offset-3 hover:underline">
      {website}
    </a>
  )
}
