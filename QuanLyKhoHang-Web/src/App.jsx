import React, { useState } from 'react';
import AppProvider, { useApp } from './context/AppContext';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import Toast from './components/Toast';
import LoginPage from './pages/Login';
import Dashboard from './pages/Dashboard';
import Products from './pages/Products';
import Inventory from './pages/Inventory';
import Approvals from './pages/Approvals';
import Reports from './pages/Reports';
import Staff from './pages/Staff';

function AppShell() {
  const { page, currentUser, logout } = useApp();
  const [search, setSearch] = useState('');

  if (!currentUser) {
    return <LoginPage />;
  }

  const pages = {
    dashboard: <Dashboard search={search} />,
    products:  <Products  search={search} />,
    inventory: <Inventory />,
    approvals: <Approvals search={search} />,
    reports:   <Reports />,
    staff:     <Staff />,
  };

  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden' }}>
      <Sidebar onLogout={logout} />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <Header search={search} onSearch={setSearch} />
        <main style={{ flex: 1, overflowY: 'auto', padding: 28, background: '#060d1f' }}>
          {pages[page] || <Dashboard search={search} />}
        </main>
      </div>
      <Toast />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}
