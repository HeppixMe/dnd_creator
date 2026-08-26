import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { apiFetch, setAccessToken } from "../api/client";

// Landing page after an OAuth redirect: the refresh cookie was already set
// by the backend callback, so we just need to exchange it for an access
// token client-side before continuing into the app.
export function AuthCallback() {
  const navigate = useNavigate();

  useEffect(() => {
    apiFetch<{ accessToken: string }>("/auth/refresh", { method: "POST" })
      .then((data) => {
        setAccessToken(data.accessToken);
        navigate("/dashboard");
      })
      .catch(() => navigate("/login?error=oauth"));
  }, [navigate]);

  return <div className="page-loading">Anmeldung wird abgeschlossen...</div>;
}
