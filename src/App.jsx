
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import Members from "./pages/Members";
import MembershipPlans from "./pages/MembershipPlans";
import Memberships from "./pages/Memberships";
import Payments from "./pages/Payments";
import ProtectedRoute from "./components/ProtectedRoute";

function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/" element={<Login />} />
                <Route path="/register" element={<Register />} />

                <Route path="/dashboard" element={
                    <ProtectedRoute><Dashboard /></ProtectedRoute>
                } />

                <Route path="/members" element={
                    <ProtectedRoute><Members /></ProtectedRoute>
                } />

                {/* All authenticated users can view Membership Plans.
                    Create/edit/delete controls remain Admin-only in the page. */}
                <Route path="/plans" element={
                    <ProtectedRoute><MembershipPlans /></ProtectedRoute>
                } />

                <Route path="/memberships" element={
                    <ProtectedRoute><Memberships /></ProtectedRoute>
                } />

                <Route path="/payments" element={
                    <ProtectedRoute><Payments /></ProtectedRoute>
                } />

                <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
        </BrowserRouter>
    );
}

export default App;
