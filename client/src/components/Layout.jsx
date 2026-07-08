import { useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { mountChrome } from '../engine/portalEngine.js';

import Header from './Header.jsx';
import BotBubble from './BotBubble.jsx';
import Toast from './Toast.jsx';
import Modal from './Modal.jsx';
import NotificationCenter from './NotificationCenter.jsx';
import A11yToolbar from './A11yToolbar.jsx';
import OfflineBar from './OfflineBar.jsx';
import AuthModal from './AuthModal.jsx';

/**
 * Persistent app shell: the header + all global chrome (auth gate, toast,
 * modal, notification centre, accessibility toolbar, offline banner, floating
 * BotCounsellor). The active screen renders into <Outlet/>. mountChrome()
 * resolves auth state, seeds notifications and wires the modal once.
 */
export default function Layout() {
  useEffect(() => {
    mountChrome();
  }, []);

  return (
    <>
      <Header />
      <Outlet />
      <BotBubble />
      <Toast />
      <Modal />
      <NotificationCenter />
      <A11yToolbar />
      <OfflineBar />
      <AuthModal />
    </>
  );
}
