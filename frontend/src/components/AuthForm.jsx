import { useEffect, useRef, useState } from "react";

const API_BASE = "http://localhost:3000";

function AuthForm({ mode, onModeChange, onSuccess, onClose }) {
  const isRegister = mode === "register";
  const [values, setValues] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const emailRef = useRef(null);
  const panelRef = useRef(null);

  useEffect(() => {
    panelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    emailRef.current?.focus({ preventScroll: true });
  }, [mode]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
    if (error) setError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!values.email.trim() || !values.password) {
      setError("Email dan password wajib diisi.");
      return;
    }
    if (isRegister && values.password.length < 8) {
      setError("Password minimal 8 karakter.");
      return;
    }

    setSubmitting(true);
    try {
      const endpoint = isRegister ? "/auth/register" : "/auth/login";
      const body = isRegister
        ? {
            name: values.name.trim() || undefined,
            email: values.email.trim(),
            password: values.password,
          }
        : {
            email: values.email.trim(),
            password: values.password,
          };

      const response = await fetch(`${API_BASE}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        const msg = Array.isArray(result.message)
          ? result.message.join(", ")
          : result.message || "Autentikasi gagal. Coba lagi.";
        setError(msg);
        return;
      }

      onSuccess(result);
    } catch {
      setError("Tidak dapat terhubung ke server. Pastikan backend berjalan.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="form-panel auth-panel" ref={panelRef}>
      <div className="section-head">
        <p className="kicker">Akun Galeri</p>
        <h2>{isRegister ? "Daftar Akun Baru" : "Masuk ke Galeri"}</h2>
      </div>
      <p className="form-panel__intro">
        {isRegister
          ? "Buat akun untuk mulai menambahkan karya seni ke koleksi."
          : "Masuk terlebih dahulu agar dapat menambah, mengubah, dan menghapus karya seni."}
      </p>

      <div className="auth-tabs" role="tablist" aria-label="Pilihan autentikasi">
        <button
          type="button"
          role="tab"
          aria-selected={!isRegister}
          className={`auth-tab${!isRegister ? " is-active" : ""}`}
          onClick={() => onModeChange("login")}
        >
          Masuk
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={isRegister}
          className={`auth-tab${isRegister ? " is-active" : ""}`}
          onClick={() => onModeChange("register")}
        >
          Daftar
        </button>
      </div>

      <form onSubmit={handleSubmit} noValidate>
        <div className="form-grid">
          {isRegister && (
            <div className="field field--full">
              <label htmlFor="auth-name">Nama (opsional)</label>
              <input
                id="auth-name"
                name="name"
                type="text"
                value={values.name}
                onChange={handleChange}
                placeholder="mis. Lorenzo de' Medici"
                autoComplete="name"
              />
            </div>
          )}

          <div className="field field--full">
            <label htmlFor="auth-email">Email</label>
            <input
              id="auth-email"
              name="email"
              type="email"
              ref={emailRef}
              value={values.email}
              onChange={handleChange}
              placeholder="nama@contoh.com"
              autoComplete="email"
              required
            />
          </div>

          <div className="field field--full">
            <label htmlFor="auth-password">Password</label>
            <input
              id="auth-password"
              name="password"
              type="password"
              value={values.password}
              onChange={handleChange}
              placeholder={isRegister ? "Minimal 8 karakter" : "Password kamu"}
              autoComplete={isRegister ? "new-password" : "current-password"}
              required
            />
          </div>
        </div>

        {error && (
          <p className="form-alert" role="alert">
            {error}
          </p>
        )}

        <div className="form-actions">
          <button
            type="submit"
            className="btn btn--primary"
            disabled={submitting}
          >
            {submitting
              ? "Memproses..."
              : isRegister
                ? "Daftar & Masuk"
                : "Masuk"}
          </button>
          <button type="button" className="btn btn--outline" onClick={onClose}>
            Batal
          </button>
        </div>
      </form>
    </div>
  );
}

export default AuthForm;
