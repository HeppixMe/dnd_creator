import { NavLink, Outlet } from "react-router-dom";

export function CompendiumLayout() {
  return (
    <div className="page">
      <h1>Kompendium</h1>
      <nav className="tab-row">
        <NavLink to="/compendium/races" className={({ isActive }) => (isActive ? "tab active" : "tab")}>Völker</NavLink>
        <NavLink to="/compendium/classes" className={({ isActive }) => (isActive ? "tab active" : "tab")}>Klassen</NavLink>
        <NavLink to="/compendium/backgrounds" className={({ isActive }) => (isActive ? "tab active" : "tab")}>Hintergründe</NavLink>
        <NavLink to="/compendium/spells" className={({ isActive }) => (isActive ? "tab active" : "tab")}>Zaubersprüche</NavLink>
        <NavLink to="/compendium/items" className={({ isActive }) => (isActive ? "tab active" : "tab")}>Items</NavLink>
        <NavLink to="/compendium/monsters" className={({ isActive }) => (isActive ? "tab active" : "tab")}>Gegner</NavLink>
      </nav>
      <Outlet />
    </div>
  );
}
