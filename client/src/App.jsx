import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { ProtectedRoute } from "./components/layout/ProtectedRoute";
import { AdminLayout } from "./components/layout/AdminLayout";
import { EmployeeLayout } from "./components/layout/EmployeeLayout";
import { ConfirmProvider } from "./components/ui/Modal";
import { ToastProvider } from "./components/ui/Toast";

// Shared
import Login from "./pages/shared/Login";
import ForgotPassword from "./pages/shared/ForgotPassword";
import SetPassword from "./pages/shared/SetPassword";
import NotFound from "./pages/shared/NotFound";
import Unauthorized from "./pages/shared/Unauthorized";

// Employee
import OnboardingDashboard from "./pages/employee/OnboardingDashboard";
import SectionSigning from "./pages/employee/SectionSigning";
import OnboardingComplete from "./pages/employee/OnboardingComplete";
import EmergencyContact from "./pages/employee/EmergencyContact";
import TerminationSigning from "./pages/employee/TerminationSigning";
import TerminationComplete from "./pages/employee/TerminationComplete";

// HR
import HRDashboard from "./pages/hr/HRDashboard";
import Employees from "./pages/hr/Employees";
import EmployeeDetail from "./pages/hr/EmployeeDetail";
import SendOnboarding from "./pages/hr/SendOnboarding";
import InitiateTermination from "./pages/hr/InitiateTermination";
import TerminatedEmployees from "./pages/hr/TerminatedEmployees";
import DocumentLibrary from "./pages/hr/DocumentLibrary";
import AdminManagement from "./pages/hr/AdminManagement";
import CompanySettings from "./pages/hr/CompanySettings";
import AssetManagement from "./pages/hr/AssetManagement";
import Customers from "./pages/invoice/Customers";
import InvoiceList from "./pages/invoice/InvoiceList";
import InvoiceForm from "./pages/invoice/InvoiceForm";
import InvoiceDetails from "./pages/invoice/InvoiceDetails";
import PublicInvoice from "./pages/invoice/PublicInvoice";

const EMP = ["employee"];
const HR  = ["hr_admin", "owner"];

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider><ConfirmProvider>
        <Routes>
          {/* Public */}
          <Route path="/login" element={<Login />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/set-password" element={<SetPassword />} />
          <Route path="/reset-password" element={<SetPassword />} />
          <Route path="/unauthorized" element={<Unauthorized />} />
          <Route path="/invoice/view" element={<PublicInvoice />} />
          <Route path="/" element={<Navigate to="/login" replace />} />

          {/* Employee */}
          <Route element={<ProtectedRoute roles={EMP}><EmployeeLayout /></ProtectedRoute>}>
            <Route path="/onboarding" element={<OnboardingDashboard />} />
            <Route path="/onboarding/section/:sectionId" element={<SectionSigning />} />
            <Route path="/onboarding/complete" element={<OnboardingComplete />} />
            <Route path="/onboarding/emergency-contact" element={<EmergencyContact />} />
            <Route path="/termination" element={<TerminationSigning />} />
            <Route path="/termination/complete" element={<TerminationComplete />} />
          </Route>

          {/* HR */}
          <Route element={<ProtectedRoute roles={HR}><AdminLayout /></ProtectedRoute>}>
            <Route path="/hr/dashboard" element={<HRDashboard />} />
            <Route path="/hr/employees/:id" element={<EmployeeDetail />} />
            <Route path="/hr/send-onboarding" element={<SendOnboarding />} />
            <Route path="/hr/initiate-termination" element={<InitiateTermination />} />
            <Route path="/hr/terminations" element={<TerminatedEmployees />} />
            <Route path="/hr/documents" element={<DocumentLibrary />} />
            <Route path="/hr/admins" element={<AdminManagement />} />
            <Route path="/hr/employees" element={<Employees />} />
            <Route path="/hr/assets" element={<AssetManagement />} />
            <Route path="/hr/settings" element={<CompanySettings />} />
            <Route path="/hr/invoice/customers" element={<Customers />} />
            <Route path="/hr/invoice/invoices" element={<InvoiceList />} />
            <Route path="/hr/invoice/invoices/new" element={<InvoiceForm />} />
            <Route path="/hr/invoice/invoices/:id" element={<InvoiceDetails />} />
            <Route path="/hr/invoice/invoices/:id/edit" element={<InvoiceForm />} />
          </Route>

          {/* 404 */}
          <Route path="*" element={<NotFound />} />
        </Routes>
        </ConfirmProvider></ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
