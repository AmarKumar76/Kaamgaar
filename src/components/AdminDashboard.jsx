import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

const AdminDashboard = () => {
    const { getAuthHeaders, API_URL } = useAuth();
    const [pendingWorkers, setPendingWorkers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [errorMsg, setErrorMsg] = useState('');
    const [stats, setStats] = useState({
        totalBookings: 3,
        activeCategories: 5,
        platformCommission: '15%',
        grossValue: '₹ 1,597.00'
    });

    const fetchPendingWorkers = async () => {
        setLoading(true);
        try {
            const res = await fetch(`${API_URL}/admin/workers/pending`, {
                headers: getAuthHeaders()
            });
            if (res.ok) {
                const data = await res.json();
                setPendingWorkers(data);
            } else {
                setErrorMsg('Failed to load pending workers verification queue');
            }
        } catch (err) {
            console.error(err);
            setErrorMsg('Server error fetching verification queue');
        }
        setLoading(false);
    };

    useEffect(() => {
        fetchPendingWorkers();
    }, []);

    const handleVerify = async (workerProfileId, approve) => {
        try {
            const res = await fetch(`${API_URL}/admin/workers/${workerProfileId}/verify`, {
                method: 'POST',
                headers: getAuthHeaders(),
                body: JSON.stringify({ approved: approve })
            });
            if (res.ok) {
                // Refresh list
                fetchPendingWorkers();
                // Update local stats
                setStats(prev => ({
                    ...prev,
                    totalBookings: prev.totalBookings + (approve ? 1 : 0)
                }));
            } else {
                alert('Failed to update worker status');
            }
        } catch (err) {
            console.error(err);
            alert('Network error verifying worker');
        }
    };

    return (
        <div style={{ maxWidth: '1200px', width: '95%', margin: '20px auto' }}>
            <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '32px', marginBottom: '24px', color: 'var(--accent-marigold)' }}>
                Platform Administration
            </h1>

            {/* Analytics widgets */}
            <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                gap: '20px',
                marginBottom: '40px'
            }}>
                <div className="glass-panel" style={{ padding: '20px' }}>
                    <h3 style={{ fontSize: '12px', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '8px' }}>Total Bookings</h3>
                    <p style={{ fontSize: '28px', fontFamily: 'var(--font-mono)', fontWeight: 'bold' }}>{stats.totalBookings}</p>
                </div>
                <div className="glass-panel" style={{ padding: '20px' }}>
                    <h3 style={{ fontSize: '12px', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '8px' }}>Active Trade Categories</h3>
                    <p style={{ fontSize: '28px', fontFamily: 'var(--font-mono)', fontWeight: 'bold' }}>{stats.activeCategories}</p>
                </div>
                <div className="glass-panel" style={{ padding: '20px' }}>
                    <h3 style={{ fontSize: '12px', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '8px' }}>Gross Revenue (GMV)</h3>
                    <p style={{ fontSize: '28px', fontFamily: 'var(--font-mono)', fontWeight: 'bold', color: 'var(--success-green)' }}>{stats.grossValue}</p>
                </div>
                <div className="glass-panel" style={{ padding: '20px' }}>
                    <h3 style={{ fontSize: '12px', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '8px' }}>Commission Rate</h3>
                    <p style={{ fontSize: '28px', fontFamily: 'var(--font-mono)', fontWeight: 'bold' }}>{stats.platformCommission}</p>
                </div>
            </div>

            {/* Verification Queue Section */}
            <div className="glass-panel" style={{ padding: '24px', marginBottom: '40px' }}>
                <h2 style={{ fontSize: '22px', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '12px', marginBottom: '20px' }}>
                    Worker KYC Verification Queue
                </h2>

                {errorMsg && (
                    <div style={{ color: '#EF4444', background: 'rgba(239, 68, 68, 0.1)', padding: '10px', borderRadius: '6px', marginBottom: '16px' }}>
                        {errorMsg}
                    </div>
                )}

                {loading ? (
                    <p style={{ color: 'var(--text-muted)' }}>Loading KYC documents...</p>
                ) : pendingWorkers.length === 0 ? (
                    <p style={{ color: 'var(--text-muted)' }}>All workers verified. KYC queue is empty.</p>
                ) : (
                    <div style={{ overflowX: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '600px' }}>
                            <thead>
                                <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.15)', color: 'var(--text-muted)', fontSize: '13px' }}>
                                    <th style={{ padding: '12px 8px' }}>Worker Name</th>
                                    <th style={{ padding: '12px 8px' }}>Phone</th>
                                    <th style={{ padding: '12px 8px' }}>Experience</th>
                                    <th style={{ padding: '12px 8px' }}>KYC File URL</th>
                                    <th style={{ padding: '12px 8px' }}>Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {pendingWorkers.map(worker => (
                                    <tr key={worker.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)', fontSize: '14px' }}>
                                        <td style={{ padding: '16px 8px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                                            <img
                                                src={worker.user_details?.profile_photo_url || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=80"}
                                                alt=""
                                                style={{ width: '32px', height: '32px', borderRadius: '50%', objectFit: 'cover' }}
                                            />
                                            <span>{worker.user_details?.name}</span>
                                        </td>
                                        <td style={{ padding: '16px 8px' }}>{worker.user_details?.phone}</td>
                                        <td style={{ padding: '16px 8px' }}>{worker.years_experience} Years</td>
                                        <td style={{ padding: '16px 8px' }}>
                                            <a
                                                href={worker.kyc_doc_url}
                                                target="_blank"
                                                rel="noreferrer"
                                                style={{ color: 'var(--accent-violet)', textDecoration: 'underline', fontSize: '13px' }}
                                            >
                                                kyc_proof_doc.pdf
                                            </a>
                                        </td>
                                        <td style={{ padding: '16px 8px' }}>
                                            <div style={{ display: 'flex', gap: '10px' }}>
                                                <button
                                                    onClick={() => handleVerify(worker.id, true)}
                                                    className="btn-primary"
                                                    style={{
                                                        padding: '6px 12px',
                                                        fontSize: '12px',
                                                        backgroundColor: 'var(--success-green)',
                                                        color: '#FFFFFF',
                                                        boxShadow: 'none'
                                                    }}
                                                >
                                                    Approve KYC
                                                </button>
                                                <button
                                                    onClick={() => handleVerify(worker.id, false)}
                                                    className="btn-secondary"
                                                    style={{
                                                        padding: '6px 12px',
                                                        fontSize: '12px',
                                                        color: '#EF4444',
                                                        borderColor: 'rgba(239, 68, 68, 0.2)'
                                                    }}
                                                >
                                                    Reject
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', flexWrap: 'wrap' }}>
                {/* Category management overview */}
                <div className="glass-panel" style={{ padding: '24px' }}>
                    <h3 style={{ fontSize: '18px', marginBottom: '16px' }}>Service Categories</h3>
                    <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        <li style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '8px' }}>
                            <span>Electrician Services</span> <span style={{ color: 'var(--success-green)' }}>ACTIVE</span>
                        </li>
                        <li style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '8px' }}>
                            <span>Plumbing Services</span> <span style={{ color: 'var(--success-green)' }}>ACTIVE</span>
                        </li>
                        <li style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '8px' }}>
                            <span>Salon-at-Home</span> <span style={{ color: 'var(--success-green)' }}>ACTIVE</span>
                        </li>
                        <li style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '8px' }}>
                            <span>Carpentry Services</span> <span style={{ color: 'var(--success-green)' }}>ACTIVE</span>
                        </li>
                        <li style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '8px' }}>
                            <span>Mechanic Helpers</span> <span style={{ color: 'var(--success-green)' }}>ACTIVE</span>
                        </li>
                    </ul>
                </div>

                {/* Global settings */}
                <div className="glass-panel" style={{ padding: '24px' }}>
                    <h3 style={{ fontSize: '18px', marginBottom: '16px' }}>Global Settings</h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                        <div>
                            <label style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>Platform Commission %</label>
                            <input type="text" placeholder="15" className="glass-input" defaultValue="15" />
                        </div>
                        <div>
                            <label style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>Auto-dispatch Radius (KM)</label>
                            <input type="text" placeholder="15" className="glass-input" defaultValue="15" />
                        </div>
                        <button className="btn-primary" style={{ alignSelf: 'flex-start' }}>Save Configuration</button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AdminDashboard;
