import { Link, useParams } from 'react-router'

// 班別頁面：之後會加入輸入密碼和檔案列表（第 7 步）
export default function ClassPage() {
  const { classId } = useParams()
  return (
    <main className="page">
      <Link to="/" className="back">← 返回班別列表</Link>
      <h1>班別頁面</h1>
      <p className="placeholder">班別「{classId}」的密碼輸入和檔案列表會在第 7 步完成。</p>
    </main>
  )
}
