import { useEffect } from 'react';
import { Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import { syncChrome } from './engine/portalEngine.js';

import Layout from './components/Layout.jsx';
import HomePage from './pages/HomePage.jsx';
import SeekerPage from './pages/SeekerPage.jsx';
import EmployerPage from './pages/EmployerPage.jsx';
import AdminPage from './pages/AdminPage.jsx';
import ChatPage from './pages/ChatPage.jsx';
import ArchitecturePage from './pages/ArchitecturePage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import ClaimantPage from './pages/ClaimantPage.jsx';
import StudentPage from './pages/StudentPage.jsx';
import EventsPage from './pages/EventsPage.jsx';
import EmployerProfilePage from './pages/EmployerProfilePage.jsx';
import CommunityPage from './pages/CommunityPage.jsx';
import HelpPage from './pages/HelpPage.jsx';

/**
 * Bridges React Router to the ported engine:
 *  - exposes navigate() as window.__perkesoNav so the engine's showScreen()
 *    can route by URL instead of the original .screen class-toggle.
 *  - on every route change, syncs the persistent header's active tab + scroll.
 */
function NavBridge() {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    window.__perkesoNav = navigate;
  }, [navigate]);

  useEffect(() => {
    const id = location.pathname === '/' ? 'home' : location.pathname.replace(/^\//, '');
    syncChrome(id);
  }, [location.pathname]);

  return null;
}

export default function App() {
  return (
    <>
      <NavBridge />
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/seeker" element={<SeekerPage />} />
          <Route path="/employer" element={<EmployerPage />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="/chat" element={<ChatPage />} />
          <Route path="/architecture" element={<ArchitecturePage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/claimant" element={<ClaimantPage />} />
          <Route path="/student" element={<StudentPage />} />
          <Route path="/events" element={<EventsPage />} />
          <Route path="/employerprofile" element={<EmployerProfilePage />} />
          <Route path="/community" element={<CommunityPage />} />
          <Route path="/help" element={<HelpPage />} />
          <Route path="*" element={<HomePage />} />
        </Route>
      </Routes>
    </>
  );
}
