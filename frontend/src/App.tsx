import { Route, Routes } from "react-router-dom";
import { Navbar } from "./components/Navbar";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { Home } from "./pages/Home";
import { Login } from "./pages/Login";
import { Register } from "./pages/Register";
import { AuthCallback } from "./pages/AuthCallback";
import { Dashboard } from "./pages/Dashboard";
import { QuickCreate } from "./pages/QuickCreate";
import { CharacterWizard } from "./pages/CharacterWizard";
import { CharacterDetail } from "./pages/CharacterDetail";
import { Rulebook } from "./pages/Rulebook";
import { Settings } from "./pages/Settings";
import { CompendiumLayout } from "./pages/Compendium/CompendiumLayout";
import { RacesPage } from "./pages/Compendium/RacesPage";
import { ClassesPage } from "./pages/Compendium/ClassesPage";
import { BackgroundsPage } from "./pages/Compendium/BackgroundsPage";
import { SpellsPage } from "./pages/Compendium/SpellsPage";
import { ItemsPage } from "./pages/Compendium/ItemsPage";
import { MonstersPage } from "./pages/Compendium/MonstersPage";
import { PlayScreen } from "./pages/PlayScreen";
import { Inventory } from "./pages/Inventory";
import { Notebook } from "./pages/Notebook";
import { PartyOverview } from "./pages/PartyOverview";
import { CampaignList } from "./pages/DM/CampaignList";
import { CampaignEditor } from "./pages/DM/CampaignEditor";
import { EncounterBuilder } from "./pages/DM/EncounterBuilder";
import { RandomGenerators } from "./pages/DM/RandomGenerators";

export default function App() {
  return (
    <>
      <Navbar />
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/auth/callback" element={<AuthCallback />} />
          <Route path="/rulebook" element={<Rulebook />} />
          <Route path="/settings" element={<Settings />} />

          <Route path="/compendium" element={<CompendiumLayout />}>
            <Route path="races" element={<RacesPage />} />
            <Route path="classes" element={<ClassesPage />} />
            <Route path="backgrounds" element={<BackgroundsPage />} />
            <Route path="spells" element={<SpellsPage />} />
            <Route path="items" element={<ItemsPage />} />
            <Route path="monsters" element={<MonstersPage />} />
          </Route>

          <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/quick-create" element={<ProtectedRoute><QuickCreate /></ProtectedRoute>} />
          <Route path="/create" element={<ProtectedRoute><CharacterWizard /></ProtectedRoute>} />
          <Route path="/party" element={<ProtectedRoute><PartyOverview /></ProtectedRoute>} />
          <Route path="/characters/:id" element={<ProtectedRoute><CharacterDetail /></ProtectedRoute>} />
          <Route path="/characters/:id/edit" element={<ProtectedRoute><CharacterWizard /></ProtectedRoute>} />
          <Route path="/characters/:id/play" element={<ProtectedRoute><PlayScreen /></ProtectedRoute>} />
          <Route path="/characters/:id/inventory" element={<ProtectedRoute><Inventory /></ProtectedRoute>} />
          <Route path="/characters/:id/notes" element={<ProtectedRoute><Notebook /></ProtectedRoute>} />

          <Route path="/dm/campaigns" element={<ProtectedRoute><CampaignList /></ProtectedRoute>} />
          <Route path="/dm/campaigns/:id" element={<ProtectedRoute><CampaignEditor /></ProtectedRoute>} />
          <Route path="/dm/encounter-builder" element={<ProtectedRoute><EncounterBuilder /></ProtectedRoute>} />
          <Route path="/dm/random-generators" element={<ProtectedRoute><RandomGenerators /></ProtectedRoute>} />
        </Routes>
      </main>
    </>
  );
}
