import { Check } from 'lucide-react'
import { DropdownMenu } from 'radix-ui'
import { useState } from 'react'
import { useMe } from '../api/me'
import { signOut } from '../api/session'
import { initials } from '../lib/initials'
import { currentTheme, setTheme, type Theme } from '../lib/mode'

const THEMES: { theme: Theme; label: string }[] = [
  { theme: 'light', label: 'Light' },
  { theme: 'dark', label: 'Dark' },
  { theme: 'system', label: 'System' },
]

const ITEM =
  'flex cursor-pointer items-center justify-between rounded-lg px-2.5 py-2 outline-none data-highlighted:bg-page'

/** The round button with the person's initials, and its menu: who they are, the theme and Sign out. */
export function UserMenu() {
  const { data: me } = useMe()
  const [theme, setShown] = useState(currentTheme)
  const choose = (chosen: string) => {
    setTheme(chosen as Theme)
    setShown(chosen as Theme)
  }
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger
        aria-label="User menu"
        className="grid size-10 place-items-center rounded-full bg-ink text-[13px] font-bold text-on-ink"
      >
        {me && initials(me.name, me.email)}
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={6}
          className="z-30 w-60 rounded-xl bg-raised p-1 shadow-xl shadow-shade/25"
        >
          {me && (
            <div className="px-2.5 pt-2 pb-4 wrap-anywhere">
              {me.name && <p className="font-semibold">{me.name}</p>}
              <p className="text-[13px] text-muted">{me.email}</p>
            </div>
          )}
          <DropdownMenu.Label className="px-2.5 pb-1 text-xs font-medium text-muted">Theme</DropdownMenu.Label>
          <DropdownMenu.RadioGroup value={theme} onValueChange={choose}>
            {THEMES.map(({ theme, label }) => (
              <DropdownMenu.RadioItem key={theme} value={theme} className={ITEM}>
                {label}
                <DropdownMenu.ItemIndicator>
                  <Check size={16} aria-hidden />
                </DropdownMenu.ItemIndicator>
              </DropdownMenu.RadioItem>
            ))}
          </DropdownMenu.RadioGroup>
          <DropdownMenu.Item onSelect={() => void signOut()} className={`${ITEM} mt-4 font-medium`}>
            Sign out
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}
