import React, { useState, useEffect } from 'react';
import { useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import AuthOnboarding from './components/AuthOnboarding';
import CustomerDashboard from './components/CustomerDashboard';
import WorkerDashboard from './components/WorkerDashboard';
import AdminDashboard from './components/AdminDashboard';

function App() {
  const { currentUser, loading } = useAuth();
  const [currentView, setCurrentView] = useState('customer');

  // Synchronize initial view based on logged in user's role
  useEffect(() => {
    if (currentUser) {
      if (currentUser.role === 'admin') {
        setCurrentView('admin');
      } else if (currentUser.role === 'worker') {
        setCurrentView('worker');
      } else {
        setCurrentView('customer');
      }
    }
  }, [currentUser]);

  if (loading) {
    return (
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #1B1035 0%, #0F1C3F 100%)',
        color: '#FFFFFF'
      }}>
        <div style={{ textAlign: 'center' }}>
          <h2 style={{ fontFamily: 'var(--font-display)', color: 'var(--accent-marigold)', fontSize: '28px', marginBottom: '10px' }}>
            KAAMGAR
          </h2>
          <p style={{ color: 'var(--text-muted)' }}>Loading resources...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Premium Glassmorphic Backdrop Blobs */}
      <div className="gradient-bg">
        <div className="blob blob-violet"></div>
        <div className="blob blob-marigold"></div>
        <div className="blob blob-middle"></div>
      </div>

      <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
        {!currentUser ? (
          <AuthOnboarding />
        ) : (
          <>
            <Navbar onSwitchView={(view) => setCurrentView(view)} currentView={currentView} />
            <main style={{ flex: 1, paddingBottom: '40px' }}>
              {currentView === 'customer' && <CustomerDashboard />}
              {currentView === 'worker' && <WorkerDashboard />}
              {currentView === 'admin' && <AdminDashboard />}
            </main>
          </>
        )}
      </div>
    </>
  );
}

export default App;
