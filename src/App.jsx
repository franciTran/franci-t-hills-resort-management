
import "./App.css";
import { Routes, Route } from "react-router-dom";

// Public pages
import Home from "./pages/Home";
import Golf from "./pages/Golf";
import GolfCourseDetail from "./pages/GolfCourseDetail";
import Wellness from "./pages/Wellness";
import Inquire from "./pages/Inquire";
import Reserve from "./pages/Reserve";
import Rooms from "./pages/Rooms";

// Customer pages
import CustomerLogin from "./pages/CustomerLogin";
import CustomerRegister from "./pages/CustomerRegister";
import CustomerAccount from "./pages/CustomerAccount";
import CustomerReservations from "./pages/CustomerReservations";
import CustomerMembership from "./pages/CustomerMembership";
import CustomerPoints from "./pages/CustomerPoints";
import CustomerProfile from "./pages/CustomerProfile";
import CustomerSettings from "./pages/CustomerSettings";
import CustomerHotel from "./pages/CustomerHotel";
import CustomerGolf from "./pages/CustomerGolf";
import CustomerWellness from "./pages/CustomerWellness";
import CustomerDining from "./pages/CustomerDining";
import CustomerExperiences from "./pages/CustomerExperiences";
import CustomerGolfAcademy from "./pages/CustomerGolfAcademy";
import CustomerHelpSupport from "./pages/CustomerHelpSupport";
import CustomerOffers from "./pages/CustomerOffers";

// Admin pages
import AdminDashboard from "./pages/AdminDashboard";
import AdminReservations from "./pages/AdminReservations";
import AdminHotel from "./pages/AdminHotel";
import AdminGolf from "./pages/AdminGolf";
import AdminWellness from "./pages/AdminWellness";
import AdminDining from "./pages/AdminDining";
import AdminCustomers from "./pages/AdminCustomers";
import AdminFinance from "./pages/AdminFinance";
import AdminInventory from "./pages/AdminInventory";
import AdminAnalytics from "./pages/AdminAnalytics";
import AdminSettings from "./pages/AdminSettings";
import AdminLogin from "./pages/AdminLogin";
import AdminPin from "./pages/AdminPin";
import AdminProfile from "./pages/AdminProfile";
import PasswordRecovery from "./pages/PasswordRecovery";
import AdminStaff from "./pages/AdminStaff";
import AdminAcademy from "./pages/AdminAcademy";
import AdminExperiences from "./pages/AdminExperiences";
import AdminLoyalty from "./pages/AdminLoyalty";
import AdminAiConcierge from "./pages/AdminAiConcierge";
import StaffActivation from "./pages/StaffActivation";

// Route protection
import ProtectedAdminRoute from "./components/ProtectedAdminRoute";
import ProtectedCustomerRoute from "./components/ProtectedCustomerRoute";
import ScrollToTop from "./components/ScrollToTop";
import LanguageSwitch from "./components/LanguageSwitch";
import AiConcierge from "./components/AiConcierge";

// Information pages
import Privacy from "./components/Privacy";
import Terms from "./components/Terms";
import Careers from "./components/Careers";
import Sustainability from "./components/Sustainability";

function App() {
  return (
    <>
    <ScrollToTop />
    <LanguageSwitch />
    <AiConcierge />
    <Routes>
      {/* ==========================================
          CUSTOMER AUTHENTICATION
      ========================================== */}
      <Route path="/login" element={<CustomerLogin />} />
      <Route path="/forgot-password" element={<PasswordRecovery kind="customer" />} />
      <Route path="/reset-password" element={<PasswordRecovery kind="customer" reset />} />
      <Route path="/register" element={<CustomerRegister />} />

      {/* ==========================================
          PROTECTED CUSTOMER PAGES
      ========================================== */}
      <Route element={<ProtectedCustomerRoute />}>
        {/* Overview */}
        <Route path="/account" element={<CustomerAccount />} />

        {/* Reservations */}
        <Route
          path="/account/reservations"
          element={<CustomerReservations />}
        />

        {/* Membership */}
        <Route
          path="/account/membership"
          element={<CustomerMembership />}
        />

        <Route path="/account/points" element={<CustomerPoints />} />

        <Route
          path="/account/offers"
          element={<CustomerOffers />}
        />

        {/* Resort Experiences */}
        <Route path="/account/hotel" element={<CustomerHotel />} />
        <Route path="/account/golf" element={<CustomerGolf />} />
        <Route path="/account/wellness" element={<CustomerWellness />} />
        <Route path="/account/dining" element={<CustomerDining />} />
        <Route path="/account/experiences" element={<CustomerExperiences />} />
        <Route path="/account/golf-academy" element={<CustomerGolfAcademy />} />

        {/* Account */}
        <Route path="/account/profile" element={<CustomerProfile />} />

        <Route
          path="/account/settings"
          element={<CustomerSettings />}
        />

        {/* Customer Support */}
        <Route
          path="/account/help"
          element={<CustomerHelpSupport />}
        />
      </Route>

      {/* ==========================================
          ADMIN AUTHENTICATION
      ========================================== */}
      <Route path="/admin/login" element={<AdminLogin />} />
      <Route path="/admin/pin" element={<AdminPin />} />
      <Route path="/admin/forgot-password" element={<PasswordRecovery kind="admin" />} />
      <Route path="/admin/reset-password" element={<PasswordRecovery kind="admin" reset />} />
      <Route path="/staff/activate" element={<StaffActivation />} />

      {/* ==========================================
          PROTECTED ADMIN PAGES
      ========================================== */}
      <Route element={<ProtectedAdminRoute />}>
        <Route path="/admin" element={<AdminDashboard />} />

        <Route
          path="/admin/reservations"
          element={<AdminReservations />}
        />

        <Route path="/admin/hotel" element={<AdminHotel />} />
        <Route path="/admin/golf" element={<AdminGolf />} />
        <Route path="/admin/academy" element={<AdminAcademy />} />
        <Route path="/admin/wellness" element={<AdminWellness />} />
        <Route path="/admin/dining" element={<AdminDining />} />
        <Route path="/admin/experiences" element={<AdminExperiences />} />

        <Route path="/admin/customers" element={<AdminCustomers />} />
        <Route path="/admin/staff" element={<AdminStaff />} />
        <Route path="/admin/finance" element={<AdminFinance />} />
        <Route path="/admin/loyalty" element={<AdminLoyalty />} />
        <Route path="/admin/ai" element={<AdminAiConcierge />} />
        <Route path="/admin/inventory" element={<AdminInventory />} />
        <Route path="/admin/analytics" element={<AdminAnalytics />} />
        <Route path="/admin/settings" element={<AdminSettings />} />
        <Route path="/admin/profile" element={<AdminProfile />} />
      </Route>

      {/* ==========================================
          PUBLIC WEBSITE
      ========================================== */}
      <Route path="/" element={<Home />} />
      <Route path="/golf" element={<Golf />} />
      <Route path="/golf/:courseSlug" element={<GolfCourseDetail />} />
      <Route path="/wellness" element={<Wellness />} />
      <Route path="/inquire" element={<Inquire />} />
      <Route path="/reserve" element={<Reserve />} />
      <Route path="/rooms" element={<Rooms />} />

      {/* ==========================================
          INFORMATION PAGES
      ========================================== */}
      <Route path="/privacy" element={<Privacy />} />
      <Route path="/terms" element={<Terms />} />
      <Route path="/careers" element={<Careers />} />
      <Route path="/sustainability" element={<Sustainability />} />
    </Routes>
    </>
  );
}

export default App;
