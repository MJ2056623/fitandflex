
import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
    FaDumbbell,
    FaEnvelope,
    FaLock,
    FaEye,
    FaEyeSlash,
} from "react-icons/fa";

import api from "../api/api";
import "../styles/Login.css";

export default function Login() {
    const navigate = useNavigate();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [isLoading, setIsLoading] = useState(false);

    async function handleLogin(e) {
        e.preventDefault();

        if (isLoading) return;

        setError("");
        setIsLoading(true);

        try {
            const response = await api.post("/Auth/login", {
                email: email.trim(),
                password,
            });

            localStorage.setItem("token", response.data.token);
            localStorage.setItem("role", response.data.role);
            localStorage.setItem(
                "username",
                response.data.username || email.trim()
            );

            navigate("/dashboard");
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Invalid email address or password."
            );
        } finally {
            setIsLoading(false);
        }
    }

    return (
        <div className="login-page">
            <div className="login-left">
                <div className="overlay">
                    <FaDumbbell className="gym-icon" />

                    <h1>FIT&FLEX</h1>
                    <h3>Gym Membership Management System</h3>

                    <p>
                        Manage members, memberships and payments
                        from one powerful dashboard.
                    </p>
                </div>
            </div>

            <div className="login-right">
                <div className="login-card">
                    <h2>Welcome Back</h2>
                    <p>Sign in to continue</p>

                    {error && (
                        <div className="alert alert-danger">
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleLogin}>
                        <div className="input-group-custom">
                            <FaEnvelope />

                            <input
                                type="email"
                                placeholder="Email Address"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                autoComplete="email"
                                required
                                disabled={isLoading}
                            />
                        </div>

                        <div className="input-group-custom password-group">
                            <FaLock />

                            <input
                                type={showPassword ? "text" : "password"}
                                placeholder="Password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                autoComplete="current-password"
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

                        <button
                            type="submit"
                            className="login-btn"
                            disabled={isLoading}
                        >
                            {isLoading ? "Logging in..." : "LOGIN"}
                        </button>

                        <p className="mt-3 text-center">
                            Don't have an account?{" "}
                            <Link to="/register">Register Here</Link>
                        </p>
                    </form>
                </div>
            </div>
        </div>
    );
}
