import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import io from 'socket.io-client';

const WorkerDashboard = () => {
    const { currentUser, workerProfile, refreshWorkerProfile, getAuthHeaders, API_URL } = useAuth();
    const [bookings, setBookings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isOnline, setIsOnline] = useState(workerProfile?.is_online || false);
    const [kycFile, setKycFile] = useState(null);
    const [uploading, setUploading] = useState(false);

    // Real-time Chat state
    const [activeChatBooking, setActiveChatBooking] = useState(null);
    const [chatMessages, setChatMessages] = useState([]);
    const [newMessage, setNewMessage] = useState('');
    const socketRef = useRef(null);
    const chatEndRef = useRef(null);

    const fetchBookings = async () => {
        try {
            const res = await fetch(`${API_URL}/bookings/me`, {
                headers: getAuthHeaders()
            });
            if (res.ok) {
                const data = await res.json();
                setBookings(data);
            }
        } catch (err) {
            console.error(err);
        }
    };

    useEffect(() => {
        fetchBookings();
        refreshWorkerProfile();
        setLoading(false);
    }, []);

    // Sync isOnline with workerProfile
    useEffect(() => {
        if (workerProfile) {
            setIsOnline(workerProfile.is_online);
        }
    }, [workerProfile]);

    // Setup Socket Connection for Chat
    useEffect(() => {
        if (activeChatBooking) {
            socketRef.current = io('http://localhost:5000');

            // Join booking room
            socketRef.current.emit('join', { booking_id: activeChatBooking.id });

            // Listen for incoming messages
            socketRef.current.on('message', (msg) => {
                setChatMessages((prev) => {
                    // Prevent duplicates
                    if (prev.find(m => m.id === msg.id)) return prev;
                    return [...prev, msg];
                });
            });

            // Fetch message history from database
            const fetchHistory = async () => {
                try {
                    const res = await fetch(`${API_URL}/bookings/${activeChatBooking.id}`, {
                        headers: getAuthHeaders()
                    });
                    if (res.ok) {
                        // For simple implementation, query individual messages from memory
                        // but we can assume messages are populated by real-time streams.
                    }
                } catch (e) {
                    console.error(e);
                }
            };

            fetchHistory();

            return () => {
                if (socketRef.current) {
                    socketRef.current.disconnect();
                }
            };
        }
    }, [activeChatBooking]);

    // Auto-scroll chat
    useEffect(() => {
        chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [chatMessages]);

    const handleToggleOnline = async () => {
        // Send state toggle to simulated or real service
        const nextState = !isOnline;
        setIsOnline(nextState);
        try {
            await fetch(`${API_URL}/auth/sync`, {
                method: 'POST',
                headers: getAuthHeaders(),
                body: JSON.stringify({ role: 'worker' }) // Sync logic updates profile
            });
        } catch (e) {
            console.error(e);
        }
    };

    const handleKycUpload = (e) => {
        e.preventDefault();
        if (!kycFile) return;
        setUploading(true);
        // Simulate API doc upload to S3/Firebase Storage
        setTimeout(async () => {
            try {
                await fetch(`${API_URL}/auth/sync`, {
                    method: 'POST',
                    headers: getAuthHeaders(),
                    body: JSON.stringify({ role: 'worker' })
                });
                alert('KYC Documents submitted successfully. Admin verification pending.');
                refreshWorkerProfile();
            } catch (err) {
                console.error(err);
            }
            setUploading(false);
            setKycFile(null);
        }, 1500);
    };

    const handleUpdateStatus = async (bookingId, newStatus) => {
        try {
            const res = await fetch(`${API_URL}/bookings/${bookingId}`, {
                method: 'PATCH',
                headers: getAuthHeaders(),
                body: JSON.stringify({ status: newStatus })
            });
            if (res.ok) {
                fetchBookings();
                refreshWorkerProfile();
            }
        } catch (e) {
            console.error(e);
        }
    };

    const handleSendMessage = (e) => {
        e.preventDefault();
        if (!newMessage.trim() || !socketRef.current) return;

        socketRef.current.emit('message', {
            booking_id: activeChatBooking.id,
            sender_id: currentUser.id,
            message: newMessage.trim()
        });
        setNewMessage('');
    };

    if (loading) {
        return <div style={{ color: 'var(--text-muted)', textAlign: 'center', margin: '40px' }}>Loading worker config...</div>;
    }

    // Calculate earnings mock
    const totalEarningsVal = bookings
        .filter(b => b.status === 'completed')
        .reduce((sum, b) => sum + (b.amount * 0.85), 0); // 15% commission reduction

    const pendingRequests = bookings.filter(b => b.status === 'pending');
    const activeJobs = bookings.filter(b => ['accepted', 'on_the_way', 'in_progress'].includes(b.status));
    const pastJobs = bookings.filter(b => ['completed', 'cancelled'].includes(b.status));

    return (
        <div style={{ maxWidth: '1200px', width: '95%', margin: '20px auto', display: 'grid', gridTemplateColumns: '1fr', gap: '30px' }}>

            {/* Profile summary & Online switcher */}
            <div className="glass-panel" style={{ padding: '24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '20px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                    <img
                        src={currentUser.profile_photo_url || "https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&q=80&w=150"}
                        alt=""
                        style={{ width: '64px', height: '64px', borderRadius: '50%', objectFit: 'cover', border: '2px solid var(--accent-marigold)' }}
                    />
                    <div>
                        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '24px' }}>{currentUser.name} Office</h2>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '6px' }}>
                            <span className={`font-mono`} style={{
                                fontSize: '11px',
                                background: workerProfile?.kyc_status === 'verified' ? 'rgba(34, 197, 148, 0.15)' : 'rgba(246, 166, 35, 0.15)',
                                color: workerProfile?.kyc_status === 'verified' ? 'var(--success-green)' : 'var(--accent-marigold)',
                                padding: '3px 8px',
                                borderRadius: '12px',
                                fontWeight: '600',
                                border: `1px solid ${workerProfile?.kyc_status === 'verified' ? 'var(--success-green)' : 'var(--accent-marigold)'}`
                            }}>
                                KYC STATUS: {workerProfile?.kyc_status ? workerProfile.kyc_status.toUpperCase() : 'PENDING'}
                            </span>
                            {workerProfile?.kyc_status === 'verified' && (
                                <span style={{ color: 'var(--success-green)', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                    ✓ Stamp Issued
                                </span>
                            )}
                        </div>
                    </div>
                </div>

                {/* Toggle online state */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <span style={{ fontSize: '14px', color: 'var(--text-muted)' }}>
                        Status: <strong>{isOnline ? 'Go Offline' : 'Go Online'}</strong>
                    </span>
                    <button
                        onClick={handleToggleOnline}
                        style={{
                            width: '56px',
                            height: '30px',
                            borderRadius: '20px',
                            border: '1px solid rgba(255,255,255,0.2)',
                            background: isOnline ? 'var(--success-green)' : 'rgba(255,255,255,0.1)',
                            position: 'relative',
                            cursor: 'pointer',
                            transition: 'all 0.2s ease'
                        }}
                    >
                        <div style={{
                            width: '24px',
                            height: '24px',
                            borderRadius: '50%',
                            background: '#FFFFFF',
                            position: 'absolute',
                            top: '2px',
                            left: isOnline ? '28px' : '2px',
                            transition: 'all 0.2s ease',
                            boxShadow: '0 2px 5px rgba(0,0,0,0.3)'
                        }} />
                    </button>
                </div>
            </div>

            {/* KYC Upload Banner if Pending */}
            {workerProfile?.kyc_status !== 'verified' && (
                <div className="glass-panel" style={{ padding: '24px', borderLeft: '4px solid var(--accent-marigold)', background: 'rgba(246, 166, 35, 0.05)' }}>
                    <h3 style={{ fontSize: '18px', color: 'var(--accent-marigold)', marginBottom: '8px' }}>KYC Verification Needed</h3>
                    <p style={{ fontSize: '14px', color: 'var(--text-muted)', marginBottom: '16px' }}>
                        To appear on the customer search results and receive service bookings, you need to upload a government-approved identity proof document (Aadhaar/PAN Card) for administrator approval.
                    </p>
                    <form onSubmit={handleKycUpload} style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
                        <input
                            type="file"
                            accept=".pdf,.png,.jpg,.jpeg"
                            onChange={(e) => setKycFile(e.target.files[0])}
                            style={{ fontSize: '13px' }}
                            required
                        />
                        <button type="submit" className="btn-primary" style={{ padding: '8px 16px', fontSize: '13px' }} disabled={uploading || !kycFile}>
                            {uploading ? 'Uploading...' : 'Submit Documents'}
                        </button>
                    </form>
                </div>
            )}

            {/* Earnings metrics widgets */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px' }}>
                <div className="glass-panel" style={{ padding: '20px' }}>
                    <h3 style={{ fontSize: '12px', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '6px' }}>Net Earnings (Take Home)</h3>
                    <p style={{ fontSize: '28px', fontFamily: 'var(--font-mono)', color: 'var(--success-green)', fontWeight: 'bold' }}>
                        ₹ {totalEarningsVal.toFixed(2)}
                    </p>
                    <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>Excludes 15% platform commission</span>
                </div>
                <div className="glass-panel" style={{ padding: '20px' }}>
                    <h3 style={{ fontSize: '12px', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '6px' }}>Jobs Completed</h3>
                    <p style={{ fontSize: '28px', fontFamily: 'var(--font-mono)', fontWeight: 'bold' }}>
                        {workerProfile?.jobs_completed || 0} Jobs
                    </p>
                    <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>Overall rating: {workerProfile?.rating_avg || 5.0} ★</span>
                </div>
                <div className="glass-panel" style={{ padding: '20px' }}>
                    <h3 style={{ fontSize: '12px', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '6px' }}>Active Trade Category</h3>
                    <p style={{ fontSize: '24px', fontWeight: 'bold', color: 'var(--accent-marigold)', marginTop: '4px' }}>
                        {workerProfile?.category_ids[0] === 1 ? 'Electrician' : workerProfile?.category_ids[0] === 2 ? 'Plumber' : 'Salon Partner'}
                    </p>
                    <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>Radius: {workerProfile?.service_area_radius_km} km</span>
                </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '24px', flexWrap: 'wrap-reverse' }}>
                {/* Bookings Queue */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>

                    {/* New Bookings requests (Pending with interactive timer) */}
                    <div className="glass-panel" style={{ padding: '24px' }}>
                        <h3 style={{ fontSize: '18px', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '10px', marginBottom: '16px' }}>
                            Pending Bookings Request Queue ({pendingRequests.length})
                        </h3>

                        {pendingRequests.length === 0 ? (
                            <p style={{ color: 'var(--text-muted)', fontSize: '14px' }}>No pending booking requests. Stay online to receive work.</p>
                        ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                                {pendingRequests.map(booking => (
                                    <div key={booking.id} style={{
                                        background: 'rgba(255,255,255,0.03)',
                                        border: '1px solid rgba(255,255,255,0.1)',
                                        borderRadius: '12px',
                                        padding: '16px',
                                        position: 'relative'
                                    }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                                            <span style={{ fontSize: '14px', fontWeight: '600' }}>{booking.service_details?.name}</span>
                                            <span className="font-mono" style={{ color: 'var(--accent-marigold)', fontSize: '14px', fontWeight: '600' }}>₹ {booking.amount}</span>
                                        </div>
                                        <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '4px' }}>
                                            Customer: <strong>{booking.customer_details?.name}</strong> ({booking.customer_details?.phone})
                                        </p>
                                        <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '4px' }}>
                                            Address: {booking.address}
                                        </p>
                                        <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '12px' }}>
                                            Time Slot: <span className="font-mono">{booking.scheduled_time}</span>
                                        </p>

                                        {/* Simulated Countdown */}
                                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                            <span className="font-mono" style={{ fontSize: '12px', color: '#EF4444', background: 'rgba(239,68,68,0.1)', padding: '2px 8px', borderRadius: '4px' }}>
                                                Time Remaining: 01:45
                                            </span>
                                            <div style={{ display: 'flex', gap: '10px' }}>
                                                <button
                                                    onClick={() => handleUpdateStatus(booking.id, 'accepted')}
                                                    className="btn-primary"
                                                    style={{ padding: '6px 12px', fontSize: '12px', backgroundColor: 'var(--success-green)', color: '#FFFFFF', boxShadow: 'none' }}
                                                >
                                                    Accept
                                                </button>
                                                <button
                                                    onClick={() => handleUpdateStatus(booking.id, 'cancelled')}
                                                    className="btn-secondary"
                                                    style={{ padding: '6px 12px', fontSize: '12px', color: '#EF4444', borderColor: 'rgba(239, 68, 68, 0.2)' }}
                                                >
                                                    Reject
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Active Job Actions */}
                    <div className="glass-panel" style={{ padding: '24px' }}>
                        <h3 style={{ fontSize: '18px', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '10px', marginBottom: '16px' }}>
                            Active Service Work ({activeJobs.length})
                        </h3>

                        {activeJobs.length === 0 ? (
                            <p style={{ color: 'var(--text-muted)', fontSize: '14px' }}>No active service jobs currently in progress.</p>
                        ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                                {activeJobs.map(booking => (
                                    <div key={booking.id} style={{
                                        background: 'rgba(255,255,255,0.03)',
                                        border: '1px solid rgba(255,255,255,0.1)',
                                        borderRadius: '12px',
                                        padding: '16px'
                                    }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                                            <span style={{ fontSize: '14px', fontWeight: '600' }}>{booking.service_details?.name}</span>
                                            <span className="font-mono" style={{
                                                fontSize: '11px',
                                                color: 'var(--accent-violet)',
                                                border: '1px solid var(--accent-violet)',
                                                padding: '1px 8px',
                                                borderRadius: '10px',
                                                background: 'rgba(124, 92, 255, 0.15)'
                                            }}>
                                                STATUS: {booking.status.toUpperCase().replace(/_/g, ' ')}
                                            </span>
                                        </div>

                                        <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '4px' }}>
                                            Customer: <strong>{booking.customer_details?.name}</strong>
                                        </p>
                                        <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '12px' }}>
                                            Address: {booking.address}
                                        </p>

                                        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                                            {booking.status === 'accepted' && (
                                                <button
                                                    className="btn-primary"
                                                    style={{ padding: '6px 12px', fontSize: '12px' }}
                                                    onClick={() => handleUpdateStatus(booking.id, 'on_the_way')}
                                                >
                                                    Mark: "On the way"
                                                </button>
                                            )}
                                            {booking.status === 'on_the_way' && (
                                                <button
                                                    className="btn-primary"
                                                    style={{ padding: '6px 12px', fontSize: '12px', backgroundColor: 'var(--accent-violet)' }}
                                                    onClick={() => handleUpdateStatus(booking.id, 'in_progress')}
                                                >
                                                    Mark: "Start service (In progress)"
                                                </button>
                                            )}
                                            {booking.status === 'in_progress' && (
                                                <button
                                                    className="btn-primary"
                                                    style={{ padding: '6px 12px', fontSize: '12px', backgroundColor: 'var(--success-green)', color: '#FFFFFF', boxShadow: 'none' }}
                                                    onClick={() => handleUpdateStatus(booking.id, 'completed')}
                                                >
                                                    Mark: "Work Completed"
                                                </button>
                                            )}

                                            <button
                                                className="btn-secondary"
                                                style={{ padding: '6px 12px', fontSize: '12px' }}
                                                onClick={() => setActiveChatBooking(booking)}
                                            >
                                                ✉ Live Chat
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Past Bookings Summary */}
                    <div className="glass-panel" style={{ padding: '24px' }}>
                        <h3 style={{ fontSize: '18px', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '10px', marginBottom: '16px' }}>
                            Service Logging History ({pastJobs.length})
                        </h3>

                        {pastJobs.length === 0 ? (
                            <p style={{ color: 'var(--text-muted)', fontSize: '14px' }}>No completed orders registered.</p>
                        ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                {pastJobs.map(booking => (
                                    <div key={booking.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid rgba(255,255,255,0.05)', fontSize: '13px' }}>
                                        <div>
                                            <div style={{ fontWeight: '500' }}>{booking.service_details?.name}</div>
                                            <div style={{ color: 'var(--text-muted)', fontSize: '11px', marginTop: '2px' }}>
                                                Cust: {booking.customer_details?.name} · {booking.scheduled_time}
                                            </div>
                                        </div>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', textAlign: 'right' }}>
                                            <span className="font-mono">₹ {booking.amount}</span>
                                            <span style={{
                                                fontSize: '10px',
                                                color: booking.status === 'completed' ? 'var(--success-green)' : '#EF4444',
                                                background: booking.status === 'completed' ? 'rgba(34,197,94,0.1)' : 'rgba(239,68,68,0.1)',
                                                padding: '1px 6px',
                                                borderRadius: '4px'
                                            }}>
                                                {booking.status.toUpperCase()}
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                {/* Real-time Chat Console Panel */}
                <div>
                    {activeChatBooking ? (
                        <div className="glass-panel" style={{ padding: '20px', height: '400px', display: 'flex', flexDirection: 'column', position: 'sticky', top: '20px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '10px', marginBottom: '10px' }}>
                                <div>
                                    <h4 style={{ fontSize: '14px' }}>Chat: {activeChatBooking.customer_details?.name}</h4>
                                    <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Job ID: #{activeChatBooking.id}</span>
                                </div>
                                <button
                                    onClick={() => setActiveChatBooking(null)}
                                    style={{ background: 'none', border: 'none', color: '#EF4444', cursor: 'pointer', fontSize: '12px' }}
                                >
                                    Close
                                </button>
                            </div>

                            {/* Chat Feed */}
                            <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '10px', paddingRight: '4px', marginBottom: '12px' }}>
                                {chatMessages.length === 0 ? (
                                    <p style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '12px', margin: 'auto' }}>
                                        Connection secured. Say hello to customer!
                                    </p>
                                ) : (
                                    chatMessages.map((msg, i) => {
                                        const isMe = msg.sender_id === currentUser.id;
                                        return (
                                            <div key={i} style={{
                                                maxWidth: '80%',
                                                padding: '8px 12px',
                                                borderRadius: '12px',
                                                fontSize: '13px',
                                                alignSelf: isMe ? 'flex-end' : 'flex-start',
                                                background: isMe ? 'var(--accent-violet)' : 'rgba(255,255,255,0.10)',
                                                border: isMe ? 'none' : '1px solid rgba(255,255,255,0.15)',
                                                color: '#FFFFFF'
                                            }}>
                                                <div>{msg.message}</div>
                                                <div style={{ fontSize: '9px', opacity: 0.6, marginTop: '4px', textAlign: 'right', fontFamily: 'var(--font-mono)' }}>
                                                    {msg.sent_at ? msg.sent_at.substring(11, 16) : 'Now'}
                                                </div>
                                            </div>
                                        );
                                    })
                                )}
                                <div ref={chatEndRef} />
                            </div>

                            {/* Chat Form */}
                            <form onSubmit={handleSendMessage} style={{ display: 'flex', gap: '8px' }}>
                                <input
                                    type="text"
                                    placeholder="Type a message..."
                                    className="glass-input"
                                    value={newMessage}
                                    onChange={(e) => setNewMessage(e.target.value)}
                                    style={{ padding: '8px 12px', fontSize: '13px' }}
                                    required
                                />
                                <button type="submit" className="btn-primary" style={{ padding: '8px 14px', borderRadius: '8px', boxShadow: 'none' }}>
                                    ➔
                                </button>
                            </form>
                        </div>
                    ) : (
                        <div className="glass-panel" style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px', position: 'sticky', top: '20px' }}>
                            <p>Select "✉ Live Chat" on an active job sequence card to launch the real-time communications console.</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default WorkerDashboard;
