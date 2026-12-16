import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
    FaUser,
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
        username: "",
        email: "",
        password: "",
        role: "Staff"
    });

    const [error, setError] = useState("");
    const [showPassword, setShowPassword] = useState(false);

    function handleChange(e) {
        // Prevent changing role away from Staff on public registration
        if (e.target.name === "role") {
            return;
        }

        setForm({
            ...form,
            [e.target.name]: e.target.value
        });
    }

    async function handleRegister(e) {

        e.preventDefault();

        try {
            // Always force Staff role for public registration —
            // Admin accounts must be created by an existing Admin
            const payload = {
                ...form,
                role: "Staff"
            };

            await api.post("/Auth/register", payload);

            alert("Registration successful!");

            navigate("/");

        } catch (err) {

            if (err.response)
                setError(err.response.data);
            else
                setError("Registration failed.");

        }
    }

    return (

        <div className="login-page">

            <div className="login-left">

                <div className="overlay">

                    <h1>FIT&FLEX</h1>

                    <h3>Create Account</h3>

                    <p>
                        Register a new Staff account.
                    </p>

                </div>

            </div>

            <div className="login-right">

                <div className="login-card">

                    <h2>Register</h2>

                    <p>Create your account</p>

                    {error &&
                        <div className="alert alert-danger">
                            {error}
                        </div>
                    }

                    <form onSubmit={handleRegister}>

                        <div className="input-group-custom">
                            <FaUser />
                            <input
                                name="username"
                                placeholder="Username"
                                value={form.username}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="input-group-custom">
                            <FaEnvelope />
                            <input
                                type="email"
                                name="email"
                                placeholder="Email"
                                value={form.email}
                                onChange={handleChange}
                                required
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
                            />
                            <button
                                type="button"
                                className="password-toggle"
                                onClick={() =>
                                    setShowPassword((prev) => !prev)
                                }
                                aria-label={
                                    showPassword
                                        ? "Hide password"
                                        : "Show password"
                                }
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

                        <button className="login-btn">
                            REGISTER
                        </button>

                    </form>

                    <p className="mt-3 text-center">

                        Already have an account?

                        <Link to="/">
                            Login
                        </Link>

                    </p>

                </div>

            </div>

        </div>

    );
}
