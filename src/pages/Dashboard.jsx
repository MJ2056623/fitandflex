import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import DashboardLayout from "../layouts/DashboardLayout";
import api from "../api/api";

import {
    FaUsers,
    FaClipboardCheck,
    FaMoneyBillWave,
    FaClock,
    FaFileAlt,
    FaChartLine,
    FaUserPlus,
    FaCalendarAlt,
} from "react-icons/fa";

import "../styles/dashboard.css";

const FILTER_OPTIONS = [
    { value: "today", label: "Today" },
    { value: "week", label: "This Week" },
    { value: "month", label: "This Month" },
    { value: "year", label: "This Year" },
    { value: "custom", label: "Custom Date" },
];

function startOfDay(d) {
    const x = new Date(d);
    x.setHours(0, 0, 0, 0);
    return x;
}

function endOfDay(d) {
    const x = new Date(d);
    x.setHours(23, 59, 59, 999);
    return x;
}

function toISODate(d) {
    const x = new Date(d);
    const y = x.getFullYear();
    const m = String(x.getMonth() + 1).padStart(2, "0");
    const day = String(x.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
}

function getRangeForFilter(filter, customStart, customEnd) {
    const now = new Date();

    if (filter === "today") {
        return { start: startOfDay(now), end: endOfDay(now) };
    }

    if (filter === "week") {
        const day = now.getDay(); // 0 Sun
        const diffToMon = day === 0 ? -6 : 1 - day;
        const monday = new Date(now);
        monday.setDate(now.getDate() + diffToMon);
        return { start: startOfDay(monday), end: endOfDay(now) };
    }

    if (filter === "month") {
        const start = new Date(now.getFullYear(), now.getMonth(), 1);
        return { start: startOfDay(start), end: endOfDay(now) };
    }

    if (filter === "year") {
        const start = new Date(now.getFullYear(), 0, 1);
        return { start: startOfDay(start), end: endOfDay(now) };
    }

    // custom
    const start = customStart
        ? startOfDay(new Date(`${customStart}T00:00:00`))
        : startOfDay(now);
    const end = customEnd
        ? endOfDay(new Date(`${customEnd}T00:00:00`))
        : endOfDay(now);
    return { start, end };
}

function isInRange(dateValue, start, end) {
    if (!dateValue) return false;
    const d = new Date(dateValue);
    if (Number.isNaN(d.getTime())) return false;
    return d >= start && d <= end;
}

export default function Dashboard() {
    const navigate = useNavigate();

    const role = localStorage.getItem("role");
    const isAdmin =
        role?.toLowerCase() === "admin" ||
        role?.toLowerCase() === "administrator" ||
        String(role || "").toLowerCase().includes("admin");

    const [dashboard, setDashboard] = useState({
        totalMembers: 0,
        activeMemberships: 0,
        expiredMemberships: 0,
        totalRevenue: 0,
        monthlyRevenue: 0,
        expiringSoon: 0,
        expiringMembers: [],
        recentPayments: [],
    });

    const [analytics, setAnalytics] = useState({
        totalMembers: 0,
        activeMemberships: 0,
        expiredMemberships: 0,
        totalRevenue: 0,
        monthlyRevenue: 0,
        newMembersThisMonth: 0,
        monthlyPerformance: [],
    });

    // Raw lists for client-side date filtering
    const [allPayments, setAllPayments] = useState([]);
    const [allMembers, setAllMembers] = useState([]);

    const [dateFilter, setDateFilter] = useState("month");
    const [customStart, setCustomStart] = useState("");
    const [customEnd, setCustomEnd] = useState("");

    const openingTime = "7:00 AM";
    const closingTime = "8:30 PM";

    const [currentTime, setCurrentTime] = useState(new Date());

    // ==========================================
    // LOAD DASHBOARD
    // ==========================================

    useEffect(() => {
        loadDashboard();

        const timer = setInterval(() => {
            setCurrentTime(new Date());
        }, 1000);

        return () => clearInterval(timer);
    }, []);

    async function loadDashboard() {
        try {
            const res = await api.get("/Dashboard");

            setDashboard({
                totalMembers: res.data.totalMembers ?? 0,
                activeMemberships: res.data.activeMemberships ?? 0,
                expiredMemberships: res.data.expiredMemberships ?? 0,
                totalRevenue: res.data.totalRevenue ?? 0,
                monthlyRevenue: res.data.monthlyRevenue ?? 0,
                expiringSoon: res.data.expiringSoon ?? 0,
                expiringMembers: res.data.expiringMembers ?? [],
                recentPayments: res.data.recentPayments ?? [],
            });
        } catch (err) {
            console.error("Dashboard loading error:", err);
        }

        // Load supporting data for date-filtered views
        try {
            const [paymentsRes, membersRes] = await Promise.all([
                api.get("/Payments"),
                api.get("/Members"),
            ]);
            setAllPayments(
                Array.isArray(paymentsRes.data) ? paymentsRes.data : []
            );
            setAllMembers(
                Array.isArray(membersRes.data) ? membersRes.data : []
            );
        } catch (err) {
            console.error("Supporting data load error:", err);
        }

        if (isAdmin) {
            loadAnalytics();
        }
    }

    async function loadAnalytics() {
        try {
            const res = await api.get("/Dashboard/analytics");

            setAnalytics({
                totalMembers: res.data.totalMembers ?? 0,
                activeMemberships: res.data.activeMemberships ?? 0,
                expiredMemberships: res.data.expiredMemberships ?? 0,
                totalRevenue: res.data.totalRevenue ?? 0,
                monthlyRevenue: res.data.monthlyRevenue ?? 0,
                newMembersThisMonth: res.data.newMembersThisMonth ?? 0,
                monthlyPerformance: res.data.monthlyPerformance ?? [],
            });
        } catch (err) {
            console.error("Analytics loading error:", err);
        }
    }

    // ==========================================
    // DATE FILTER RANGE + FILTERED METRICS
    // ==========================================

    const range = useMemo(
        () => getRangeForFilter(dateFilter, customStart, customEnd),
        [dateFilter, customStart, customEnd]
    );

    const rangeLabel = useMemo(() => {
        if (dateFilter === "custom") {
            if (customStart && customEnd) {
                return `${customStart} → ${customEnd}`;
            }
            return "Select custom dates";
        }
        return FILTER_OPTIONS.find((o) => o.value === dateFilter)?.label || "";
    }, [dateFilter, customStart, customEnd]);

    const filteredPayments = useMemo(
        () =>
            allPayments.filter((p) =>
                isInRange(p.paymentDate, range.start, range.end)
            ),
        [allPayments, range]
    );

    const filteredNewMembers = useMemo(
        () =>
            allMembers.filter((m) => {
                const reg =
                    m.dateRegistered ||
                    m.createdAt ||
                    m.registrationDate ||
                    m.dateCreated ||
                    m.birthDate; // fallback only if no reg date field
                // Prefer explicit registration fields; skip birthDate if other fields missing
                const dateField =
                    m.dateRegistered ||
                    m.createdAt ||
                    m.registrationDate ||
                    m.dateCreated ||
                    null;
                if (!dateField) return false;
                return isInRange(dateField, range.start, range.end);
            }),
        [allMembers, range]
    );

    const filteredRevenue = useMemo(
        () =>
            filteredPayments.reduce(
                (sum, p) => sum + Number(p.amount || 0),
                0
            ),
        [filteredPayments]
    );

    // Build chart buckets within the selected range (by month)
    const chartData = useMemo(() => {
        const buckets = new Map();

        // Seed months that appear in the range (up to 12 months)
        const cursor = new Date(range.start.getFullYear(), range.start.getMonth(), 1);
        const endMonth = new Date(range.end.getFullYear(), range.end.getMonth(), 1);
        let guard = 0;
        while (cursor <= endMonth && guard < 24) {
            const key = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, "0")}`;
            const label = cursor.toLocaleDateString("en-PH", {
                month: "short",
                year: "2-digit",
            });
            buckets.set(key, { month: label, revenue: 0, newMembers: 0 });
            cursor.setMonth(cursor.getMonth() + 1);
            guard += 1;
        }

        filteredPayments.forEach((p) => {
            const d = new Date(p.paymentDate);
            if (Number.isNaN(d.getTime())) return;
            const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
            if (!buckets.has(key)) {
                buckets.set(key, {
                    month: d.toLocaleDateString("en-PH", {
                        month: "short",
                        year: "2-digit",
                    }),
                    revenue: 0,
                    newMembers: 0,
                });
            }
            buckets.get(key).revenue += Number(p.amount || 0);
        });

        filteredNewMembers.forEach((m) => {
            const dateField =
                m.dateRegistered ||
                m.createdAt ||
                m.registrationDate ||
                m.dateCreated;
            const d = new Date(dateField);
            if (Number.isNaN(d.getTime())) return;
            const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
            if (!buckets.has(key)) {
                buckets.set(key, {
                    month: d.toLocaleDateString("en-PH", {
                        month: "short",
                        year: "2-digit",
                    }),
                    revenue: 0,
                    newMembers: 0,
                });
            }
            buckets.get(key).newMembers += 1;
        });

        // Prefer server monthlyPerformance when filter is "month" and no client data
        if (buckets.size === 0 && (analytics.monthlyPerformance || []).length > 0) {
            return analytics.monthlyPerformance.map((item) => ({
                month: item.month,
                revenue: Number(item.revenue || 0),
                newMembers: Number(item.newMembers || 0),
            }));
        }

        return Array.from(buckets.entries())
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([, v]) => v);
    }, [filteredPayments, filteredNewMembers, range, analytics.monthlyPerformance]);

    // Period-aware display values for analytics cards
    const periodRevenue = filteredRevenue;
    const periodNewMembers = filteredNewMembers.length;

    // ==========================================
    // CURRENCY FORMAT
    // ==========================================

    function formatCurrency(amount) {
        return `₱${Number(amount || 0).toLocaleString("en-PH", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        })}`;
    }

    // ==========================================
    // GYM OPERATING HOURS
    // ==========================================

    function timeToMinutes(time) {
        const [timePart, modifier] = time.split(" ");
        let [hours, minutes] = timePart.split(":").map(Number);

        if (modifier === "PM" && hours !== 12) hours += 12;
        if (modifier === "AM" && hours === 12) hours = 0;

        return hours * 60 + minutes;
    }

    function getGymStatus() {
        const day = currentTime.getDay();
        const currentMinutes =
            currentTime.getHours() * 60 + currentTime.getMinutes();
        const openingMinutes = timeToMinutes(openingTime);
        const closingMinutes = timeToMinutes(closingTime);

        if (day === 0) return "CLOSED";

        if (
            currentMinutes >= openingMinutes &&
            currentMinutes < closingMinutes
        ) {
            return "OPEN";
        }

        return "CLOSED";
    }

    const gymStatus = getGymStatus();
    const gymStatusClass =
        gymStatus === "OPEN" ? "status-active" : "status-expired";
    const gymStatusText = gymStatus === "OPEN" ? "🟢 OPEN" : "🔴 CLOSED";

    // ==========================================
    // CHART DATA
    // ==========================================

    const monthlyData = chartData;
    const maxRevenue = Math.max(
        ...monthlyData.map((item) => Number(item.revenue || 0)),
        1
    );
    const maxNewMembers = Math.max(
        ...monthlyData.map((item) => Number(item.newMembers || 0)),
        1
    );

    const chartContainerStyle = {
        display: "flex",
        alignItems: "flex-end",
        justifyContent: "space-around",
        gap: "12px",
        height: "190px",
        padding: "15px 5px 0",
        borderBottom: "1px solid #dee2e6",
    };

    const barItemStyle = {
        flex: 1,
        minWidth: 0,
        height: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "flex-end",
        gap: "8px",
    };


    function formatDisplayDate(d) {
        return new Date(d).toLocaleDateString("en-PH", {
            weekday: "short",
            month: "short",
            day: "numeric",
            year: "numeric",
        });
    }

    function getCalendarTitle() {
        if (dateFilter === "today") {
            return formatDisplayDate(range.start);
        }
        if (dateFilter === "week") {
            return `${formatDisplayDate(range.start)}  –  ${formatDisplayDate(range.end)}`;
        }
        if (dateFilter === "month") {
            return range.start.toLocaleDateString("en-PH", {
                month: "long",
                year: "numeric",
            });
        }
        if (dateFilter === "year") {
            return String(range.start.getFullYear());
        }
        // custom
        if (customStart && customEnd) {
            return `${formatDisplayDate(range.start)}  –  ${formatDisplayDate(range.end)}`;
        }
        return "Select a start and end date";
    }

    function getCalendarSubtitle() {
        if (dateFilter === "today") return "Today";
        if (dateFilter === "week") return "This Week";
        if (dateFilter === "month") return "This Month";
        if (dateFilter === "year") return "This Year";
        return "Custom Range";
    }

    const filterBarStyle = {
        marginBottom: "22px",
        padding: "18px 20px",
        background: "#fff",
        borderRadius: "16px",
        border: "1px solid #ECECEC",
        boxShadow: "0 8px 20px rgba(0,0,0,0.04)",
    };

    const periodChipStyle = (active) => ({
        border: active ? "2px solid #081C45" : "1px solid #E2E8F0",
        background: active ? "#081C45" : "#F8FAFC",
        color: active ? "#fff" : "#334155",
        borderRadius: "999px",
        padding: "8px 16px",
        fontWeight: 600,
        fontSize: "13px",
        cursor: "pointer",
        transition: "0.2s",
    });

    return (
        <DashboardLayout>
            {/* ================================== */}
            {/* WELCOME BANNER */}
            {/* ================================== */}
            <div className="welcome-banner">
                <div>
                    <h1>Welcome to FIT&FLEX</h1>
                    <p>
                        Manage gym members, memberships, payments and reports
                        from one dashboard.
                    </p>
                </div>
            </div>

            {/* ================================== */}
            {/* DATE FILTER + CALENDAR DISPLAY */}
            {/* ================================== */}
            <div style={filterBarStyle}>
                <div
                    style={{
                        display: "flex",
                        flexWrap: "wrap",
                        gap: "10px",
                        alignItems: "center",
                        marginBottom: "14px",
                    }}
                >
                    <FaCalendarAlt style={{ color: "#081C45", fontSize: "18px" }} />
                    <strong style={{ color: "#081C45" }}>Period</strong>

                    <div
                        style={{
                            display: "flex",
                            flexWrap: "wrap",
                            gap: "8px",
                            marginLeft: "4px",
                        }}
                    >
                        {FILTER_OPTIONS.map((opt) => (
                            <button
                                key={opt.value}
                                type="button"
                                style={periodChipStyle(dateFilter === opt.value)}
                                onClick={() => setDateFilter(opt.value)}
                            >
                                {opt.label}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Calendar-style period card */}
                <div
                    style={{
                        display: "flex",
                        flexWrap: "wrap",
                        gap: "16px",
                        alignItems: "stretch",
                    }}
                >
                    <div
                        style={{
                            flex: "1 1 280px",
                            minWidth: "240px",
                            borderRadius: "14px",
                            overflow: "hidden",
                            border: "1px solid #E2E8F0",
                            background: "#F8FAFC",
                        }}
                    >
                        <div
                            style={{
                                background: "#081C45",
                                color: "#fff",
                                padding: "10px 16px",
                                fontWeight: 700,
                                fontSize: "13px",
                                letterSpacing: "0.4px",
                                textTransform: "uppercase",
                            }}
                        >
                            {getCalendarSubtitle()}
                        </div>
                        <div
                            style={{
                                padding: "16px 18px",
                                color: "#081C45",
                                fontWeight: 700,
                                fontSize: "18px",
                                lineHeight: 1.35,
                            }}
                        >
                            {getCalendarTitle()}
                        </div>
                        <div
                            style={{
                                padding: "0 18px 14px",
                                color: "#64748B",
                                fontSize: "13px",
                            }}
                        >
                            {toISODate(range.start)}
                            {toISODate(range.start) !== toISODate(range.end)
                                ? `  →  ${toISODate(range.end)}`
                                : ""}
                        </div>
                    </div>

                    {dateFilter === "custom" && (
                        <div
                            style={{
                                flex: "1 1 280px",
                                minWidth: "240px",
                                borderRadius: "14px",
                                border: "1px solid #E2E8F0",
                                background: "#fff",
                                padding: "16px 18px",
                                display: "flex",
                                flexDirection: "column",
                                justifyContent: "center",
                                gap: "12px",
                            }}
                        >
                            <div>
                                <label
                                    className="form-label mb-1"
                                    style={{ fontWeight: 600, color: "#081C45" }}
                                >
                                    Start date
                                </label>
                                <input
                                    type="date"
                                    className="form-control"
                                    value={customStart}
                                    max={customEnd || toISODate(new Date())}
                                    onChange={(e) => setCustomStart(e.target.value)}
                                />
                            </div>
                            <div>
                                <label
                                    className="form-label mb-1"
                                    style={{ fontWeight: 600, color: "#081C45" }}
                                >
                                    End date
                                </label>
                                <input
                                    type="date"
                                    className="form-control"
                                    value={customEnd}
                                    min={customStart || undefined}
                                    max={toISODate(new Date())}
                                    onChange={(e) => setCustomEnd(e.target.value)}
                                />
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* ================================== */}
            {/* DASHBOARD STATISTICS */}
            {/* ================================== */}
            <div className="dashboard-grid">
                <div
                    className="stat-card clickable"
                    onClick={() => navigate("/members")}
                >
                    <div className="card-circle blue">
                        <FaUsers />
                    </div>
                    <small>Total Members</small>
                    <h2>{dashboard.totalMembers}</h2>
                </div>

                <div
                    className="stat-card clickable"
                    onClick={() => navigate("/memberships?status=active")}
                >
                    <div className="card-circle green">
                        <FaClipboardCheck />
                    </div>
                    <small>Active Memberships</small>
                    <h2>{dashboard.activeMemberships}</h2>
                </div>

                <div
                    className="stat-card clickable"
                    onClick={() => navigate("/memberships?status=expired")}
                >
                    <div className="card-circle orange">
                        <FaClock />
                    </div>
                    <small>Expired Memberships</small>
                    <h2>{dashboard.expiredMemberships}</h2>
                </div>

                <div
                    className="stat-card clickable"
                    onClick={() => navigate("/payments")}
                >
                    <div className="card-circle navy">
                        <FaMoneyBillWave />
                    </div>
                    <small>Total Revenue</small>
                    <h2 className="stat-currency">
                        {formatCurrency(dashboard.totalRevenue)}
                    </h2>
                </div>
            </div>

            {/* ================================== */}
            {/* ADMIN GYM PERFORMANCE ANALYTICS */}
            {/* ================================== */}
            {isAdmin && (
                <div style={{ marginTop: "25px" }}>
                    <div
                        style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            flexWrap: "wrap",
                            gap: "12px",
                            marginBottom: "18px",
                        }}
                    >
                        <div>
                            <h2
                                style={{
                                    color: "#0b1f48",
                                    fontWeight: 700,
                                    marginBottom: "5px",
                                }}
                            >
                                <FaChartLine className="me-2" />
                                Gym Performance Analytics
                            </h2>
                            <p className="text-muted mb-0">
                                Revenue and new members for:{" "}
                                <strong>{rangeLabel}</strong>
                            </p>
                        </div>
                    </div>

                    {/* PERIOD STATS */}
                    <div className="dashboard-grid">
                        <div className="stat-card">
                            <div className="card-circle green">
                                <FaMoneyBillWave />
                            </div>
                            <small>Revenue ({rangeLabel})</small>
                            <h2 className="stat-currency">
                                {formatCurrency(periodRevenue)}
                            </h2>
                        </div>

                        <div className="stat-card">
                            <div className="card-circle blue">
                                <FaUserPlus />
                            </div>
                            <small>New Members ({rangeLabel})</small>
                            <h2>{periodNewMembers}</h2>
                        </div>
                    </div>

                    {/* CHARTS */}
                    <div
                        className="dashboard-bottom"
                        style={{ marginTop: "20px" }}
                    >
                        {/* REVENUE CHART */}
                        <div className="dashboard-panel">
                            <div className="panel-header">
                                <h3>Revenue</h3>
                            </div>
                            <p className="text-muted">
                                Payments in the selected period
                            </p>

                            {monthlyData.length === 0 ? (
                                <p className="text-center text-muted py-5">
                                    No revenue data for this period.
                                </p>
                            ) : (
                                <div style={chartContainerStyle}>
                                    {monthlyData.map((item, index) => {
                                        const revenue = Number(
                                            item.revenue || 0
                                        );
                                        const height =
                                            (revenue / maxRevenue) * 130;

                                        return (
                                            <div
                                                key={`${item.month}-${index}`}
                                                style={barItemStyle}
                                            >
                                                <small
                                                    style={{
                                                        fontSize: "11px",
                                                        fontWeight: 600,
                                                        textAlign: "center",
                                                        wordBreak: "break-word",
                                                    }}
                                                >
                                                    {revenue > 0
                                                        ? formatCurrency(
                                                              revenue
                                                          )
                                                        : "₱0"}
                                                </small>
                                                <div
                                                    title={`${item.month}: ${formatCurrency(revenue)}`}
                                                    style={{
                                                        width: "65%",
                                                        maxWidth: "55px",
                                                        height: `${Math.max(height, 4)}px`,
                                                        background: "#2563eb",
                                                        borderRadius:
                                                            "7px 7px 0 0",
                                                        transition:
                                                            "height 0.3s ease",
                                                    }}
                                                />
                                                <small
                                                    style={{
                                                        fontSize: "11px",
                                                        color: "#666",
                                                        textAlign: "center",
                                                    }}
                                                >
                                                    {item.month}
                                                </small>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        {/* NEW MEMBERS CHART */}
                        <div className="dashboard-panel">
                            <div className="panel-header">
                                <h3>New Member Registrations</h3>
                            </div>
                            <p className="text-muted">
                                New members in the selected period
                            </p>

                            {monthlyData.length === 0 ? (
                                <p className="text-center text-muted py-5">
                                    No registration data for this period.
                                </p>
                            ) : (
                                <div style={chartContainerStyle}>
                                    {monthlyData.map((item, index) => {
                                        const count = Number(
                                            item.newMembers || 0
                                        );
                                        const height =
                                            (count / maxNewMembers) * 130;

                                        return (
                                            <div
                                                key={`${item.month}-${index}`}
                                                style={barItemStyle}
                                            >
                                                <small
                                                    style={{
                                                        fontSize: "12px",
                                                        fontWeight: 600,
                                                    }}
                                                >
                                                    {count}
                                                </small>
                                                <div
                                                    title={`${item.month}: ${count} new members`}
                                                    style={{
                                                        width: "65%",
                                                        maxWidth: "55px",
                                                        height: `${Math.max(height, 4)}px`,
                                                        background: "#16a34a",
                                                        borderRadius:
                                                            "7px 7px 0 0",
                                                        transition:
                                                            "height 0.3s ease",
                                                    }}
                                                />
                                                <small
                                                    style={{
                                                        fontSize: "11px",
                                                        color: "#666",
                                                        textAlign: "center",
                                                    }}
                                                >
                                                    {item.month}
                                                </small>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* ================================== */}
            {/* REPORTS AND GYM INFORMATION */}
            {/* ================================== */}
            <div className="dashboard-bottom">
                <div className="dashboard-panel">
                    <div className="panel-header">
                        <h3>Reports</h3>
                    </div>

                    <button
                        className="action-btn"
                        onClick={() => navigate("/members")}
                    >
                        <FaFileAlt />
                        Member List
                    </button>

                    <button
                        className="action-btn"
                        onClick={() => navigate("/memberships?status=active")}
                    >
                        <FaFileAlt />
                        Active Memberships
                    </button>

                    <button
                        className="action-btn"
                        onClick={() => navigate("/memberships?status=expired")}
                    >
                        <FaFileAlt />
                        Expired Memberships
                    </button>

                    <button
                        className="action-btn"
                        onClick={() => navigate("/payments")}
                    >
                        <FaFileAlt />
                        Payment History
                    </button>
                </div>

                <div className="dashboard-panel">
                    <div className="panel-header">
                        <h3>Gym Information</h3>
                    </div>

                    <div className="overview-row">
                        <span>Status</span>
                        <strong className={gymStatusClass}>
                            {gymStatusText}
                        </strong>
                    </div>

                    <div className="overview-row">
                        <span>Business Days</span>
                        <strong>Monday - Saturday</strong>
                    </div>

                    <div className="overview-row">
                        <span>Operating Hours</span>
                        <strong>
                            {openingTime} - {closingTime}
                        </strong>
                    </div>

                    <div className="overview-row">
                        <span>Sunday</span>
                        <strong>CLOSED</strong>
                    </div>

                    <hr />

                    <div className="overview-row">
                        <span>Total Members</span>
                        <strong>{dashboard.totalMembers}</strong>
                    </div>

                    <div className="overview-row">
                        <span>Active Memberships</span>
                        <strong>{dashboard.activeMemberships}</strong>
                    </div>

                    <div className="overview-row">
                        <span>Expired Memberships</span>
                        <strong>{dashboard.expiredMemberships}</strong>
                    </div>

                    <div className="overview-row">
                        <span>Expiring Soon</span>
                        <strong>{dashboard.expiringSoon}</strong>
                    </div>

                    <div className="overview-row">
                        <span>Total Revenue</span>
                        <strong>
                            {formatCurrency(dashboard.totalRevenue)}
                        </strong>
                    </div>

                    <div className="overview-row">
                        <span>Selected Period Revenue</span>
                        <strong>{formatCurrency(periodRevenue)}</strong>
                    </div>
                </div>
            </div>

            {/* ================================== */}
            {/* MEMBERSHIP EXPIRATION ALERTS */}
            {/* ================================== */}
            <div className="dashboard-panel expiration-alerts-panel mt-4">
                <div className="panel-header d-flex justify-content-between align-items-center flex-wrap gap-2">
                    <div>
                        <h3 className="mb-1">
                            <FaClock className="me-2" />
                            Membership Expiration Alerts
                        </h3>
                        <small className="text-muted">
                            Members whose active memberships are approaching
                            expiration.
                        </small>
                    </div>
                    <span className="badge bg-warning text-dark">
                        {dashboard.expiringSoon} Expiring Soon
                    </span>
                </div>

                {dashboard.expiringMembers.length === 0 ? (
                    <div className="text-muted text-center py-4">
                        <FaClipboardCheck className="mb-2" size={22} />
                        <p className="mb-0">
                            No memberships expiring within the alert period.
                        </p>
                    </div>
                ) : (
                    <div className="table-responsive">
                        <table className="table table-hover align-middle mb-0">
                            <thead>
                                <tr>
                                    <th>Member Name</th>
                                    <th>Expiration Date</th>
                                    <th>Remaining</th>
                                </tr>
                            </thead>
                            <tbody>
                                {dashboard.expiringMembers.map((item) => {
                                    const expirationDate = item.endDate
                                        ? new Date(
                                              `${String(item.endDate).substring(0, 10)}T00:00:00`
                                          )
                                        : null;
                                    const validDate =
                                        expirationDate &&
                                        !Number.isNaN(expirationDate.getTime());
                                    const remainingDays =
                                        item.remainingDays === null ||
                                        item.remainingDays === undefined ||
                                        item.remainingDays === ""
                                            ? null
                                            : Number(item.remainingDays);

                                    return (
                                        <tr key={item.membershipID}>
                                            <td className="fw-semibold">
                                                {item.memberName ||
                                                    "Unknown Member"}
                                            </td>
                                            <td>
                                                {validDate
                                                    ? expirationDate.toLocaleDateString(
                                                          "en-PH",
                                                          {
                                                              month: "short",
                                                              day: "numeric",
                                                              year: "numeric",
                                                          }
                                                      )
                                                    : "-"}
                                            </td>
                                            <td>
                                                {Number.isFinite(
                                                    remainingDays
                                                ) ? (
                                                    <span
                                                        className={`badge ${
                                                            remainingDays <= 2
                                                                ? "bg-danger"
                                                                : "bg-warning text-dark"
                                                        }`}
                                                    >
                                                        {remainingDays <= 0
                                                            ? "Expires today"
                                                            : `${remainingDays} day(s) left`}
                                                    </span>
                                                ) : (
                                                    "-"
                                                )}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* ================================== */}
            {/* RECENT PAYMENTS (filtered by period) */}
            {/* ================================== */}
            <div className="dashboard-panel mt-4">
                <div className="panel-header">
                    <h3>Recent Payments</h3>
                    <small className="text-muted">
                        Filtered by selected period ({rangeLabel})
                    </small>
                </div>

                <div className="table-responsive">
                    <table className="table table-striped">
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Member</th>
                                <th>Amount</th>
                                <th>Date</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredPayments.length === 0 ? (
                                <tr>
                                    <td colSpan="4" className="text-center">
                                        No payments in this period.
                                    </td>
                                </tr>
                            ) : (
                                filteredPayments
                                    .slice()
                                    .sort(
                                        (a, b) =>
                                            new Date(b.paymentDate) -
                                            new Date(a.paymentDate)
                                    )
                                    .slice(0, 10)
                                    .map((payment) => (
                                        <tr key={payment.paymentID}>
                                            <td>#{payment.paymentID}</td>
                                            <td>
                                                {payment.member
                                                    ? typeof payment.member ===
                                                      "string"
                                                        ? payment.member
                                                        : `${payment.member.firstName || ""} ${payment.member.lastName || ""}`.trim()
                                                    : payment.memberName ||
                                                      `#${payment.memberID}`}
                                            </td>
                                            <td>
                                                {formatCurrency(payment.amount)}
                                            </td>
                                            <td>
                                                {payment.paymentDate
                                                    ? new Date(
                                                          payment.paymentDate
                                                      ).toLocaleDateString()
                                                    : "-"}
                                            </td>
                                        </tr>
                                    ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </DashboardLayout>
    );
}
