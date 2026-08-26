import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { GlobalSearch } from "./GlobalSearch";

export function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <nav className="navbar">
      <div className="navbar-brand">
        <Link to="/">D&D Charaktercreator</Link>
      </div>
      <GlobalSearch />
      <div className="navbar-links">
        <Link to="/compendium/races">Kompendium</Link>
        <Link to="/rulebook">Regelwerk</Link>
        <Link to="/settings">Einstellungen</Link>
        {user ? (
          <>
            <Link to="/dashboard">Meine Charaktere</Link>
            <Link to="/quick-create">Schnellerstellung</Link>
            <Link to="/create">Charakter erstellen</Link>
            <Link to="/party">Party</Link>
            <Link to="/favorites">Favoriten</Link>
            <Link to="/dm/campaigns">DM-Bereich</Link>
            <button
              className="link-button"
              onClick={async () => {
                await logout();
                navigate("/");
              }}
            >
              Abmelden
            </button>
          </>
        ) : (
          <>
            <Link to="/login">Anmelden</Link>
            <Link to="/register">Registrieren</Link>
          </>
        )}
      </div>
    </nav>
  );
}
