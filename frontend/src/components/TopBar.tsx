import { SearchBox } from './SearchBox'
import { UserMenu } from './UserMenu'

/** Runs across the top of every page, straight on the page's color: the search box at its left, the user menu at its right. */
export const TopBar = () => (
  <div className="flex items-center justify-between pt-[22px]">
    <SearchBox />
    <UserMenu />
  </div>
)
