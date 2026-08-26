import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { ApiError } from "../api/client";

export function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(email, password);
      navigate("/dashboard");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Anmeldung fehlgeschlagen.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page narrow">
      <h1>Anmelden</h1>
      <form onSubmit={onSubmit} className="form">
        <label>
          Email
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
        </label>
        <label>
          Passwort
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
          />
        </label>
        {error && <p className="error">{error}</p>}
        <button className="button" type="submit" disabled={submitting}>
          {submitting ? "..." : "Anmelden"}
        </button>
      </form>
      <OAuthButtons />
      <p>
        Noch kein Konto? <Link to="/register">Jetzt registrieren</Link>
      </p>
    </div>
  );
}

function OAuthButtons() {
  return (
    <div className="oauth-row">
      <a className="button secondary" href="/api/auth/google">Mit Google anmelden</a>
      <a className="button secondary" href="/api/auth/apple">Mit Apple anmelden</a>
      <p className="hint">
        (OAuth-Login funktioniert erst, sobald der Betreiber gültige Google-/Apple-Zugangsdaten in
        der Server-Konfiguration hinterlegt hat.)
      </p>
    </div>
  );
}
