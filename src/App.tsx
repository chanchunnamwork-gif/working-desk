import { Route, Routes } from 'react-router'
import StudentLayout from './components/StudentLayout.tsx'
import StudentHome from './pages/StudentHome.tsx'
import ClassRoute from './pages/ClassPage.tsx'
import AdminPage from './pages/AdminPage.tsx'
import NotFound from './pages/NotFound.tsx'

// 網址與頁面的對應：
//   /                 學生首頁：列出班別
//   /class/:classId   班別頁面：輸入密碼後查看檔案
//   /admin/…          教師區：Google 登入後管理（總覽、檔案、班別與課題）
export default function App() {
  return (
    <Routes>
      <Route element={<StudentLayout />}>
        <Route path="/" element={<StudentHome />} />
        <Route path="/class/:classId" element={<ClassRoute />} />
        <Route path="*" element={<NotFound />} />
      </Route>
      <Route path="/admin/*" element={<AdminPage />} />
    </Routes>
  )
}
