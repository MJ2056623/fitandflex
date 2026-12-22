import {
    FaHome,
    FaUsers,
    FaClipboardList,
    FaCreditCard,
    FaCalendarAlt,
    FaSignOutAlt
} from "react-icons/fa";

import { NavLink, useNavigate } from "react-router-dom";

import "../styles/sidebar.css";
import { isAdminRole } from "../utils/roles";

import logo from "../assets/logo.svg";

export default function Sidebar({ onNavigate }) {
    const navigate = useNavigate();
    const isAdmin = isAdminRole(localStorage.getItem("role"));

    const logout = () => {
        localStorage.clear();
        navigate("/");
    };

    function handleNavClick() {
        if (typeof onNavigate === "function") {
            onNavigate();
        }
    }

    return (
        <aside className="sidebar">
            <div className="sidebar-top">
                <div className="brand">
                    <img
                        src={logo}
                        alt="FIT&FLEX"
                        className="brand-logo"
                    />
                    <div>
                        <h2>FIT&FLEX</h2>
                        <p>SYSTEM MANAGEMENT</p>
                    </div>
                </div>
            </div>

            <nav className="menu">
                <NavLink
                    to="/dashboard"
                    className={({ isActive }) =>
                        isActive ? "menu-item active-menu" : "menu-item"
                    }
                    onClick={handleNavClick}
                >
                    <FaHome />
                    <span>Dashboard</span>
                </NavLink>

                <NavLink
                    to="/members"
                    className={({ isActive }) =>
                        isActive ? "menu-item active-menu" : "menu-item"
                    }
                    onClick={handleNavClick}
                >
                    <FaUsers />
                    <span>Members</span>
                </NavLink>

                {isAdmin && (
                    <NavLink
                        to="/plans"
                        className={({ isActive }) =>
                            isActive ? "menu-item active-menu" : "menu-item"
                        }
                        onClick={handleNavClick}
                    >
                        <FaClipboardList />
                        <span>Membership Plans</span>
                    </NavLink>
                )}

                <NavLink
                    to="/memberships"
                    className={({ isActive }) =>
                        isActive ? "menu-item active-menu" : "menu-item"
                    }
                    onClick={handleNavClick}
                >
                    <FaCalendarAlt />
                    <span>Memberships</span>
                </NavLink>

                <NavLink
                    to="/payments"
                    className={({ isActive }) =>
                        isActive ? "menu-item active-menu" : "menu-item"
                    }
                    onClick={handleNavClick}
                >
                    <FaCreditCard />
                    <span>Payments</span>
                </NavLink>
            </nav>

            <button
                className="logout"
                onClick={logout}
            >
                <FaSignOutAlt />
                <span>Logout</span>
            </button>
        </aside>
    );
}
