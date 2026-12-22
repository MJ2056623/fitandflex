
import { useState, useEffect } from "react";
import Sidebar from "../components/Sidebar";
import { FaBars, FaTimes } from "react-icons/fa";
import "../styles/dashboard.css";

export default function DashboardLayout({ children }) {
    const [sidebarOpen, setSidebarOpen] = useState(false);

    // Close sidebar when switching to desktop width
    useEffect(() => {
        function handleResize() {
            if (window.innerWidth > 991) {
                setSidebarOpen(false);
            }
        }

        window.addEventListener("resize", handleResize);
        return () => window.removeEventListener("resize", handleResize);
    }, []);

    // Prevent body scroll when mobile sidebar is open
    useEffect(() => {
        if (sidebarOpen) {
            document.body.style.overflow = "hidden";
        } else {
            document.body.style.overflow = "";
        }
        return () => {
            document.body.style.overflow = "";
        };
    }, [sidebarOpen]);

    function closeSidebar() {
        setSidebarOpen(false);
    }

    function toggleSidebar() {
        setSidebarOpen((prev) => !prev);
    }

    return (
        <div className="dashboard-layout">
            {/* Mobile top bar */}
            <div className="mobile-topbar">
                <button
                    type="button"
                    className="mobile-menu-btn"
                    onClick={toggleSidebar}
                    aria-label={sidebarOpen ? "Close menu" : "Open menu"}
                    aria-expanded={sidebarOpen}
                >
                    {sidebarOpen ? <FaTimes /> : <FaBars />}
                </button>
                <span className="mobile-brand">FIT&FLEX</span>
            </div>

            {/* Backdrop for mobile sidebar */}
            {sidebarOpen && (
                <div
                    className="sidebar-backdrop"
                    onClick={closeSidebar}
                    aria-hidden="true"
                />
            )}

            <aside className={`sidebar-container ${sidebarOpen ? "open" : ""}`}>
                <Sidebar onNavigate={closeSidebar} />
            </aside>

            <main className="main-content">
                <section className="content">
                    {children}
                </section>
            </main>
        </div>
    );
}
