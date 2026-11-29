import { Link } from 'react-router'
import { House } from 'lucide-react'
import PageHeader from '../components/PageHeader.tsx'

export default function NotFound() {
  return (
    <main className="page">
      <PageHeader eyebrow="此頁失傳" title="找不到這個頁面" subtitle="網址可能有誤，或者頁面已經移除。" />
      <Link to="/" className="button">
        <House className="icon" aria-hidden="true" />
        返回首頁
      </Link>
    </main>
  )
}
