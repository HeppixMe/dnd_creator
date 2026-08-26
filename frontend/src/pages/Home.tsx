import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export function Home() {
  const { user } = useAuth();
  return (
    <div className="page">
      <h1>Erschaffe deinen D&D-5e-Charakter</h1>
      <p>
        Baue deinen Charakter mit allen Optionen auf höchster Stufe — welche Stufe du am Ende
        spielst, entscheidest du zuletzt. Alle deine Charaktere bleiben in deinem Account
        gespeichert und lassen sich jederzeit für jede Stufe herunterladen.
      </p>
      <div className="cta-row">
        {user ? (
          <>
            <Link className="button" to="/quick-create">Schnellerstellung</Link>
            <Link className="button secondary" to="/create">Vollständiger Editor</Link>
          </>
        ) : (
          <Link className="button" to="/register">Jetzt kostenlos registrieren</Link>
        )}
        <Link className="button secondary" to="/compendium/races">Kompendium durchsuchen</Link>
      </div>
    </div>
  );
}
