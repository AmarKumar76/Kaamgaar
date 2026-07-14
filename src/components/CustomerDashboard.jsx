import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import VerifiedBadge from './VerifiedBadge';
import io from 'socket.io-client';

const CustomerDashboard = () => {
    const { currentUser, getAuthHeaders, API_URL } = useAuth();

    // States
    const [categories, setCategories] = useState([]);
    const [selectedCategory, setSelectedCategory] = useState(null);
    const [workers, setWorkers] = useState([]);
    const [loadingWorkers, setLoadingWorkers] = useState(false);
    const [selectedWorker, setSelectedWorker] = useState(null);
    const [workerDetails, setWorkerDetails] = useState(null);
    const [loadingDetails, setLoadingDetails] = useState(false);
    const [bookings, setBookings] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');

    // Booking Drawer & Checkout State
    const [selectedService, setSelectedService] = useState(null);
    const [scheduledTime, setScheduledTime] = useState('');
    const [address, setAddress] = useState('');
    const [showCheckout, setShowCheckout] = useState(false);
    const [bookingInProgress, setBookingInProgress] = useState(false);

    // Review states
    const [activeReviewBooking, setActiveReviewBooking] = useState(null);
    const [reviewRating, setReviewRating] = useState(5);
    const [reviewComment, setReviewComment] = useState('');

    // Chat Console States
    const [activeChatBooking, setActiveChatBooking] = useState(null);
    const [chatMessages, setChatMessages] = useState([]);
    const [newMessage, setNewMessage] = useState('');
    const socketRef = useRef(null);
    const chatEndRef = useRef(null);

    // Load Categories & Bookings on mount
    useEffect(() => {
        const fetchInit = async () => {
            try {
                const catRes = await fetch(`${API_URL}/categories`);
                if (catRes.ok) {
                    const catData = await catRes.json();
                    setCategories(catData);
                    if (catData.length > 0) {
                        handleSelectCategory(catData[0]); // Select first category by default
                    }
                }

                fetchBookings();
            } catch (err) {
                console.error(err);
            }
        };
        fetchInit();
    }, []);

    const fetchBookings = async () => {
        try {
            const res = await fetch(`${API_URL}/bookings/me`, {
                headers: getAuthHeaders()
            });
            if (res.ok) {
                const data = await res.json();
                setBookings(data);
            }
        } catch (e) {
            console.error(e);
        }
    };

    const handleSelectCategory = async (category) => {
        setSelectedCategory(category);
        setLoadingWorkers(true);
        try {
            const res = await fetch(`${API_URL}/workers?category_id=${category.id}`);
            if (res.ok) {
                const data = await res.json();
                setWorkers(data);
            }
        } catch (e) {
            console.error(e);
        }
        setLoadingWorkers(false);
    };

    const handleSearch = async (e) => {
        e.preventDefault();
        setLoadingWorkers(true);
        try {
            const url = selectedCategory
                ? `${API_URL}/workers?category_id=${selectedCategory.id}&q=${searchQuery}`
                : `${API_URL}/workers?q=${searchQuery}`;
            const res = await fetch(url);
            if (res.ok) {
                const data = await res.json();
                setWorkers(data);
            }
        } catch (e) {
            console.error(e);
        }
        setLoadingWorkers(false);
    };

    const handleOpenWorker = async (worker) => {
        setSelectedWorker(worker);
        setLoadingDetails(true);
        setSelectedService(null);
        try {
            const res = await fetch(`${API_URL}/workers/${worker.id}`);
            if (res.ok) {
                const data = await res.json();
                setWorkerDetails(data);
            }
        } catch (e) {
            console.error(e);
        }
        setLoadingDetails(false);
    };

    // Socket setup for customer chat
    useEffect(() => {
        if (activeChatBooking) {
            socketRef.current = io('http://localhost:5000');

            socketRef.current.emit('join', { booking_id: activeChatBooking.id });

            socketRef.current.on('message', (msg) => {
                setChatMessages((prev) => {
                    if (prev.find(m => m.id === msg.id)) return prev;
                    return [...prev, msg];
                });
            });

            return () => {
                if (socketRef.current) {
                    socketRef.current.disconnect();
                }
            };
        }
    }, [activeChatBooking]);

    useEffect(() => {
        chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [chatMessages]);

    const handleSendChatMessage = (e) => {
        e.preventDefault();
        if (!newMessage.trim() || !socketRef.current) return;

        socketRef.current.emit('message', {
            booking_id: activeChatBooking.id,
            sender_id: currentUser.id,
            message: newMessage.trim()
        });
        setNewMessage('');
    };

    // Submit Booking Workflow
    const handleInitiateBooking = (e) => {
        e.preventDefault();
        if (!selectedService || !scheduledTime || !address) {
            alert('Please fill out booking time slot and address!');
            return;
        }
        setShowCheckout(true);
    };

    const handleCompleteCheckout = async () => {
        setBookingInProgress(true);
        try {
            // 1. Create simulated Razorpay checkout order
            const payRes = await fetch(`${API_URL}/payments/create-order`, {
                method: 'POST',
                headers: getAuthHeaders(),
                body: JSON.stringify({ amount: selectedService.price })
            });
            const payData = await payRes.json();

            if (payRes.ok && payData.status === 'success') {
                // 2. Register Booking details
                const bookRes = await fetch(`${API_URL}/bookings`, {
                    method: 'POST',
                    headers: getAuthHeaders(),
                    body: JSON.stringify({
                        worker_id: selectedWorker.id,
                        service_id: selectedService.id,
                        scheduled_time: scheduledTime,
                        address: address
                    })
                });
                const bookData = await bookRes.json();

                if (bookRes.ok && bookData.status === 'success') {
                    alert('Booking Confirmed! Worker has been paged in real-time.');
                    setShowCheckout(false);
                    setSelectedWorker(null);
                    setWorkerDetails(null);
                    setSelectedService(null);
                    fetchBookings();
                }
            }
        } catch (err) {
            console.error(err);
            alert('Booking transaction failed.');
        }
        setBookingInProgress(false);
    };

    // Review submission
    const handleSubmitReview = async (e) => {
        e.preventDefault();
        try {
            const res = await fetch(`${API_URL}/reviews`, {
                method: 'POST',
                headers: getAuthHeaders(),
                body: JSON.stringify({
                    booking_id: activeReviewBooking.id,
                    rating: parseInt(reviewRating),
                    comment: reviewComment
                })
            });
            if (res.ok) {
                alert('Thank you for your rating!');
                setActiveReviewBooking(null);
                setReviewComment('');
                fetchBookings();
            } else {
                const error = await res.json();
                alert(error.message || 'Failed to submit review');
            }
        } catch (err) {
            console.log(err);
        }
    };

    return (
        <div style={{ maxWidth: '1200px', width: '95%', margin: '20px auto', display: 'grid', gridTemplateColumns: '1fr', gap: '30px' }}>

            {/* Category selector grid */}
            <div>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '28px', marginBottom: '16px' }}>Service Categories</h2>
                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
                    gap: '16px'
                }}>
                    {categories.map(cat => {
                        const isSel = selectedCategory?.id === cat.id;
                        return (
                            <div
                                key={cat.id}
                                onClick={() => handleSelectCategory(cat)}
                                className="glass-panel glass-panel-hover"
                                style={{
                                    padding: '24px 16px',
                                    textAlign: 'center',
                                    cursor: 'pointer',
                                    borderColor: isSel ? 'var(--accent-marigold)' : 'var(--glass-border)',
                                    background: isSel ? 'rgba(246, 166, 35, 0.12)' : 'var(--glass-fill)'
                                }}
                            >
                                {/* Visual Category Emoji */}
                                <div style={{ fontSize: '32px', marginBottom: '8px' }}>
                                    {cat.icon_key === 'Zap' ? '⚡' : cat.icon_key === 'Droplet' ? '💧' : cat.icon_key === 'Sparkles' ? '✨' : cat.icon_key === 'Hammer' ? '🔨' : '🔧'}
                                </div>
                                <h3 style={{ fontSize: '15px', fontWeight: '600' }}>{cat.name}</h3>
                                <p style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px', height: '28px', overflow: 'hidden' }}>{cat.description}</p>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Filter and Search Section */}
            <div className="glass-panel" style={{ padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
                <form onSubmit={handleSearch} style={{ display: 'flex', gap: '10px', flex: 1, minWidth: '280px' }}>
                    <input
                        type="text"
                        placeholder={`Search service pros in ${selectedCategory?.name || 'marketplace'}...`}
                        className="glass-input"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        style={{ padding: '8px 14px' }}
                    />
                    <button type="submit" className="btn-primary" style={{ padding: '8px 16px', fontSize: '13px' }}>Search</button>
                </form>
                <div style={{ display: 'flex', alignItems: 'center', gap: '20px', fontSize: '13px', color: 'var(--text-muted)' }}>
                    <div>Location: <strong style={{ color: '#FFFFFF' }}>HSR Layout, Bangalore 📍</strong></div>
                    <div>Near matching: <strong style={{ color: 'var(--success-green)' }}>5 Pros Online</strong></div>
                </div>
            </div>

            {/* Primary Market Layout split */}
            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '24px', flexWrap: 'wrap' }}>

                {/* Worker Cards List */}
                <div>
                    <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '22px', marginBottom: '16px' }}>
                        Available {selectedCategory?.name} Pros
                    </h2>

                    {loadingWorkers ? (
                        <div style={{ color: 'var(--text-muted)' }}>Searching nearby workers...</div>
                    ) : workers.length === 0 ? (
                        <div className="glass-panel" style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>
                            No verified service professionals found in this sector. Clear filters or adjust category selection.
                        </div>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                            {workers.map(worker => (
                                <div key={worker.id} className="glass-panel" style={{ padding: '20px', display: 'flex', gap: '16px', flexWrap: 'wrap', position: 'relative' }}>

                                    {/* Photo with Overlay Badge stamp if Verified */}
                                    <div style={{ position: 'relative', width: '100px', height: '100px', flexShrink: 0 }}>
                                        <img
                                            src={worker.user_details?.profile_photo_url || "https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&q=80&w=150"}
                                            alt=""
                                            style={{ width: '100%', height: '100%', borderRadius: '12px', objectFit: 'cover' }}
                                        />
                                        {worker.kyc_status === 'verified' && <VerifiedBadge />}
                                    </div>

                                    {/* Bio details */}
                                    <div style={{ flex: 1, minWidth: '220px' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                            <div>
                                                <h3 style={{ fontSize: '18px', fontWeight: '700' }}>{worker.user_details?.name}</h3>
                                                <span style={{ fontSize: '11px', color: 'var(--accent-marigold)', background: 'rgba(246, 166, 35, 0.1)', padding: '2px 8px', borderRadius: '4px', display: 'inline-block', marginTop: '4px' }}>
                                                    {worker.years_experience} Years Exp
                                                </span>
                                            </div>
                                            <div className="font-mono" style={{ textAlign: 'right' }}>
                                                <div style={{ color: '#F6A623', fontWeight: 'bold' }}>{worker.rating_avg} ★</div>
                                                <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>{worker.jobs_completed} jobs completed</div>
                                            </div>
                                        </div>

                                        <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: '10px', lineHeight: '1.4' }}>
                                            {worker.bio}
                                        </p>

                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '16px', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '12px' }}>
                                            <span style={{ fontSize: '12px', color: 'var(--success-green)' }}>
                                                ⬤ {worker.is_online ? 'Accepting bookings' : 'Offline'}
                                            </span>
                                            <button onClick={() => handleOpenWorker(worker)} className="btn-primary" style={{ padding: '6px 14px', fontSize: '12px' }}>
                                                View Rates & Book
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Real-time booking history lists & chat console side dock */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>

                    {/* Active Chats messaging dock */}
                    {activeChatBooking ? (
                        <div className="glass-panel" style={{ padding: '16px', height: '350px', display: 'flex', flexDirection: 'column' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '8px', marginBottom: '8px' }}>
                                <div>
                                    <h4 style={{ fontSize: '13px' }}>Chat: {activeChatBooking.worker_details?.user_details?.name}</h4>
                                    <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>Job Status: {activeChatBooking.status}</span>
                                </div>
                                <button onClick={() => setActiveChatBooking(null)} style={{ background: 'none', border: 'none', color: '#EF4444', cursor: 'pointer', fontSize: '12px' }}>✕</button>
                            </div>

                            {/* Feed */}
                            <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '8px', paddingRight: '4px', marginBottom: '8px' }}>
                                {chatMessages.map((msg, i) => {
                                    const isMe = msg.sender_id === currentUser.id;
                                    return (
                                        <div key={i} style={{
                                            maxWidth: '85%',
                                            padding: '6px 10px',
                                            borderRadius: '10px',
                                            fontSize: '12.5px',
                                            alignSelf: isMe ? 'flex-end' : 'flex-start',
                                            background: isMe ? 'var(--accent-violet)' : 'rgba(255,255,255,0.1)',
                                            color: '#FFFFFF'
                                        }}>
                                            {msg.message}
                                        </div>
                                    );
                                })}
                                <div ref={chatEndRef} />
                            </div>

                            <form onSubmit={handleSendChatMessage} style={{ display: 'flex', gap: '6px' }}>
                                <input
                                    type="text"
                                    className="glass-input"
                                    value={newMessage}
                                    onChange={(e) => setNewMessage(e.target.value)}
                                    placeholder="Ask a question..."
                                    style={{ padding: '6px 10px', fontSize: '12px' }}
                                />
                                <button type="submit" className="btn-primary" style={{ padding: '6px 10px', boxShadow: 'none' }}>➔</button>
                            </form>
                        </div>
                    ) : (
                        <div className="glass-panel" style={{ padding: '16px', fontSize: '12.5px', color: 'var(--text-muted)', textAlign: 'center' }}>
                            Select "Live Chat" in your booking tracker below to sync real-time alerts.
                        </div>
                    )}

                    {/* Customer Booking tracker */}
                    <div className="glass-panel" style={{ padding: '20px' }}>
                        <h3 style={{ fontSize: '16px', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '8px', marginBottom: '12px' }}>
                            My Orders & Status
                        </h3>

                        {bookings.length === 0 ? (
                            <p style={{ color: 'var(--text-muted)', fontSize: '12.5px' }}>No bookings found.</p>
                        ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                {bookings.map(book => {
                                    const isActive = ['pending', 'accepted', 'on_the_way', 'in_progress'].includes(book.status);
                                    return (
                                        <div key={book.id} style={{
                                            background: 'rgba(255, 255, 255, 0.02)',
                                            border: '1px solid rgba(255,255,255,0.06)',
                                            borderRadius: '8px',
                                            padding: '10px',
                                            fontSize: '12.5px'
                                        }}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: '500' }}>
                                                <span>{book.service_details?.name}</span>
                                                <span className="font-mono">₹ {book.amount}</span>
                                            </div>
                                            <div style={{ color: 'var(--text-muted)', fontSize: '11px', marginTop: '2px' }}>
                                                Pro: {book.worker_details?.user_details?.name}
                                            </div>

                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '10px', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '8px' }}>
                                                <span className="font-mono" style={{
                                                    fontSize: '10px',
                                                    color: book.status === 'completed' ? 'var(--success-green)' : book.status === 'cancelled' ? '#EF4444' : 'var(--accent-marigold)',
                                                    fontWeight: 'bold'
                                                }}>
                                                    {book.status.toUpperCase().replace(/_/g, ' ')}
                                                </span>

                                                <div style={{ display: 'flex', gap: '6px' }}>
                                                    {isActive && (
                                                        <button
                                                            onClick={() => {
                                                                setActiveChatBooking(book);
                                                                setChatMessages([]);
                                                            }}
                                                            style={{ background: 'none', border: 'none', color: 'var(--accent-violet)', cursor: 'pointer', fontWeight: '600' }}
                                                        >
                                                            Live Chat
                                                        </button>
                                                    )}

                                                    {book.status === 'completed' && !book.review && (
                                                        <button
                                                            onClick={() => setActiveReviewBooking(book)}
                                                            style={{ background: 'none', border: 'none', color: 'var(--accent-marigold)', cursor: 'pointer', fontWeight: '600' }}
                                                        >
                                                            Rate Pro
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Review Modal popup */}
            {activeReviewBooking && (
                <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
                    <div className="glass-panel" style={{ padding: '24px', maxWidth: '400px', width: '90%' }}>
                        <h3 style={{ fontSize: '20px', marginBottom: '12px' }}>Review {activeReviewBooking.worker_details?.user_details?.name}</h3>
                        <form onSubmit={handleSubmitReview} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                            <div>
                                <label style={{ display: 'block', fontSize: '12px', color: 'var(--text-muted)', marginBottom: '6px' }}>Select Rating Stars</label>
                                <select value={reviewRating} onChange={(e) => setReviewRating(e.target.value)} className="glass-input">
                                    <option value="5" style={{ background: '#0F1C3F' }}>5 Stars - Excellent service</option>
                                    <option value="4" style={{ background: '#0F1C3F' }}>4 Stars - Good work</option>
                                    <option value="3" style={{ background: '#0F1C3F' }}>3 Stars - Average</option>
                                    <option value="2" style={{ background: '#0F1C3F' }}>2 Stars - Fair</option>
                                    <option value="1" style={{ background: '#0F1C3F' }}>1 Star - Poor work quality</option>
                                </select>
                            </div>

                            <div>
                                <label style={{ display: 'block', fontSize: '12px', color: 'var(--text-muted)', marginBottom: '6px' }}>Written Feedback</label>
                                <textarea
                                    rows={3}
                                    className="glass-input"
                                    value={reviewComment}
                                    onChange={(e) => setReviewComment(e.target.value)}
                                    placeholder="Share details of your experience..."
                                    required
                                />
                            </div>

                            <div style={{ display: 'flex', gap: '10px' }}>
                                <button type="button" onClick={() => setActiveReviewBooking(null)} className="btn-secondary" style={{ flex: 1 }}>Cancel</button>
                                <button type="submit" className="btn-primary" style={{ flex: 1 }}>Submit Review</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Worker Profile Detail & Booking Drawer Modal */}
            {selectedWorker && (
                <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(6px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50 }}>
                    <div className="glass-panel" style={{ padding: '30px', maxWidth: '600px', width: '90%', maxHeight: '90vh', overflowY: 'auto' }}>

                        <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '16px', marginBottom: '20px' }}>
                            <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
                                <img
                                    src={selectedWorker.user_details?.profile_photo_url || "https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&q=80&w=150"}
                                    alt=""
                                    style={{ width: '60px', height: '60px', borderRadius: '12px', objectFit: 'cover' }}
                                />
                                <div>
                                    <h3 style={{ fontSize: '20px', fontWeight: '700' }}>{selectedWorker.user_details?.name}</h3>
                                    <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{selectedWorker.years_experience} Years Experience</p>
                                </div>
                            </div>
                            <button
                                onClick={() => {
                                    setSelectedWorker(null);
                                    setWorkerDetails(null);
                                    setSelectedService(null);
                                }}
                                style={{ background: 'none', border: 'none', color: '#FFFFFF', cursor: 'pointer', fontSize: '20px' }}
                            >
                                ✕
                            </button>
                        </div>

                        {loadingDetails ? (
                            <p style={{ color: 'var(--text-muted)' }}>Loading services and feedback...</p>
                        ) : workerDetails && (
                            <div>
                                <div style={{ marginBottom: '20px' }}>
                                    <h4 style={{ fontSize: '14px', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '8px' }}>About Me</h4>
                                    <p style={{ fontSize: '13.5px', lineHeight: '1.5' }}>{workerDetails.profile?.bio}</p>
                                </div>

                                <div style={{ marginBottom: '24px' }}>
                                    <h4 style={{ fontSize: '14px', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '8px' }}>Available Services & Rates</h4>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                        {workerDetails.services.map(ser => {
                                            const isSel = selectedService?.id === ser.id;
                                            return (
                                                <div
                                                    key={ser.id}
                                                    onClick={() => setSelectedService(ser)}
                                                    style={{
                                                        background: isSel ? 'rgba(124, 92, 255, 0.15)' : 'rgba(255, 255, 255, 0.03)',
                                                        border: `1.5px solid ${isSel ? 'var(--accent-violet)' : 'rgba(255,255,255,0.1)'}`,
                                                        borderRadius: '8px',
                                                        padding: '12px 14px',
                                                        cursor: 'pointer',
                                                        display: 'flex',
                                                        justifyContent: 'space-between',
                                                        alignItems: 'center'
                                                    }}
                                                >
                                                    <div>
                                                        <span style={{ fontSize: '13.5px', fontWeight: '600', display: 'block' }}>{ser.name}</span>
                                                        <span style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px', display: 'block' }}>{ser.notes || 'Includes tooling and setup.'}</span>
                                                    </div>
                                                    <div style={{ textAlign: 'right' }}>
                                                        <span className="font-mono" style={{ fontWeight: '700', color: 'var(--accent-marigold)' }}>₹ {ser.price}</span>
                                                        <span style={{ fontSize: '10px', color: 'var(--text-muted)', display: 'block' }}>per {ser.unit}</span>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>

                                {/* Reviews section */}
                                <div style={{ marginBottom: '24px' }}>
                                    <h4 style={{ fontSize: '14px', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '10px' }}>Customer Reviews ({workerDetails.reviews?.length || 0})</h4>
                                    {workerDetails.reviews.length === 0 ? (
                                        <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>No written feedback logs yet.</p>
                                    ) : (
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                            {workerDetails.reviews.map(re => (
                                                <div key={re.id} style={{ background: 'rgba(255,255,255,0.02)', padding: '10px', borderRadius: '6px', fontSize: '12px' }}>
                                                    <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: '500', marginBottom: '4px' }}>
                                                        <span>{re.customer_name}</span>
                                                        <span style={{ color: 'var(--accent-marigold)' }}>{re.rating} ★</span>
                                                    </div>
                                                    <div style={{ color: 'var(--text-muted)' }}>"{re.comment}"</div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                {/* Sticky Glass Booking panel/form inside modal */}
                                {selectedService && (
                                    <div className="glass-panel" style={{
                                        position: 'sticky',
                                        bottom: 0,
                                        left: 0,
                                        right: 0,
                                        background: 'rgba(15, 28, 63, 0.95)',
                                        border: '1.5px solid var(--accent-marigold)',
                                        padding: '16px',
                                        borderRadius: '12px',
                                        boxShadow: '0 -8px 24px rgba(0,0,0,0.5)',
                                        marginTop: '20px'
                                    }}>
                                        <form onSubmit={handleInitiateBooking} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                                                <span>Booking Target: <strong>{selectedService.name}</strong></span>
                                                <span className="font-mono" style={{ color: 'var(--accent-marigold)', fontWeight: 'bold' }}>Total: ₹ {selectedService.price}</span>
                                            </div>

                                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                                                <div>
                                                    <label style={{ fontSize: '10px', color: 'var(--text-muted)', display: 'block', marginBottom: '3px' }}>Date & Time Slot</label>
                                                    <input
                                                        type="text"
                                                        placeholder="e.g. 2026-07-10 10:00 AM"
                                                        className="glass-input"
                                                        style={{ padding: '6px 10px', fontSize: '12px' }}
                                                        value={scheduledTime}
                                                        onChange={(e) => setScheduledTime(e.target.value)}
                                                        required
                                                    />
                                                </div>
                                                <div>
                                                    <label style={{ fontSize: '10px', color: 'var(--text-muted)', display: 'block', marginBottom: '3px' }}>Work Address</label>
                                                    <input
                                                        type="text"
                                                        placeholder="Flat/House No, Sector"
                                                        className="glass-input"
                                                        style={{ padding: '6px 10px', fontSize: '12px' }}
                                                        value={address}
                                                        onChange={(e) => setAddress(e.target.value)}
                                                        required
                                                    />
                                                </div>
                                            </div>

                                            <button type="submit" className="btn-primary" style={{ padding: '8px', fontSize: '13px', width: '100%' }}>
                                                Book & Pay Setup
                                            </button>
                                        </form>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* RAZORPAY SIMULATED CHECKOUT GATEWAY */}
            {showCheckout && (
                <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(6px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 200 }}>
                    <div className="glass-panel" style={{ padding: '30px', maxWidth: '400px', width: '90%', border: '1px solid var(--accent-violet)', background: '#0F1A3A', textAlign: 'center' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '12px', marginBottom: '20px' }}>
                            <div style={{ color: 'var(--accent-marigold)', fontWeight: 'bold', fontSize: '14px' }}>💳 RAZORPAY SECURE DIRECT</div>
                            <button onClick={() => setShowCheckout(false)} style={{ background: 'none', border: 'none', color: '#FFFFFF', cursor: 'pointer' }}>✕</button>
                        </div>

                        <h3 style={{ fontSize: '18px', color: 'var(--text-muted)', marginBottom: '8px' }}>Payment Checkout Order</h3>
                        <p className="font-mono" style={{ fontSize: '32px', color: '#FFFFFF', fontWeight: '800', marginBottom: '6px' }}>₹ {selectedService?.price.toFixed(2)}</p>
                        <p style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '24px' }}>Order Ref: pay_ref_{selectedService?.id}_{intTimestamp()}</p>

                        <div className="glass-panel" style={{ padding: '16px', background: 'rgba(255,255,255,0.02)', textAlign: 'left', marginBottom: '24px', fontSize: '12px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', margin: '4px 0' }}>
                                <span>Standard Charges</span>
                                <span>₹ {selectedService?.price}</span>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', margin: '4px 0', borderBottom: '1px solid rgba(255,255,255,0.08)', paddingBottom: '6px' }}>
                                <span>Transaction & GST Fees</span>
                                <span style={{ color: 'var(--success-green)' }}>FREE</span>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', margin: '6px 0', fontWeight: 'bold' }}>
                                <span>Paid via UPI/Card</span>
                                <span>₹ {selectedService?.price}</span>
                            </div>
                        </div>

                        <button
                            onClick={handleCompleteCheckout}
                            className="btn-primary"
                            style={{ width: '100%', padding: '12px' }}
                            disabled={bookingInProgress}
                        >
                            {bookingInProgress ? 'Processing Payment...' : 'Authorize Transaction Now'}
                        </button>

                        <p style={{ fontSize: '9px', color: 'var(--text-muted)', marginTop: '12px' }}>
                            🔒 Secured 256-bit encryption. UPI, NetBanking and Cards accepted.
                        </p>
                    </div>
                </div>
            )}
        </div>
    );
};

// Helper timestamp
const intTimestamp = () => Math.floor(Date.now() / 1000);

export default CustomerDashboard;
