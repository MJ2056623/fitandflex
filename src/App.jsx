import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import Members from "./pages/Members";
import MembershipPlans from "./pages/MembershipPlans";
import Memberships from "./pages/Memberships";
import Payments from "./pages/Payments";
import ProtectedRoute from "./components/ProtectedRoute";
import { isAdminRole } from "./utils/roles";

// Read the role when this route renders, rather than capturing it once
// when App first mounts before the user logs in.
function AdminOnlyRoute({ children }) {
    const storedRole = localStorage.getItem("role");

    return isAdminRole(storedRole)
        ? <ProtectedRoute>{children}</ProtectedRoute>
        : <Navigate to="/dashboard" replace />;
}

function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/" element={<Login />} />
                <Route path="/register" element={<Register />} />

                <Route
                    path="/dashboard"
                    element={
                        <ProtectedRoute>
                            <Dashboard />
                        </ProtectedRoute>
                    }
                />

                <Route
                    path="/members"
                    element={
                        <ProtectedRoute>
                            <Members />
                        </ProtectedRoute>
                    }
                />

                <Route
                    path="/plans"
                    element={
                        <AdminOnlyRoute>
                            <MembershipPlans />
                        </AdminOnlyRoute>
                    }
                />

                <Route
                    path="/memberships"
                    element={
                        <ProtectedRoute>
                            <Memberships />
                        </ProtectedRoute>
                    }
                />

                <Route
                    path="/payments"
                    element={
                        <ProtectedRoute>
                            <Payments />
                        </ProtectedRoute>
                    }
                />

                <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
        </BrowserRouter>
    );
}

export default App;
