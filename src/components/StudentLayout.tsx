import { Link, Outlet } from 'react-router'
import BrandMark from './BrandMark.tsx'
import FontSizeToggle from './FontSizeToggle.tsx'
import SchoolBadge from './SchoolBadge.tsx'
import SiteFooter from './SiteFooter.tsx'

/** 學生區版面：頁首（標誌、字體大小）+ 內容 + 頁尾 */
export default function StudentLayout() {
  return (
    <>
      <header className="app-header">
        <div className="app-header-inner">
          <Link to="/" className="brand-link" aria-label="返回首頁" style={{ textDecoration: 'none' }}>
            <BrandMark />
          </Link>
          <div className="app-header-tools">
            <SchoolBadge />
            <FontSizeToggle />
          </div>
        </div>
      </header>
      <Outlet />
      <SiteFooter />
    </>
  )
}
