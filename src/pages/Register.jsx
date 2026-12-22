
import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
    FaLock,
    FaEnvelope,
    FaUserShield,
    FaEye,
    FaEyeSlash
} from "react-icons/fa";

import api from "../api/api";
import "../styles/Login.css";

export default function Register() {
    const navigate = useNavigate();

    const [form, setForm] = useState({
        email: "",
        password: "",
        role: "Staff"
    });

    const [error, setError] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [isLoading, setIsLoading] = useState(false);

    function handleChange(e) {
        setForm({
            ...form,
            [e.target.name]: e.target.value
        });
    }

    async function handleRegister(e) {
        e.preventDefault();

        if (isLoading) return;

        setError("");

        const normalizedEmail = form.email.trim().toLowerCase();

        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailPattern.test(normalizedEmail)) {
            setError("Please enter a valid email address.");
            return;
        }

        setIsLoading(true);

        try {
            await api.post("/Auth/register", {
                email: normalizedEmail,
                password: form.password,
                role: "Staff"
            });

            alert("Registration successful!");
            navigate("/");

        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.response?.data ||
                "Registration failed. Please try again."
            );
        } finally {
            setIsLoading(false);
        }
    }

    return (
        <div className="login-page">
            <div className="login-left">
                <div className="overlay">
                    <h1>FIT&FLEX</h1>
                    <h3>Create Account</h3>
                    <p>Register a new Staff account.</p>
                </div>
            </div>

            <div className="login-right">
                <div className="login-card">
                    <h2>Register</h2>
                    <p>Create your account</p>

                    {error && (
                        <div className="alert alert-danger">
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleRegister}>
                        <div className="input-group-custom">
                            <FaEnvelope />

                            <input
                                type="email"
                                name="email"
                                placeholder="Email Address"
                                value={form.email}
                                onChange={handleChange}
                                autoComplete="email"
                                required
                                disabled={isLoading}
                            />
                        </div>

                        <div className="input-group-custom password-group">
                            <FaLock />

                            <input
                                type={showPassword ? "text" : "password"}
                                name="password"
                                placeholder="Password"
                                value={form.password}
                                onChange={handleChange}
                                autoComplete="new-password"
                                required
                                disabled={isLoading}
                            />

                            <button
                                type="button"
                                className="password-toggle"
                                onClick={() =>
                                    setShowPassword((prev) => !prev)
                                }
                                aria-label={
                                    showPassword ? "Hide password" : "Show password"
                                }
                                disabled={isLoading}
                            >
                                {showPassword ? <FaEyeSlash /> : <FaEye />}
                            </button>
                        </div>

                        <div className="input-group-custom">
                            <FaUserShield />

                            <select
                                name="role"
                                value="Staff"
                                disabled
                                aria-label="Role (Staff only)"
                            >
                                <option value="Staff">Staff</option>
                            </select>
                        </div>

                        <button
                            type="submit"
                            className="login-btn"
                            disabled={isLoading}
                        >
                            {isLoading ? "REGISTERING..." : "REGISTER"}
                        </button>
                    </form>

                    <p className="mt-3 text-center">
                        Already have an account?{" "}
                        <Link to="/">Login</Link>
                    </p>
                </div>
            </div>
        </div>
    );
}
