import React from 'react';
import { useAuth } from '../context/AuthContext';

const Navbar = ({ onSwitchView, currentView }) => {
    const { currentUser, logout } = useAuth();

    if (!currentUser) return null;

    return (
        <nav className="glass-panel" style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '16px 24px',
            margin: '20px auto',
            maxWidth: '1200px',
            width: '95%'
        }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{
                    fontFamily: 'var(--font-display)',
                    fontSize: '24px',
                    fontWeight: '800',
                    color: 'var(--accent-marigold)',
                    letterSpacing: '1px'
                }}>
                    KAAMGAR
                </span>
                <span style={{
                    fontSize: '11px',
                    background: 'rgba(255, 255, 255, 0.1)',
                    padding: '2px 8px',
                    borderRadius: '12px',
                    color: 'var(--text-muted)'
                }}>
                    Ghar ka kaam
                </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
                {/* Navigation tabs for role switcher/views */}
                {currentUser.role === 'admin' && (
                    <button
                        className="btn-secondary"
                        onClick={() => onSwitchView('admin')}
                        style={{
                            padding: '6px 12px',
                            fontSize: '13px',
                            borderColor: currentView === 'admin' ? 'var(--accent-marigold)' : 'transparent',
                            background: currentView === 'admin' ? 'rgba(246, 166, 35, 0.15)' : 'rgba(255,255,255,0.05)'
                        }}
                    >
                        Admin View
                    </button>
                )}

                {currentUser.role === 'worker' && (
                    <button
                        className="btn-secondary"
                        onClick={() => onSwitchView('worker')}
                        style={{
                            padding: '6px 12px',
                            fontSize: '13px',
                            borderColor: currentView === 'worker' ? 'var(--accent-marigold)' : 'transparent',
                            background: currentView === 'worker' ? 'rgba(246, 166, 35, 0.15)' : 'rgba(255,255,255,0.05)'
                        }}
                    >
                        Worker Dashboard
                    </button>
                )}

                <button
                    className="btn-secondary"
                    onClick={() => onSwitchView('customer')}
                    style={{
                        padding: '6px 12px',
                        fontSize: '13px',
                        borderColor: currentView === 'customer' ? 'var(--accent-marigold)' : 'transparent',
                        background: currentView === 'customer' ? 'rgba(246, 166, 35, 0.15)' : 'rgba(255,255,255,0.05)'
                    }}
                >
                    Customer Market
                </button>

                {/* User Info & logout */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', borderLeft: '1px solid rgba(255,255,255,0.1)', paddingLeft: '20px' }}>
                    <img
                        src={currentUser.profile_photo_url || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=80"}
                        alt={currentUser.name}
                        style={{ width: '36px', height: '36px', borderRadius: '50%', objectFit: 'cover', border: '1.5px solid var(--accent-violet)' }}
                    />
                    <div style={{ display: 'flex', flexDirection: 'column', textAlign: 'left' }}>
                        <span style={{ fontSize: '14px', fontWeight: '600' }}>{currentUser.name}</span>
                        <span style={{ fontSize: '10px', color: 'var(--text-muted)', textTransform: 'capitalize' }}>{currentUser.role}</span>
                    </div>
                    <button
                        onClick={logout}
                        className="btn-secondary"
                        style={{
                            padding: '6px 10px',
                            fontSize: '12px',
                            color: '#EF4444',
                            borderColor: 'rgba(239, 68, 68, 0.2)',
                            marginLeft: '10px'
                        }}
                    >
                        Logout
                    </button>
                </div>
            </div>
        </nav>
    );
};

export default Navbar;
