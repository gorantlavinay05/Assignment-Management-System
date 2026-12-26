import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import { ThemeProvider } from './context/ThemeContext.jsx';
import { ToastProvider } from './context/ToastContext.jsx';
import CustomCursor from './components/ui/CustomCursor.jsx';
import { ROLES } from './utils/constants.js';
import AuthLayout from './layouts/AuthLayout.jsx';
import DashboardLayout from './layouts/DashboardLayout.jsx';
import ProtectedRoute from './components/routing/ProtectedRoute.jsx';
import PublicOnlyRoute from './components/routing/PublicOnlyRoute.jsx';
import RoleRoute from './components/routing/RoleRoute.jsx';
import LoginPage from './pages/auth/LoginPage.jsx';
import RegisterPage from './pages/auth/RegisterPage.jsx';
import LandingPage from './pages/LandingPage.jsx';
import StudentDashboardPage from './pages/student/StudentDashboardPage.jsx';
import StudentCourseDetailPage from './pages/student/StudentCourseDetailPage.jsx';
import StudentAssignmentsPage from './pages/student/StudentAssignmentsPage.jsx';
import StudentAssignmentDetailPage from './pages/student/StudentAssignmentDetailPage.jsx';
import StudentGroupsPage from './pages/student/StudentGroupsPage.jsx';
import StudentHistoryPage from './pages/student/StudentHistoryPage.jsx';
import AdminDashboardPage from './pages/admin/AdminDashboardPage.jsx';
import AdminCoursesPage from './pages/admin/AdminCoursesPage.jsx';
import AdminCourseDetailPage from './pages/admin/AdminCourseDetailPage.jsx';
import AdminAssignmentsPage from './pages/admin/AdminAssignmentsPage.jsx';
import AdminAssignmentDetailPage from './pages/admin/AdminAssignmentDetailPage.jsx';
import AdminGroupsPage from './pages/admin/AdminGroupsPage.jsx';
import AdminStudentsPage from './pages/admin/AdminStudentsPage.jsx';

export default function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <ToastProvider>
          <CustomCursor />
          <AuthProvider>
            <Routes>
          <Route element={<PublicOnlyRoute />}>
            <Route element={<AuthLayout />}>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
            </Route>
          </Route>

          <Route element={<ProtectedRoute />}>
            <Route element={<RoleRoute allowedRoles={[ROLES.STUDENT]} />}>
              <Route element={<DashboardLayout />}>
                <Route path="/student" element={<StudentDashboardPage />} />
                <Route
                  path="/student/courses/:id"
                  element={<StudentCourseDetailPage />}
                />
                <Route
                  path="/student/assignments"
                  element={<StudentAssignmentsPage />}
                />
                <Route
                  path="/student/assignments/:id"
                  element={<StudentAssignmentDetailPage />}
                />
                <Route path="/student/groups" element={<StudentGroupsPage />} />
                <Route path="/student/history" element={<StudentHistoryPage />} />
              </Route>
            </Route>

            <Route element={<RoleRoute allowedRoles={[ROLES.ADMIN]} />}>
              <Route element={<DashboardLayout />}>
                <Route path="/admin" element={<AdminDashboardPage />} />
                <Route path="/admin/courses" element={<AdminCoursesPage />} />
                <Route
                  path="/admin/courses/:id"
                  element={<AdminCourseDetailPage />}
                />
                <Route
                  path="/admin/assignments"
                  element={<AdminAssignmentsPage />}
                />
                <Route
                  path="/admin/assignments/:id"
                  element={<AdminAssignmentDetailPage />}
                />
                <Route path="/admin/groups" element={<AdminGroupsPage />} />
                <Route path="/admin/students" element={<AdminStudentsPage />} />
              </Route>
            </Route>
          </Route>

          <Route path="/" element={<LandingPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}
