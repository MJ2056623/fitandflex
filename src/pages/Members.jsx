import { useEffect, useState } from "react";
import DashboardLayout from "../layouts/DashboardLayout";
import api from "../api/api";

import {
    FaUsers,
    FaUserPlus,
    FaEdit,
    FaTrash,
    FaSearch,
    FaEye,
    FaIdCard,
    FaCalendarAlt,
    FaMoneyBillWave,
    FaInfoCircle
} from "react-icons/fa";

export default function Members() {
    const emptyMember = {
        firstName: "",
        lastName: "",
        gender: "",
        birthDate: "",
        phone: "",
        email: "",
        address: ""
    };

    const [members, setMembers] = useState([]);
    const [search, setSearch] = useState("");
    const [form, setForm] = useState(emptyMember);
    const [editForm, setEditForm] = useState(emptyMember);
    const [editingId, setEditingId] = useState(null);
    const [showCreateModal, setShowCreateModal] = useState(false);

    // Detail view state
    const [selectedMember, setSelectedMember] = useState(null);
    const [detailMemberships, setDetailMemberships] = useState([]);
    const [detailPayments, setDetailPayments] = useState([]);
    const [detailPlans, setDetailPlans] = useState([]);
    const [detailLoading, setDetailLoading] = useState(false);

    useEffect(() => {
        loadMembers();
    }, []);

    async function loadMembers() {
        try {
            const res = await api.get("/Members");
            setMembers(Array.isArray(res.data) ? res.data : []);
        } catch (err) {
            console.error(err);
        }
    }

    function handleChange(e) {
        const { name, value } = e.target;

        if (name === "phone") {
            const numbersOnly = value.replace(/\D/g, "");
            if (numbersOnly.length > 11) return;
            setForm({ ...form, phone: numbersOnly });
            return;
        }

        setForm({ ...form, [name]: value });
    }

    function handleEditChange(e) {
        const { name, value } = e.target;

        if (name === "phone") {
            const numbersOnly = value.replace(/\D/g, "");
            if (numbersOnly.length > 11) return;
            setEditForm({ ...editForm, phone: numbersOnly });
            return;
        }

        setEditForm({ ...editForm, [name]: value });
    }

    function closeCreateModal() {
        setShowCreateModal(false);
        setForm({ ...emptyMember });
    }

    async function saveMember(e) {
        e.preventDefault();

        try {
            await api.post("/Members", form);
            closeCreateModal();
            await loadMembers();
        } catch (err) {
            console.error(err);
            if (err.response) {
                alert(
                    typeof err.response.data === "string"
                        ? err.response.data
                        : "Unable to add member."
                );
            } else {
                alert("Unable to add member.");
            }
        }
    }

    function editMember(member) {
        setEditingId(member.memberID);
        setEditForm({
            firstName: member.firstName || "",
            lastName: member.lastName || "",
            gender: member.gender || "",
            birthDate: member.birthDate
                ? member.birthDate.substring(0, 10)
                : "",
            phone: member.phone || "",
            email: member.email || "",
            address: member.address || ""
        });
    }

    async function updateMember(e) {
        e.preventDefault();

        try {
            await api.put(`/Members/${editingId}`, editForm);
            cancelEdit();
            await loadMembers();
            alert("Edited successfully!");
        } catch (err) {
            console.error(err);
            if (err.response) {
                alert(
                    typeof err.response.data === "string"
                        ? err.response.data
                        : "Unable to update member."
                );
            } else {
                alert("Unable to update member.");
            }
        }
    }

    function cancelEdit() {
        setEditingId(null);
        setEditForm({ ...emptyMember });
    }

    async function deleteMember(id) {
        if (!window.confirm("Delete this member?")) return;

        try {
            await api.delete(`/Members/${id}`);
            await loadMembers();
        } catch (err) {
            console.error(err);
            alert("Unable to delete member.");
        }
    }

    // ---------- MEMBER DETAILS VIEW ----------
    async function openMemberDetails(member) {
        setSelectedMember(member);
        setDetailMemberships([]);
        setDetailPayments([]);
        setDetailPlans([]);
        setDetailLoading(true);

        try {
            const [membershipRes, paymentRes, planRes] = await Promise.all([
                api.get("/Memberships"),
                api.get("/Payments"),
                api.get("/MembershipPlans")
            ]);

            const allMemberships = Array.isArray(membershipRes.data)
                ? membershipRes.data
                : [];
            const allPayments = Array.isArray(paymentRes.data)
                ? paymentRes.data
                : [];
            const allPlans = Array.isArray(planRes.data) ? planRes.data : [];

            const memberId = Number(member.memberID);

            const memberships = allMemberships.filter(
                (m) =>
                    Number(m.memberID) === memberId ||
                    Number(m.member?.memberID) === memberId
            );

            const payments = allPayments.filter(
                (p) =>
                    Number(p.memberID) === memberId ||
                    Number(p.member?.memberID) === memberId
            );

            // Sort memberships: Active first, then by end date desc
            memberships.sort((a, b) => {
                const aActive = (a.status || "").toLowerCase() === "active" ? 0 : 1;
                const bActive = (b.status || "").toLowerCase() === "active" ? 0 : 1;
                if (aActive !== bActive) return aActive - bActive;
                return String(b.endDate || "").localeCompare(String(a.endDate || ""));
            });

            // Sort payments by date desc
            payments.sort((a, b) =>
                String(b.paymentDate || "").localeCompare(String(a.paymentDate || ""))
            );

            setDetailMemberships(memberships);
            setDetailPayments(payments);
            setDetailPlans(allPlans);
        } catch (err) {
            console.error("Failed to load member details:", err);
        } finally {
            setDetailLoading(false);
        }
    }

    function closeMemberDetails() {
        setSelectedMember(null);
        setDetailMemberships([]);
        setDetailPayments([]);
        setDetailPlans([]);
    }

    function formatDate(value) {
        if (!value) return "—";
        try {
            const d = new Date(
                String(value).length <= 10
                    ? `${String(value).substring(0, 10)}T00:00:00`
                    : value
            );
            if (Number.isNaN(d.getTime())) return "—";
            return d.toLocaleDateString("en-PH", {
                year: "numeric",
                month: "short",
                day: "numeric"
            });
        } catch {
            return "—";
        }
    }

    function formatMoney(amount) {
        return `₱${Number(amount || 0).toLocaleString("en-PH", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        })}`;
    }

    function getPlanName(membership) {
        if (membership.membershipPlan?.planName) {
            return membership.membershipPlan.planName;
        }
        if (membership.plan) return membership.plan;
        const plan = detailPlans.find(
            (p) => Number(p.planID) === Number(membership.planID)
        );
        return plan?.planName || `Plan #${membership.planID ?? "—"}`;
    }

    function getPlanPrice(membership) {
        if (membership.membershipPlan?.price != null) {
            return Number(membership.membershipPlan.price);
        }
        const plan = detailPlans.find(
            (p) => Number(p.planID) === Number(membership.planID)
        );
        return plan ? Number(plan.price) : 0;
    }

    // Derived detail summaries
    function getCurrentMembership() {
        return (
            detailMemberships.find(
                (m) => (m.status || "").toLowerCase() === "active"
            ) || detailMemberships[0] || null
        );
    }

    function getTotalPaid() {
        return detailPayments.reduce(
            (sum, p) => sum + Number(p.amount || 0),
            0
        );
    }

    function getExpectedTotal() {
        return detailMemberships.reduce(
            (sum, m) => sum + getPlanPrice(m),
            0
        );
    }

    function getOutstanding() {
        const outstanding = getExpectedTotal() - getTotalPaid();
        return outstanding > 0 ? outstanding : 0;
    }

    function getPaymentStatus() {
        if (detailMemberships.length === 0 && detailPayments.length === 0) {
            return "—";
        }
        const expected = getExpectedTotal();
        const paid = getTotalPaid();
        if (expected <= 0 && paid <= 0) return "—";
        if (paid <= 0) return "Unpaid";
        if (paid >= expected) return "Paid";
        return "Partial";
    }

    function getLastPaymentDate() {
        if (detailPayments.length === 0) return "—";
        return formatDate(detailPayments[0].paymentDate);
    }

    function getDateRegistered(member) {
        return formatDate(
            member.dateRegistered ||
                member.createdAt ||
                member.registrationDate ||
                member.dateCreated ||
                null
        );
    }

    const filteredMembers = members.filter(
        (member) =>
            `${member.firstName} ${member.lastName}`
                .toLowerCase()
                .includes(search.toLowerCase()) ||
            (member.email || "")
                .toLowerCase()
                .includes(search.toLowerCase()) ||
            (member.phone || "")
                .toLowerCase()
                .includes(search.toLowerCase())
    );

    const modalOverlayStyle = {
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(0,0,0,0.55)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 1050,
        padding: "24px",
        overflowY: "auto"
    };

    const modalStyle = {
        width: "100%",
        maxWidth: "850px",
        maxHeight: "90vh",
        overflowY: "auto",
        backgroundColor: "#fff",
        borderRadius: "12px",
        padding: "28px",
        boxShadow: "0 12px 40px rgba(0,0,0,0.2)"
    };

    const detailModalStyle = {
        ...modalStyle,
        maxWidth: "960px"
    };

    function InfoCard({ label, value }) {
        return (
            <div className="col-md-6 col-lg-4">
                <div className="border rounded p-3 h-100 bg-light">
                    <small className="text-muted d-block mb-1">{label}</small>
                    <strong style={{ wordBreak: "break-word" }}>
                        {value ?? "—"}
                    </strong>
                </div>
            </div>
        );
    }

    function SectionTitle({ icon, title }) {
        return (
            <h5
                className="d-flex align-items-center gap-2 mt-4 mb-3"
                style={{ color: "#081C45", fontWeight: 700 }}
            >
                {icon}
                {title}
            </h5>
        );
    }

    const currentMembership = selectedMember ? getCurrentMembership() : null;
    const paymentStatus = selectedMember ? getPaymentStatus() : "—";

    return (
        <DashboardLayout>
            {/* PAGE HEADING AND ADD BUTTON */}
            <div className="dashboard-header d-flex justify-content-between align-items-center flex-wrap gap-3 mb-4">
                <div>
                    <h1>Members</h1>
                    <p>Manage all registered gym members.</p>
                </div>

                <button
                    type="button"
                    className="btn btn-dark"
                    onClick={() => setShowCreateModal(true)}
                >
                    <FaUserPlus className="me-2" />
                    Add Member
                </button>
            </div>

            {/* ADD MEMBER MODAL */}
            {showCreateModal && (
                <div style={modalOverlayStyle} onClick={closeCreateModal}>
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-label="Add Member"
                        style={modalStyle}
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="panel-title mb-4">
                            <h4 className="mb-0">
                                <FaUserPlus className="me-2" />
                                Add New Member
                            </h4>
                        </div>

                        <form onSubmit={saveMember}>
                            <div className="mb-3">
                                <label className="form-label">First Name</label>
                                <input
                                    type="text"
                                    className="form-control"
                                    placeholder="First Name"
                                    name="firstName"
                                    value={form.firstName}
                                    onChange={handleChange}
                                    required
                                />
                            </div>

                            <div className="mb-3">
                                <label className="form-label">Last Name</label>
                                <input
                                    type="text"
                                    className="form-control"
                                    placeholder="Last Name"
                                    name="lastName"
                                    value={form.lastName}
                                    onChange={handleChange}
                                    required
                                />
                            </div>

                            <div className="mb-3">
                                <label className="form-label">Gender</label>
                                <select
                                    className="form-select"
                                    name="gender"
                                    value={form.gender}
                                    onChange={handleChange}
                                    required
                                >
                                    <option value="">Select Gender</option>
                                    <option value="Male">Male</option>
                                    <option value="Female">Female</option>
                                </select>
                            </div>

                            <div className="mb-3">
                                <label className="form-label">Birth Date</label>
                                <input
                                    type="date"
                                    className="form-control"
                                    name="birthDate"
                                    value={form.birthDate}
                                    onChange={handleChange}
                                    required
                                />
                            </div>

                            <div className="mb-3">
                                <label className="form-label">Phone Number</label>
                                <input
                                    type="tel"
                                    className="form-control"
                                    placeholder="09XXXXXXXXX"
                                    name="phone"
                                    value={form.phone}
                                    onChange={handleChange}
                                    maxLength="11"
                                    pattern="09[0-9]{9}"
                                    title="Phone number must contain exactly 11 digits and start with 09."
                                    required
                                />
                            </div>

                            <div className="mb-3">
                                <label className="form-label">Email Address</label>
                                <input
                                    type="email"
                                    className="form-control"
                                    placeholder="Email Address"
                                    name="email"
                                    value={form.email}
                                    onChange={handleChange}
                                    required
                                />
                            </div>

                            <div className="mb-4">
                                <label className="form-label">
                                    Complete Address
                                </label>
                                <input
                                    type="text"
                                    className="form-control"
                                    placeholder="Complete Address"
                                    name="address"
                                    value={form.address}
                                    onChange={handleChange}
                                    required
                                />
                            </div>

                            <div className="d-flex justify-content-end gap-2 border-top pt-3">
                                <button type="submit" className="btn btn-dark">
                                    <FaUserPlus className="me-2" />
                                    Add Member
                                </button>
                                <button
                                    type="button"
                                    className="btn btn-secondary"
                                    onClick={closeCreateModal}
                                >
                                    Close
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* MEMBERS TABLE */}
            <div className="dashboard-panel">
                <div className="panel-title d-flex justify-content-between align-items-center flex-wrap gap-3">
                    <span>
                        <FaUsers className="me-2" />
                        Registered Members
                    </span>

                    <div style={{ width: "100%", maxWidth: "320px" }}>
                        <div className="input-group">
                            <span className="input-group-text">
                                <FaSearch />
                            </span>
                            <input
                                className="form-control"
                                placeholder="Search member..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                            />
                        </div>
                    </div>
                </div>

                <div className="table-responsive">
                    <table className="table align-middle">
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Full Name</th>
                                <th>Gender</th>
                                <th>Email</th>
                                <th>Phone</th>
                                <th>Address</th>
                                <th>Status</th>
                                <th style={{ width: "160px" }}>Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredMembers.length === 0 ? (
                                <tr>
                                    <td colSpan="8" className="text-center py-4">
                                        No members found.
                                    </td>
                                </tr>
                            ) : (
                                filteredMembers.map((member) => (
                                    <tr key={member.memberID}>
                                        <td>{member.memberID}</td>
                                        <td>
                                            <strong>
                                                {member.firstName}{" "}
                                                {member.lastName}
                                            </strong>
                                        </td>
                                        <td>{member.gender}</td>
                                        <td>{member.email}</td>
                                        <td>{member.phone}</td>
                                        <td
                                            style={{
                                                maxWidth: "250px",
                                                whiteSpace: "normal"
                                            }}
                                        >
                                            {member.address}
                                        </td>
                                        <td>
                                            <span
                                                className={`badge ${
                                                    (member.status || "")
                                                        .toLowerCase() ===
                                                    "active"
                                                        ? "bg-success"
                                                        : "bg-danger"
                                                }`}
                                                style={{
                                                    padding: "5px 10px",
                                                    borderRadius: "6px",
                                                    fontSize: "12px",
                                                    fontWeight: 600,
                                                    color: "#fff"
                                                }}
                                            >
                                                {member.status || "Inactive"}
                                            </span>
                                        </td>
                                        <td>
                                            <button
                                                type="button"
                                                className="btn btn-secondary btn-sm me-1"
                                                onClick={() =>
                                                    openMemberDetails(member)
                                                }
                                                title="View Member Information"
                                                aria-label="View Member Information"
                                            >
                                                <FaEye />
                                            </button>
                                            <button
                                                type="button"
                                                className="btn btn-primary btn-sm me-1"
                                                onClick={() =>
                                                    editMember(member)
                                                }
                                                title="Edit Member"
                                            >
                                                <FaEdit />
                                            </button>
                                            <button
                                                type="button"
                                                className="btn btn-danger btn-sm"
                                                onClick={() =>
                                                    deleteMember(
                                                        member.memberID
                                                    )
                                                }
                                                title="Delete Member"
                                                aria-label="Delete Member"
                                            >
                                                <FaTrash />
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* ========== MEMBER INFORMATION / DETAILS MODAL ========== */}
            {selectedMember && (
                <div style={modalOverlayStyle} onClick={closeMemberDetails}>
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-label="Member Information"
                        style={detailModalStyle}
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="d-flex justify-content-between align-items-center mb-2">
                            <h4 className="mb-0" style={{ color: "#081C45" }}>
                                <FaUsers className="me-2" />
                                Member Information
                            </h4>
                            <button
                                type="button"
                                className="btn-close"
                                aria-label="Close"
                                onClick={closeMemberDetails}
                            />
                        </div>
                        <p className="text-muted mb-3">
                            Complete profile for{" "}
                            <strong>
                                {selectedMember.firstName}{" "}
                                {selectedMember.lastName}
                            </strong>
                            . View only — no changes are made to records.
                        </p>

                        {detailLoading ? (
                            <div className="text-center py-5 text-muted">
                                Loading membership and payment records...
                            </div>
                        ) : (
                            <>
                                {/* A. PERSONAL INFORMATION */}
                                <SectionTitle
                                    icon={<FaIdCard />}
                                    title="A. Personal Information"
                                />
                                <div className="row g-3">
                                    <InfoCard
                                        label="Member ID"
                                        value={selectedMember.memberID}
                                    />
                                    <InfoCard
                                        label="First Name"
                                        value={selectedMember.firstName}
                                    />
                                    <InfoCard
                                        label="Last Name"
                                        value={selectedMember.lastName}
                                    />
                                    <InfoCard
                                        label="Gender"
                                        value={selectedMember.gender}
                                    />
                                    <InfoCard
                                        label="Birth Date"
                                        value={formatDate(
                                            selectedMember.birthDate
                                        )}
                                    />
                                    <InfoCard
                                        label="Phone Number"
                                        value={selectedMember.phone}
                                    />
                                    <InfoCard
                                        label="Email Address"
                                        value={selectedMember.email}
                                    />
                                    <InfoCard
                                        label="Complete Address"
                                        value={selectedMember.address}
                                    />
                                </div>

                                {/* B. MEMBERSHIP INFORMATION */}
                                <SectionTitle
                                    icon={<FaCalendarAlt />}
                                    title="B. Membership Information"
                                />
                                <div className="row g-3 mb-3">
                                    <InfoCard
                                        label="Current Membership Plan"
                                        value={
                                            currentMembership
                                                ? getPlanName(currentMembership)
                                                : "None"
                                        }
                                    />
                                    <InfoCard
                                        label="Membership Start Date"
                                        value={
                                            currentMembership
                                                ? formatDate(
                                                      currentMembership.startDate
                                                  )
                                                : "—"
                                        }
                                    />
                                    <InfoCard
                                        label="Membership Expiration Date"
                                        value={
                                            currentMembership
                                                ? formatDate(
                                                      currentMembership.endDate
                                                  )
                                                : "—"
                                        }
                                    />
                                    <InfoCard
                                        label="Membership Status"
                                        value={
                                            currentMembership?.status ||
                                            selectedMember.status ||
                                            "—"
                                        }
                                    />
                                    <InfoCard
                                        label="Total Number of Memberships"
                                        value={detailMemberships.length}
                                    />
                                </div>

                                <h6 className="fw-semibold mb-2">
                                    Membership Renewal History
                                </h6>
                                <div className="table-responsive mb-2">
                                    <table className="table table-sm table-bordered align-middle mb-0">
                                        <thead className="table-light">
                                            <tr>
                                                <th>ID</th>
                                                <th>Plan</th>
                                                <th>Start</th>
                                                <th>End</th>
                                                <th>Status</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {detailMemberships.length === 0 ? (
                                                <tr>
                                                    <td
                                                        colSpan="5"
                                                        className="text-center text-muted py-3"
                                                    >
                                                        No membership records
                                                        found.
                                                    </td>
                                                </tr>
                                            ) : (
                                                detailMemberships.map((m) => (
                                                    <tr key={m.membershipID}>
                                                        <td>
                                                            #{m.membershipID}
                                                        </td>
                                                        <td>
                                                            {getPlanName(m)}
                                                        </td>
                                                        <td>
                                                            {formatDate(
                                                                m.startDate
                                                            )}
                                                        </td>
                                                        <td>
                                                            {formatDate(
                                                                m.endDate
                                                            )}
                                                        </td>
                                                        <td>
                                                            <span
                                                                className={`badge ${
                                                                    (
                                                                        m.status ||
                                                                        ""
                                                                    ).toLowerCase() ===
                                                                    "active"
                                                                        ? "bg-success"
                                                                        : "bg-secondary"
                                                                }`}
                                                            >
                                                                {m.status ||
                                                                    "—"}
                                                            </span>
                                                        </td>
                                                    </tr>
                                                ))
                                            )}
                                        </tbody>
                                    </table>
                                </div>

                                {/* C. PAYMENT INFORMATION */}
                                <SectionTitle
                                    icon={<FaMoneyBillWave />}
                                    title="C. Payment Information"
                                />
                                <div className="row g-3 mb-3">
                                    <InfoCard
                                        label="Total Payment Made"
                                        value={formatMoney(getTotalPaid())}
                                    />
                                    <InfoCard
                                        label="Total Outstanding Balance"
                                        value={formatMoney(getOutstanding())}
                                    />
                                    <InfoCard
                                        label="Payment Status"
                                        value={paymentStatus}
                                    />
                                    <InfoCard
                                        label="Last Payment Date"
                                        value={getLastPaymentDate()}
                                    />
                                    <InfoCard
                                        label="Payment Method"
                                        value={
                                            detailPayments[0]?.paymentMethod ||
                                            detailPayments[0]?.method ||
                                            "—"
                                        }
                                    />
                                </div>

                                <h6 className="fw-semibold mb-2">
                                    Payment History
                                </h6>
                                <div className="table-responsive mb-2">
                                    <table className="table table-sm table-bordered align-middle mb-0">
                                        <thead className="table-light">
                                            <tr>
                                                <th>ID</th>
                                                <th>Amount</th>
                                                <th>Date</th>
                                                <th>Membership</th>
                                                <th>Method</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {detailPayments.length === 0 ? (
                                                <tr>
                                                    <td
                                                        colSpan="5"
                                                        className="text-center text-muted py-3"
                                                    >
                                                        No payment records
                                                        found.
                                                    </td>
                                                </tr>
                                            ) : (
                                                detailPayments.map((p) => (
                                                    <tr key={p.paymentID}>
                                                        <td>
                                                            #{p.paymentID}
                                                        </td>
                                                        <td>
                                                            {formatMoney(
                                                                p.amount
                                                            )}
                                                        </td>
                                                        <td>
                                                            {formatDate(
                                                                p.paymentDate
                                                            )}
                                                        </td>
                                                        <td>
                                                            {p.membership
                                                                ?.membershipPlan
                                                                ?.planName ||
                                                                p.membership
                                                                    ?.plan ||
                                                                (p.membershipID
                                                                    ? `#${p.membershipID}`
                                                                    : "—")}
                                                        </td>
                                                        <td>
                                                            {p.paymentMethod ||
                                                                p.method ||
                                                                "—"}
                                                        </td>
                                                    </tr>
                                                ))
                                            )}
                                        </tbody>
                                    </table>
                                </div>

                                {/* D. ADDITIONAL INFORMATION */}
                                <SectionTitle
                                    icon={<FaInfoCircle />}
                                    title="D. Additional Information"
                                />
                                <div className="row g-3">
                                    <InfoCard
                                        label="Date Registered"
                                        value={getDateRegistered(
                                            selectedMember
                                        )}
                                    />
                                    <InfoCard
                                        label="Account Status"
                                        value={
                                            selectedMember.status || "Inactive"
                                        }
                                    />
                                    <InfoCard
                                        label="Total Visits / Attendance"
                                        value={
                                            selectedMember.totalVisits ??
                                            selectedMember.attendanceCount ??
                                            "—"
                                        }
                                    />
                                </div>
                            </>
                        )}

                        <div className="text-end mt-4 border-top pt-3">
                            <button
                                type="button"
                                className="btn btn-secondary"
                                onClick={closeMemberDetails}
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* EDIT MEMBER MODAL */}
            {editingId !== null && (
                <div style={modalOverlayStyle} onClick={cancelEdit}>
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-label="Edit Member"
                        style={modalStyle}
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="panel-title mb-4">
                            <h4 className="mb-0">
                                <FaEdit className="me-2" />
                                Edit Member
                            </h4>
                        </div>

                        <form onSubmit={updateMember}>
                            <div className="mb-3">
                                <label className="form-label">First Name</label>
                                <input
                                    type="text"
                                    className="form-control"
                                    name="firstName"
                                    value={editForm.firstName}
                                    onChange={handleEditChange}
                                    required
                                />
                            </div>

                            <div className="mb-3">
                                <label className="form-label">Last Name</label>
                                <input
                                    type="text"
                                    className="form-control"
                                    name="lastName"
                                    value={editForm.lastName}
                                    onChange={handleEditChange}
                                    required
                                />
                            </div>

                            <div className="mb-3">
                                <label className="form-label">Gender</label>
                                <select
                                    className="form-select"
                                    name="gender"
                                    value={editForm.gender}
                                    onChange={handleEditChange}
                                    required
                                >
                                    <option value="">Select Gender</option>
                                    <option value="Male">Male</option>
                                    <option value="Female">Female</option>
                                </select>
                            </div>

                            <div className="mb-3">
                                <label className="form-label">Birth Date</label>
                                <input
                                    type="date"
                                    className="form-control"
                                    name="birthDate"
                                    value={editForm.birthDate}
                                    onChange={handleEditChange}
                                    required
                                />
                            </div>

                            <div className="mb-3">
                                <label className="form-label">Phone Number</label>
                                <input
                                    type="tel"
                                    className="form-control"
                                    placeholder="09XXXXXXXXX"
                                    name="phone"
                                    value={editForm.phone}
                                    onChange={handleEditChange}
                                    maxLength="11"
                                    pattern="09[0-9]{9}"
                                    title="Phone number must contain exactly 11 digits and start with 09."
                                    required
                                />
                            </div>

                            <div className="mb-3">
                                <label className="form-label">Email Address</label>
                                <input
                                    type="email"
                                    className="form-control"
                                    name="email"
                                    value={editForm.email}
                                    onChange={handleEditChange}
                                    required
                                />
                            </div>

                            <div className="mb-4">
                                <label className="form-label">
                                    Complete Address
                                </label>
                                <input
                                    type="text"
                                    className="form-control"
                                    name="address"
                                    value={editForm.address}
                                    onChange={handleEditChange}
                                    required
                                />
                            </div>

                            <div className="d-flex justify-content-end gap-2 border-top pt-3">
                                <button type="submit" className="btn btn-dark">
                                    <FaEdit className="me-2" />
                                    Update Member
                                </button>
                                <button
                                    type="button"
                                    className="btn btn-secondary"
                                    onClick={cancelEdit}
                                >
                                    Close
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </DashboardLayout>
    );
}
