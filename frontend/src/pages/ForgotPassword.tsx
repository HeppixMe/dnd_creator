import { useState } from "react";
import { Link } from "react-router-dom";
import { apiFetch, ApiError } from "../api/client";

export function ForgotPassword() {
  const [username, setUsername] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await apiFetch("/auth/password-reset/request", { method: "POST", body: { username } });
      setDone(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Anfrage fehlgeschlagen.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page narrow">
      <h1>Passwort vergessen</h1>
      {done ? (
        <p>
          Falls das Konto existiert, wurde ein Link zum Zurücksetzen erstellt. In dieser
          Umgebung ist kein Mailversand konfiguriert - der Betreiber kann den Link in den
          Server-Logs nachschlagen.
        </p>
      ) : (
        <form onSubmit={onSubmit} className="form">
          <label>
            Nutzername
            <input required value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" />
          </label>
          {error && <p className="error">{error}</p>}
          <button className="button" type="submit" disabled={submitting}>
            {submitting ? "..." : "Link anfordern"}
          </button>
        </form>
      )}
      <p>
        <Link to="/login">Zurück zur Anmeldung</Link>
      </p>
    </div>
  );
}
