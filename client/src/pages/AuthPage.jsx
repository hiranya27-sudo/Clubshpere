
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import "./AuthPage.css";

export default function AuthPage() {
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
  });

  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submit = async (event) => {
    event.preventDefault();

    if (isSubmitting) return;

    setError("");
    setIsSubmitting(true);

    try {
      if (mode === "login") {
        await login({
          email: form.email,
          password: form.password,
        });
      } else {
        await register(form);
      }

      navigate("/clubs");
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to authenticate"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const changeMode = (nextMode) => {
    if (isSubmitting || nextMode === mode) return;

    setMode(nextMode);
    setError("");
    setShowPassword(false);
  };

  return (
    <main className="auth-page">
      <section className="card auth-card">
        <div className="auth-brand">
          <h1>ClubSphere</h1>
          <p>Sports Club Management</p>
        </div>

        <div className="auth-heading">
          <h2>
            {mode === "login"
              ? "Welcome back"
              : "Create your account"}
          </h2>

          <p>
            {mode === "login"
              ? "Sign in to manage your sports clubs."
              : "Register to join the ClubSphere community."}
          </p>
        </div>

        <div className="tabs auth-tabs">
          <button
            type="button"
            aria-pressed={mode === "login"}
            className={mode === "login" ? "active" : ""}
            onClick={() => changeMode("login")}
            disabled={isSubmitting}
          >
            Login
          </button>

          <button
            type="button"
            aria-pressed={mode === "register"}
            className={mode === "register" ? "active" : ""}
            onClick={() => changeMode("register")}
            disabled={isSubmitting}
          >
            Register
          </button>
        </div>

        <form
          onSubmit={submit}
          className="auth-form"
          aria-busy={isSubmitting}
        >
          {mode === "register" && (
            <label>
              Full name
              <input
                required
                autoComplete="name"
                placeholder="Enter your full name"
                value={form.name}
                onChange={(e) =>
                  setForm({ ...form, name: e.target.value })
                }
              />
            </label>
          )}

          <label>
            Email address
            <input
              required
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={form.email}
              onChange={(e) =>
                setForm({ ...form, email: e.target.value })
              }
            />
          </label>

          <div className="auth-password-field">
            <label htmlFor="auth-password">Password</label>

            <div className="auth-password-control">
              <input
                id="auth-password"
                required
                type={showPassword ? "text" : "password"}
                minLength={8}
                autoComplete={
                  mode === "login"
                    ? "current-password"
                    : "new-password"
                }
                placeholder="Enter your password"
                value={form.password}
                onChange={(e) =>
                  setForm({ ...form, password: e.target.value })
                }
              />

              <button
                type="button"
                className="auth-password-toggle"
                aria-controls="auth-password"
                aria-label={
                  showPassword ? "Hide password" : "Show password"
                }
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </div>

          {error && (
            <p className="error auth-error" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="auth-submit"
            disabled={isSubmitting}
          >
            {isSubmitting
              ? "Please wait..."
              : mode === "login"
                ? "Sign in"
                : "Create account"}
          </button>
        </form>
      </section>
    </main>
  );
}
