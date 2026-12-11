import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import MainLayout from '@/layouts/MainLayout';
import Home from '@/pages/Home/Home';
import ProtectedRoute from '@/routes/ProtectedRoute';
import AdminRoute from '@/routes/AdminRoute';
import { PageLoader } from '@/components/system/PageLoader';

// Every page except the home page is split into its own chunk and loaded on demand.
const AdminLayout = lazy(() => import('@/layouts/AdminLayout'));
const Search = lazy(() => import('@/pages/Search/Search'));
const VehicleDetails = lazy(() => import('@/pages/VehicleDetails/VehicleDetails'));
const Profile = lazy(() => import('@/pages/Profile/Profile'));
const Business = lazy(() => import('@/pages/Business/Business'));
const RenterDashboard = lazy(() => import('@/pages/RenterDashboard/RenterDashboard'));
const OwnerDashboard = lazy(() => import('@/pages/OwnerDashboard/OwnerDashboard'));
const Payments = lazy(() => import('@/pages/Payments/Payments'));
const Settings = lazy(() => import('@/pages/Settings/Settings'));
const AdminDashboard = lazy(() => import('@/pages/Admin/AdminDashboard'));
const VehicleListing = lazy(() => import('@/pages/VehicleListing/VehicleListing'));
const Login = lazy(() => import('@/pages/Auth/Login'));
const Register = lazy(() => import('@/pages/Auth/Register'));
const ForgotPassword = lazy(() => import('@/pages/Auth/AccountRecovery').then((m) => ({ default: m.ForgotPassword })));
const ResetPassword = lazy(() => import('@/pages/Auth/AccountRecovery').then((m) => ({ default: m.ResetPassword })));
const VerifyEmail = lazy(() => import('@/pages/Auth/AccountRecovery').then((m) => ({ default: m.VerifyEmail })));
const AIAssistant = lazy(() => import('@/pages/AIAssistant/AIAssistant'));
const Help = lazy(() => import('@/pages/Help/Help'));
const Download = lazy(() => import('@/pages/Download/Download'));
const Legal = lazy(() => import('@/pages/Legal/Legal'));
const NotFound = lazy(() => import('@/pages/NotFound'));

export default function App() {
  return (
    <Suspense fallback={<PageLoader fullScreen />}>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password/:token" element={<ResetPassword />} />
        <Route path="/verify-email/:token" element={<VerifyEmail />} />

        <Route element={<MainLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/search" element={<Search />} />
          <Route path="/vehicles/:id" element={<VehicleDetails />} />
          <Route path="/business/:id" element={<Business />} />
          <Route path="/ai-assistant" element={<AIAssistant />} />
          <Route path="/help" element={<Help />} />
          <Route path="/faq" element={<Navigate to="/help" replace />} />
          <Route path="/download" element={<Download />} />
          <Route path="/app" element={<Navigate to="/download" replace />} />
          <Route path="/terms" element={<Legal kind="terms" />} />
          <Route path="/privacy" element={<Legal kind="privacy" />} />

          <Route element={<ProtectedRoute />}>
            <Route path="/profile" element={<Profile />} />
            <Route path="/dashboard" element={<RenterDashboard />} />
            <Route path="/owner-dashboard" element={<OwnerDashboard />} />
            <Route path="/reservations" element={<Navigate to="/owner-dashboard" replace />} />
            <Route path="/payments" element={<Payments />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/list-vehicle" element={<VehicleListing />} />
            <Route path="/vehicles/:id/edit" element={<VehicleListing />} />
          </Route>

          <Route path="*" element={<NotFound />} />
        </Route>

        <Route element={<AdminRoute />}>
          <Route element={<AdminLayout />}>
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/admin/users" element={<AdminDashboard />} />
            <Route path="/admin/vehicles" element={<AdminDashboard />} />
            <Route path="/admin/businesses" element={<AdminDashboard />} />
            <Route path="/admin/analytics" element={<AdminDashboard />} />
          </Route>
        </Route>
      </Routes>
    </Suspense>
  );
}
