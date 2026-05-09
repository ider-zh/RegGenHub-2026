import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { Home } from './pages/Home';
import { AdminLogin } from './pages/AdminLogin';
import { AdminDashboard } from './pages/AdminDashboard';
import { ReviewPage } from './pages/ReviewPage';
import { ProjectsPage } from './pages/ProjectsPage';
import { NumberTypesPage } from './pages/NumberTypesPage';
import { SubsystemsPage } from './pages/SubsystemsPage';
import { TechClassesPage } from './pages/TechClassesPage';
import { ChangePasswordPage } from './pages/ChangePasswordPage';
import { AdminApplicationsPage } from './pages/AdminApplicationsPage';
import { ProtectedRoute } from './components/ProtectedRoute';

function App() {
  return (
    <AppProvider>
      <Router>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route
            path="/admin/dashboard"
            element={
              <ProtectedRoute>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/review"
            element={
              <ProtectedRoute>
                <ReviewPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/projects"
            element={
              <ProtectedRoute>
                <ProjectsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/number-types"
            element={
              <ProtectedRoute>
                <NumberTypesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/subsystems"
            element={
              <ProtectedRoute>
                <SubsystemsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/tech-classes"
            element={
              <ProtectedRoute>
                <TechClassesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/change-password"
            element={
              <ProtectedRoute>
                <ChangePasswordPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/applications"
            element={
              <ProtectedRoute>
                <AdminApplicationsPage />
              </ProtectedRoute>
            }
          />
        </Routes>
      </Router>
    </AppProvider>
  );
}

export default App;
