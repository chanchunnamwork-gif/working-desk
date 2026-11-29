import { SITE } from '../config/site.ts'

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <span>{SITE.schoolName || SITE.name}</span>
      <span>Ver {__APP_VERSION__}</span>
    </footer>
  )
}
