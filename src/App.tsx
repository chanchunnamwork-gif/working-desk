import { Route, Routes } from 'react-router'
import StudentHome from './pages/StudentHome.tsx'
import ClassRoute from './pages/ClassPage.tsx'
import AdminPage from './pages/AdminPage.tsx'
import NotFound from './pages/NotFound.tsx'

// 網址與頁面的對應：
//   /                 學生首頁：列出班別
//   /class/:classId   班別頁面：輸入密碼後查看檔案
//   /admin            教師區：Google 登入後管理
export default function App() {
  return (
    <Routes>
      <Route path="/" element={<StudentHome />} />
      <Route path="/class/:classId" element={<ClassRoute />} />
      <Route path="/admin/*" element={<AdminPage />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}
