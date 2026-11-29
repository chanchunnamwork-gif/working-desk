import { SITE } from '../config/site.ts'

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <span>{SITE.name}</span>
      <span>版本 {__APP_VERSION__}</span>
    </footer>
  )
}
