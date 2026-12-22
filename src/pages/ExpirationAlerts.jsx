
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import DashboardLayout from "../layouts/DashboardLayout";
import api from "../api/api";
import { FaBell, FaCalendarAlt, FaClock, FaSearch, FaSyncAlt, FaUsers } from "react-icons/fa";

function formatDate(value) {
    if (!value) return "—";
    const date = new Date(`${String(value).substring(0, 10)}T00:00:00`);
    if (Number.isNaN(date.getTime())) return "—";
    return date.toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric" });
}

export default function ExpirationAlerts() {
    const navigate = useNavigate();
    const [members, setMembers] = useState([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [lastUpdated, setLastUpdated] = useState(null);

    async function loadAlerts() {
        setLoading(true);
        setError("");
        try {
            // Use the same server-calculated alert list as the Dashboard.
            const response = await api.get("/Dashboard");
            setMembers(Array.isArray(response.data?.expiringMembers) ? response.data.expiringMembers : []);
            setLastUpdated(new Date());
        } catch (err) {
            console.error("Expiration alerts loading error:", err);
            setError("Unable to load expiration alerts. Please try again.");
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => { loadAlerts(); }, []);

    const filteredMembers = useMemo(() => {
        const query = search.trim().toLowerCase();
        return [...members]
            .filter((item) => !query || String(item.memberName || "").toLowerCase().includes(query))
            .sort((a, b) => Number(a.remainingDays ?? 9999) - Number(b.remainingDays ?? 9999));
    }, [members, search]);

    return (
        <DashboardLayout>
            <div className="page-header">
                <div>
                    <h1>Expiration Alerts</h1>
                    <p>Monitor memberships that are approaching their expiration dates.</p>
                </div>
                <button className="btn btn-outline-primary" onClick={loadAlerts} disabled={loading}>
                    <FaSyncAlt className={`me-2 ${loading ? "fa-spin" : ""}`} /> Refresh
                </button>
            </div>

            <div className="row g-3 mb-4">
                <div className="col-sm-6 col-xl-4">
                    <div className="page-card h-100 d-flex align-items-center gap-3">
                        <div className="rounded-circle bg-warning-subtle text-warning p-3"><FaBell size={22} /></div>
                        <div><small className="text-muted d-block">Expiring soon</small><strong className="fs-3">{members.length}</strong></div>
                    </div>
                </div>
                <div className="col-sm-6 col-xl-4">
                    <div className="page-card h-100 d-flex align-items-center gap-3">
                        <div className="rounded-circle bg-primary-subtle text-primary p-3"><FaUsers size={22} /></div>
                        <div><small className="text-muted d-block">Members to follow up</small><strong className="fs-3">{members.length}</strong></div>
                    </div>
                </div>
            </div>

            <div className="page-card">
                <div className="card-header-custom">
                    <div>
                        <h4><FaCalendarAlt className="me-2" />Upcoming Membership Expirations</h4>
                        <p className="text-muted mb-0 mt-2">Automatically populated from membership records.</p>
                    </div>
                    <div className="search-box">
                        <FaSearch className="search-icon" />
                        <input className="form-control" type="search" placeholder="Search member name..." value={search} onChange={(event) => setSearch(event.target.value)} aria-label="Search member name" />
                    </div>
                </div>

                {error && <div className="alert alert-danger" role="alert">{error}</div>}
                {loading ? (
                    <div className="text-center py-5 text-muted">Loading expiration alerts...</div>
                ) : (
                    <div className="table-responsive">
                        <table className="table table-hover align-middle">
                            <thead><tr><th>Member Name</th><th>Expiration Date</th><th>Remaining</th><th>Alert Status</th><th className="text-end">Action</th></tr></thead>
                            <tbody>
                                {filteredMembers.length === 0 ? (
                                    <tr><td colSpan="5" className="text-center py-5">
                                        <FaClock className="text-muted mb-2" size={24} />
                                        <div className="fw-semibold">{search ? "No matching members found." : "No memberships expiring soon."}</div>
                                        <small className="text-muted">{search ? "Try a different member name." : "There are no memberships due to expire in the current alert period."}</small>
                                    </td></tr>
                                ) : filteredMembers.map((item) => {
                                    const days = Number(item.remainingDays ?? 0);
                                    const urgent = days <= 2;
                                    return (
                                        <tr key={item.membershipID}>
                                            <td className="fw-semibold">{item.memberName || "Unknown member"}</td>
                                            <td>{formatDate(item.endDate)}</td>
                                            <td>{days === 0 ? "Today" : `${days} day${days === 1 ? "" : "s"}`}</td>
                                            <td><span className={`badge ${urgent ? "bg-danger" : "bg-warning text-dark"}`}>{days === 0 ? "Expires today" : urgent ? "Urgent" : "Expiring soon"}</span></td>
                                            <td className="text-end"><button className="btn btn-sm btn-outline-primary" onClick={() => navigate("/memberships")}>View Membership</button></td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
                <div className="text-muted small mt-3">{lastUpdated ? `Last updated: ${lastUpdated.toLocaleTimeString("en-PH")}` : ""}</div>
            </div>
        </DashboardLayout>
    );
}
