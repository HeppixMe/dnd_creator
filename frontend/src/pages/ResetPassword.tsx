import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { apiFetch, ApiError } from "../api/client";

export function ResetPassword() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get("token") ?? "";
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await apiFetch("/auth/password-reset/confirm", { method: "POST", body: { token, password } });
      navigate("/login");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Zurücksetzen fehlgeschlagen.");
    } finally {
      setSubmitting(false);
    }
  };

  if (!token) {
    return (
      <div className="page narrow">
        <h1>Passwort zurücksetzen</h1>
        <p className="error">Kein Reset-Token in der URL gefunden.</p>
        <Link to="/forgot-password">Neuen Link anfordern</Link>
      </div>
    );
  }

  return (
    <div className="page narrow">
      <h1>Passwort zurücksetzen</h1>
      <form onSubmit={onSubmit} className="form">
        <label>
          Neues Passwort (mind. 10 Zeichen)
          <input
            type="password"
            required
            minLength={10}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="new-password"
          />
        </label>
        {error && <p className="error">{error}</p>}
        <button className="button" type="submit" disabled={submitting}>
          {submitting ? "..." : "Passwort setzen"}
        </button>
      </form>
    </div>
  );
}
