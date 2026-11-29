import { Link } from 'react-router'

export default function NotFound() {
  return (
    <main className="page">
      <h1>找不到這個頁面</h1>
      <Link to="/" className="button">返回首頁</Link>
    </main>
  )
}
