import { useEffect, useState } from "react";
import DashboardLayout from "../layouts/DashboardLayout";
import api from "../api/api";
import {
    FaClipboardList,
    FaPlus,
    FaEdit,
    FaTrash,
    FaSearch
} from "react-icons/fa";
import "../styles/form.css";
import { isAdminRole } from "../utils/roles";

// Default unit prices — auto-filled, but always editable by admin
const MONTHLY_UNIT_PRICE = 3000; // ₱ per month (Monthly & Yearly)
const WALK_IN_PRICE = 100;       // ₱ Walk-in

const emptyPlan = {
    planName: "",
    durationMonths: "",
    price: ""
};

export default function MembershipPlans() {
    const isAdmin = isAdminRole(localStorage.getItem("role"));

    const [plans, setPlans] = useState([]);
    const [search, setSearch] = useState("");
    const [form, setForm] = useState({ ...emptyPlan });
    const [editForm, setEditForm] = useState({ ...emptyPlan });
    const [editingId, setEditingId] = useState(null);
    const [showCreateModal, setShowCreateModal] = useState(false);

    useEffect(() => {
        loadPlans();
    }, []);

    async function loadPlans() {
        try {
            const res = await api.get("/MembershipPlans");
            setPlans(Array.isArray(res.data) ? res.data : []);
        } catch (err) {
            console.error(err);
            alert("Unable to load membership plans.");
        }
    }

    /** Suggest a default price based on plan type + duration */
    function getDefaultPrice(planName, durationMonths) {
        if (planName === "Walk-in") return WALK_IN_PRICE;

        const duration = Number(durationMonths);
        if (
            (planName === "Monthly" || planName === "Yearly") &&
            duration > 0
        ) {
            return duration * MONTHLY_UNIT_PRICE;
        }

        return "";
    }

    // ---------- ADD FORM ----------
    function handleChange(e) {
        const { name, value } = e.target;

        if (name === "planName") {
            if (value === "Walk-in") {
                setForm({
                    planName: "Walk-in",
                    durationMonths: "0",
                    price: WALK_IN_PRICE
                });
            } else {
                // Monthly / Yearly — clear duration & price until duration is chosen
                setForm({
                    planName: value,
                    durationMonths: "",
                    price: ""
                });
            }
            return;
        }

        if (name === "durationMonths") {
            setForm((prev) => ({
                ...prev,
                durationMonths: value,
                // Auto-fill suggested price; user can still edit it
                price: getDefaultPrice(prev.planName, value)
            }));
            return;
        }

        // price (and any other field) — always editable
        setForm((prev) => ({
            ...prev,
            [name]: value
        }));
    }

    function resetAddForm() {
        setForm({ ...emptyPlan });
    }

    function closeCreateModal() {
        setShowCreateModal(false);
        resetAddForm();
    }

    async function savePlan(e) {
        e.preventDefault();

        if (!form.planName) {
            alert("Please select a membership type.");
            return;
        }

        if (form.planName !== "Walk-in" && !form.durationMonths) {
            alert("Please select a duration.");
            return;
        }

        if (
            form.price === "" ||
            form.price === null ||
            form.price === undefined ||
            Number(form.price) < 0
        ) {
            alert("Please enter a valid price.");
            return;
        }

        try {
            const payload = {
                planName: form.planName,
                durationMonths:
                    form.planName === "Walk-in"
                        ? 0
                        : Number(form.durationMonths),
                price: Number(form.price)
            };

            await api.post("/MembershipPlans", payload);

            alert("Membership plan added successfully.");
            closeCreateModal();
            await loadPlans();
        } catch (err) {
            console.error(err);
            const message =
                typeof err.response?.data === "string"
                    ? err.response.data
                    : "Unable to add membership plan.";
            alert(message);
        }
    }

    // ---------- EDIT FORM ----------
    function editPlan(plan) {
        setEditingId(plan.planID);
        setEditForm({
            planName: plan.planName,
            durationMonths:
                plan.planName === "Walk-in"
                    ? "0"
                    : String(plan.durationMonths ?? ""),
            price: plan.price
        });
    }

    function handleEditChange(e) {
        const { name, value } = e.target;

        if (name === "planName") {
            if (value === "Walk-in") {
                setEditForm({
                    planName: "Walk-in",
                    durationMonths: "0",
                    price: WALK_IN_PRICE
                });
            } else {
                setEditForm({
                    planName: value,
                    durationMonths: "",
                    price: ""
                });
            }
            return;
        }

        if (name === "durationMonths") {
            setEditForm((prev) => ({
                ...prev,
                durationMonths: value,
                // Re-suggest price when duration changes; admin can still override
                price: getDefaultPrice(prev.planName, value)
            }));
            return;
        }

        // price is always free to edit
        setEditForm((prev) => ({
            ...prev,
            [name]: value
        }));
    }

    async function updatePlan(e) {
        e.preventDefault();

        if (editingId === null) return;

        if (!editForm.planName) {
            alert("Please select a membership type.");
            return;
        }

        if (editForm.planName !== "Walk-in" && !editForm.durationMonths) {
            alert("Please select a duration.");
            return;
        }

        if (
            editForm.price === "" ||
            editForm.price === null ||
            editForm.price === undefined ||
            Number(editForm.price) < 0
        ) {
            alert("Please enter a valid price.");
            return;
        }

        try {
            const payload = {
                planName: editForm.planName,
                durationMonths:
                    editForm.planName === "Walk-in"
                        ? 0
                        : Number(editForm.durationMonths),
                price: Number(editForm.price)
            };

            await api.put(`/MembershipPlans/${editingId}`, payload);

            alert("Membership plan updated successfully.");
            cancelEdit();
            await loadPlans();
        } catch (err) {
            console.error(err);
            const message =
                typeof err.response?.data === "string"
                    ? err.response.data
                    : "Unable to update membership plan.";
            alert(message);
        }
    }

    function cancelEdit() {
        setEditingId(null);
        setEditForm({ ...emptyPlan });
    }

    // ---------- DELETE ----------
    async function deletePlan(id) {
        if (!window.confirm("Delete this membership plan?")) return;

        try {
            // Prevent deleting a plan that is still referenced by memberships
            const membershipRes = await api.get("/Memberships");
            const memberships = Array.isArray(membershipRes.data)
                ? membershipRes.data
                : [];
            const hasReferences = memberships.some((membership) => {
                const referencedPlanId =
                    membership.planID ?? membership.membershipPlan?.planID;
                return Number(referencedPlanId) === Number(id);
            });

            if (hasReferences) {
                alert(
                    "This plan cannot be deleted because it is referenced by existing memberships."
                );
                return;
            }

            await api.delete(`/MembershipPlans/${id}`);
            await loadPlans();
            alert("Membership plan deleted successfully.");
        } catch (err) {
            console.error(err);
            const message =
                typeof err.response?.data === "string"
                    ? err.response.data
                    : "Unable to verify membership references or delete this plan. No changes were made.";
            alert(message);
        }
    }

    const filteredPlans = plans.filter((plan) =>
        `${plan.planName} ${plan.durationMonths} ${plan.price}`
            .toLowerCase()
            .includes(search.toLowerCase())
    );

    // ---------- Shared modal styles ----------
    const overlayStyle = {
        position: "fixed",
        inset: 0,
        zIndex: 1050,
        backgroundColor: "rgba(0,0,0,0.55)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "24px",
        overflowY: "auto"
    };

    const modalStyle = {
        width: "100%",
        maxWidth: "520px",
        maxHeight: "90vh",
        overflowY: "auto",
        backgroundColor: "#fff",
        borderRadius: "16px",
        padding: "28px",
        boxShadow: "0 12px 40px rgba(0,0,0,0.2)"
    };

    /**
     * Shared form fields for Add & Edit.
     * Price is ALWAYS editable; defaults are only suggestions.
     */
    function PlanFields({ values, onChange }) {
        return (
            <>
                <div className="mb-3">
                    <label className="form-label">Plan Name</label>
                    <select
                        className="form-select"
                        name="planName"
                        value={values.planName}
                        onChange={onChange}
                        required
                    >
                        <option value="">Select Plan</option>
                        <option value="Monthly">Monthly</option>
                        <option value="Yearly">Yearly</option>
                        <option value="Walk-in">Walk-in</option>
                    </select>
                </div>

                <div className="mb-3">
                    <label className="form-label">Duration</label>
                    <select
                        className="form-select"
                        name="durationMonths"
                        value={values.durationMonths}
                        onChange={onChange}
                        disabled={
                            !values.planName || values.planName === "Walk-in"
                        }
                        required={values.planName !== "Walk-in"}
                    >
                        <option value="">Select Duration</option>

                        {values.planName === "Monthly" &&
                            Array.from({ length: 12 }, (_, i) => i + 1).map(
                                (n) => (
                                    <option key={n} value={n}>
                                        {n} {n === 1 ? "Month" : "Months"}
                                    </option>
                                )
                            )}

                        {values.planName === "Yearly" &&
                            [12, 24, 36, 48, 60].map((n) => (
                                <option key={n} value={n}>
                                    {n} Months
                                </option>
                            ))}

                        {values.planName === "Walk-in" && (
                            <option value="0">Walk-in (0 months)</option>
                        )}
                    </select>
                </div>

                <div className="mb-4">
                    <label className="form-label">Price (₱)</label>
                    <input
                        type="number"
                        className="form-control"
                        name="price"
                        value={values.price}
                        onChange={onChange}
                        min="0"
                        step="0.01"
                        required
                        placeholder="Auto-filled — you can edit"
                    />
                    <small className="text-muted">
                        {values.planName === "Walk-in"
                            ? `Default Walk-in price is ₱${WALK_IN_PRICE}. You can change it.`
                            : values.planName
                              ? `Suggested: ₱${MONTHLY_UNIT_PRICE} × duration. You can change it before saving.`
                              : "Select a plan and duration to auto-fill the price."}
                    </small>
                </div>
            </>
        );
    }

    function formatDuration(plan) {
        if (plan.planName === "Walk-in" || Number(plan.durationMonths) === 0) {
            return "0 month(s)";
        }
        const months = Number(plan.durationMonths);
        return `${months} month(s)`;
    }

    function formatPrice(price) {
        return `₱${Number(price).toLocaleString("en-PH", {
            minimumFractionDigits: 0,
            maximumFractionDigits: 2
        })}`;
    }

    return (
        <DashboardLayout>
            {/* PAGE HEADER */}
            <div className="page-header">
                <div>
                    <h1>
                        <FaClipboardList className="me-2" />
                        Membership Plans
                    </h1>
                    <p>Manage available gym membership plans.</p>
                </div>

                {isAdmin && (
                    <button
                        type="button"
                        className="btn btn-dark"
                        onClick={() => setShowCreateModal(true)}
                    >
                        <FaPlus className="me-2" />
                        Add Plan
                    </button>
                )}
            </div>

            {/* ADD PLAN MODAL */}
            {showCreateModal && isAdmin && (
                <div style={overlayStyle} onClick={closeCreateModal}>
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-label="Add Membership Plan"
                        style={modalStyle}
                        onClick={(e) => e.stopPropagation()}
                    >
                        <h4 className="mb-4">
                            <FaPlus className="me-2" />
                            Add Membership Plan
                        </h4>

                        <form onSubmit={savePlan}>
                            <PlanFields values={form} onChange={handleChange} />

                            <div className="d-flex justify-content-end gap-2 border-top pt-3">
                                <button type="submit" className="btn btn-dark">
                                    <FaPlus className="me-2" />
                                    Add Plan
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

            {/* PLANS TABLE */}
            <div className="page-card">
                <div className="card-header-custom">
                    <h4>
                        <FaClipboardList className="me-2" />
                        Membership Plans
                    </h4>

                    <div className="search-box">
                        <FaSearch className="search-icon" />
                        <input
                            className="form-control"
                            type="search"
                            placeholder="Search plan..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            aria-label="Search plans"
                        />
                    </div>
                </div>

                <div className="table-responsive">
                    <table className="table custom-table align-middle">
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Plan Name</th>
                                <th>Duration</th>
                                <th>Price</th>
                                <th>Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredPlans.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan="5"
                                        className="text-center py-5 text-muted"
                                    >
                                        No membership plans found.
                                    </td>
                                </tr>
                            ) : (
                                filteredPlans.map((plan) => (
                                    <tr key={plan.planID}>
                                        <td>{plan.planID}</td>
                                        <td>
                                            <strong>{plan.planName}</strong>
                                        </td>
                                        <td>{formatDuration(plan)}</td>
                                        <td>
                                            <strong>
                                                {formatPrice(plan.price)}
                                            </strong>
                                        </td>
                                        <td>
                                            {isAdmin && (
                                                <div className="d-flex gap-2">
                                                    <button
                                                        type="button"
                                                        className="btn btn-warning btn-sm"
                                                        onClick={() =>
                                                            editPlan(plan)
                                                        }
                                                        title="Edit Plan"
                                                        aria-label="Edit Plan"
                                                    >
                                                        <FaEdit />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        className="btn btn-danger btn-sm"
                                                        onClick={() =>
                                                            deletePlan(
                                                                plan.planID
                                                            )
                                                        }
                                                        title="Delete Plan"
                                                        aria-label="Delete Plan"
                                                    >
                                                        <FaTrash />
                                                    </button>
                                                </div>
                                            )}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* EDIT PLAN MODAL */}
            {editingId !== null && isAdmin && (
                <div style={overlayStyle} onClick={cancelEdit}>
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-label="Edit Membership Plan"
                        style={modalStyle}
                        onClick={(e) => e.stopPropagation()}
                    >
                        <h4 className="mb-4">
                            <FaEdit className="me-2" />
                            Edit Membership Plan
                        </h4>

                        <form onSubmit={updatePlan}>
                            <PlanFields
                                values={editForm}
                                onChange={handleEditChange}
                            />

                            <div className="d-flex justify-content-end gap-2 border-top pt-3">
                                <button type="submit" className="btn btn-dark">
                                    <FaEdit className="me-2" />
                                    Update Plan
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
