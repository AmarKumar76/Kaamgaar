import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { isSupabaseConfigured } from '../lib/supabase';

// ── Icons ─────────────────────────────────────────────────────────────────
const HomeIcon = () => (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
        <polyline points="9 22 9 12 15 12 15 22" />
    </svg>
);

const WrenchIcon = () => (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z" />
    </svg>
);

const GoogleIcon = () => (
    <svg width="18" height="18" viewBox="0 0 24 24">
        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/>
        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
    </svg>
);

const EyeIcon = ({ show }) => show ? (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24" />
        <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
) : (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
        <circle cx="12" cy="12" r="3" />
    </svg>
);

// ── Styles ────────────────────────────────────────────────────────────────
const styles = {
    page: {
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px 16px',
    },
    container: {
        width: '100%',
        maxWidth: '460px',
    },
    brand: {
        textAlign: 'center',
        marginBottom: '32px',
    },
    brandTitle: {
        fontSize: '48px',
        fontFamily: 'var(--font-display)',
        fontWeight: '800',
        color: 'var(--accent-marigold)',
        letterSpacing: '-0.02em',
        lineHeight: 1,
        marginBottom: '6px',
    },
    brandSub: {
        color: 'var(--text-muted)',
        fontSize: '14px',
        fontWeight: '500',
        letterSpacing: '0.02em',
    },
    roleSection: {
        marginBottom: '20px',
    },
    roleLabel: {
        fontSize: '11px',
        fontWeight: '700',
        letterSpacing: '0.12em',
        color: 'var(--text-muted)',
        textTransform: 'uppercase',
        textAlign: 'center',
        marginBottom: '12px',
    },
    roleGrid: {
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: '10px',
    },
    roleCard: (isActive, color) => ({
        padding: '20px 16px',
        borderRadius: '14px',
        border: `2px solid ${isActive ? color : 'rgba(255,255,255,0.1)'}`,
        background: isActive
            ? `linear-gradient(135deg, ${color}18 0%, ${color}08 100%)`
            : 'rgba(255,255,255,0.04)',
        cursor: 'pointer',
        transition: 'all 0.25s cubic-bezier(0.4,0,0.2,1)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '10px',
        textAlign: 'center',
        boxShadow: isActive ? `0 0 0 1px ${color}30, 0 8px 24px ${color}20` : 'none',
        transform: isActive ? 'translateY(-2px)' : 'none',
    }),
    roleIconWrap: (isActive, color) => ({
        width: '52px',
        height: '52px',
        borderRadius: '14px',
        background: isActive ? `${color}25` : 'rgba(255,255,255,0.07)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: isActive ? color : 'rgba(255,255,255,0.4)',
        transition: 'all 0.25s ease',
    }),
    roleTitle: (isActive, color) => ({
        fontSize: '15px',
        fontWeight: '700',
        color: isActive ? color : 'var(--text-primary)',
        transition: 'color 0.2s ease',
    }),
    roleDesc: {
        fontSize: '12px',
        color: 'var(--text-muted)',
        lineHeight: '1.4',
    },
    roleBadge: (color) => ({
        display: 'inline-block',
        fontSize: '10px',
        fontWeight: '700',
        letterSpacing: '0.08em',
        textTransform: 'uppercase',
        padding: '2px 8px',
        borderRadius: '20px',
        background: `${color}20`,
        color: color,
        border: `1px solid ${color}40`,
    }),
    panel: {
        background: 'rgba(255,255,255,0.06)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        border: '1px solid rgba(255,255,255,0.12)',
        borderRadius: '18px',
        padding: '28px',
        boxShadow: '0 8px 32px rgba(0,0,0,0.3)',
    },
    tabRow: {
        display: 'flex',
        background: 'rgba(0,0,0,0.2)',
        borderRadius: '10px',
        padding: '4px',
        marginBottom: '24px',
        gap: '4px',
    },
    tab: (isActive) => ({
        flex: 1,
        padding: '9px 0',
        borderRadius: '7px',
        border: 'none',
        cursor: 'pointer',
        fontFamily: 'var(--font-body)',
        fontSize: '14px',
        fontWeight: '600',
        transition: 'all 0.2s ease',
        background: isActive ? 'rgba(255,255,255,0.1)' : 'transparent',
        color: isActive ? 'var(--text-primary)' : 'var(--text-muted)',
        boxShadow: isActive ? '0 2px 8px rgba(0,0,0,0.2)' : 'none',
    }),
    fieldGroup: {
        display: 'flex',
        flexDirection: 'column',
        gap: '14px',
        marginBottom: '20px',
    },
    fieldLabel: {
        fontSize: '12px',
        fontWeight: '600',
        color: 'var(--text-muted)',
        marginBottom: '6px',
        display: 'block',
        letterSpacing: '0.04em',
        textTransform: 'uppercase',
    },
    inputWrap: {
        position: 'relative',
    },
    eyeBtn: {
        position: 'absolute',
        right: '12px',
        top: '50%',
        transform: 'translateY(-50%)',
        background: 'none',
        border: 'none',
        cursor: 'pointer',
        color: 'var(--text-muted)',
        display: 'flex',
        alignItems: 'center',
        padding: '4px',
    },
    divider: {
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        margin: '20px 0',
    },
    dividerLine: {
        flex: 1,
        height: '1px',
        background: 'rgba(255,255,255,0.1)',
    },
    dividerText: {
        fontSize: '12px',
        color: 'rgba(255,255,255,0.3)',
        fontWeight: '500',
    },
    googleBtn: {
        width: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '10px',
        padding: '12px',
        background: 'rgba(255,255,255,0.07)',
        border: '1px solid rgba(255,255,255,0.15)',
        borderRadius: '10px',
        color: 'var(--text-primary)',
        fontSize: '14px',
        fontWeight: '600',
        fontFamily: 'var(--font-body)',
        cursor: 'pointer',
        transition: 'all 0.2s ease',
    },
    primaryBtn: (color) => ({
        width: '100%',
        padding: '13px',
        background: `linear-gradient(135deg, ${color} 0%, ${color}cc 100%)`,
        color: color === '#F6A623' ? '#0F1C3F' : '#fff',
        border: 'none',
        borderRadius: '10px',
        fontSize: '15px',
        fontWeight: '700',
        fontFamily: 'var(--font-body)',
        cursor: 'pointer',
        transition: 'all 0.2s ease',
        boxShadow: `0 4px 16px ${color}40`,
        letterSpacing: '0.02em',
    }),
    errorBox: {
        background: 'rgba(239,68,68,0.12)',
        border: '1px solid rgba(239,68,68,0.4)',
        borderRadius: '8px',
        padding: '10px 14px',
        fontSize: '13px',
        color: '#FCA5A5',
        marginBottom: '16px',
    },
    successBox: {
        background: 'rgba(34,197,94,0.12)',
        border: '1px solid rgba(34,197,94,0.4)',
        borderRadius: '8px',
        padding: '10px 14px',
        fontSize: '13px',
        color: '#86EFAC',
        marginBottom: '16px',
    },
};

// ── Role Cards Data ───────────────────────────────────────────────────────
const ROLES = [
    {
        key: 'customer',
        label: 'Customer',
        badge: 'Client',
        desc: 'Book verified home services',
        color: '#F6A623',
        Icon: HomeIcon,
    },
    {
        key: 'worker',
        label: 'Worker',
        badge: 'Pro',
        desc: 'Offer your skills & earn',
        color: '#22C55E',
        Icon: WrenchIcon,
    },
];

// ── Main Component ─────────────────────────────────────────────────────────
const AuthOnboarding = () => {
    const { signInWithEmail, signUpWithEmail, signInWithGoogle } = useAuth();

    const [role, setRole] = useState('customer');
    const [tab, setTab] = useState('login'); // 'login' | 'signup'
    const [fullName, setFullName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPass, setShowPass] = useState(false);
    const [loading, setLoading] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');
    const [successMsg, setSuccessMsg] = useState('');

    const activeColor = role === 'customer' ? '#F6A623' : '#22C55E';

    const resetMessages = () => {
        setErrorMsg('');
        setSuccessMsg('');
    };

    // Translates raw Supabase error strings into human-friendly messages
    const translateError = (raw = '') => {
        const msg = raw.toLowerCase();
        if (msg.includes('rate limit') || msg.includes('email rate') || msg.includes('too many requests') || msg.includes('over_email_send_rate_limit')) {
            return '⚠️ Too many sign-up attempts. Supabase free tier limits email sends. Wait a few minutes and try again — or use Google sign-in instead.';
        }
        if (msg.includes('email not confirmed')) {
            return '📧 Your email is not confirmed yet. Check your inbox for a confirmation link — or ask your admin to disable email confirmation in Supabase Dashboard → Authentication → Email.';
        }
        if (msg.includes('invalid login') || msg.includes('invalid credentials') || msg.includes('invalid email or password')) {
            return 'Incorrect email or password. Double-check and try again.';
        }
        if (msg.includes('user already registered') || msg.includes('already been registered')) {
            return 'An account with this email already exists. Try signing in instead.';
        }
        if (msg.includes('password') && msg.includes('short')) {
            return 'Password must be at least 6 characters.';
        }
        if (msg.includes('network') || msg.includes('fetch')) {
            return 'Network error. Check your internet connection and try again.';
        }
        if (msg.includes('not configured')) {
            return 'Supabase is not configured. Add your credentials to the .env file.';
        }
        // Fallback: show raw error so nothing is silently swallowed
        return raw || 'Something went wrong. Please try again.';
    };

    const handleEmailAuth = async (e) => {
        e.preventDefault();
        resetMessages();
        setLoading(true);

        let result;
        if (tab === 'login') {
            result = await signInWithEmail(email, password);
        } else {
            if (!fullName.trim()) {
                setErrorMsg('Please enter your full name.');
                setLoading(false);
                return;
            }
            result = await signUpWithEmail(email, password, role, fullName.trim());
        }

        setLoading(false);
        if (!result.success) {
            setErrorMsg(translateError(result.error));
        } else if (result.needsConfirmation) {
            setSuccessMsg('✅ Account created! Check your inbox to confirm, then sign in. (If you\'re testing, disable email confirmations in Supabase Dashboard → Auth → Email.)');
            setTab('login');
        }
        // If success with user → AuthContext onAuthStateChange handles redirect
    };

    const handleGoogle = async () => {
        resetMessages();
        setLoading(true);
        const result = await signInWithGoogle(role);
        setLoading(false);
        if (!result.success) {
            setErrorMsg(translateError(result.error));
        }
        // On success, Supabase redirects the browser automatically
    };

    return (
        <div style={styles.page}>
            <div style={styles.container}>
                {/* ── Brand Header ─────────────────────────── */}
                <div style={styles.brand}>
                    <h1 style={styles.brandTitle}>KAAMGAR</h1>
                    <p style={styles.brandSub}>Ghar ka kaam, verified haathon se.</p>
                </div>

                {/* ── Role Selector ─────────────────────────── */}
                <div style={styles.roleSection}>
                    <p style={styles.roleLabel}>I am a</p>
                    <div style={styles.roleGrid}>
                        {ROLES.map(({ key, label, badge, desc, color, Icon }) => {
                            const isActive = role === key;
                            return (
                                <button
                                    key={key}
                                    onClick={() => { setRole(key); resetMessages(); }}
                                    style={styles.roleCard(isActive, color)}
                                    aria-pressed={isActive}
                                >
                                    <div style={styles.roleIconWrap(isActive, color)}>
                                        <Icon />
                                    </div>
                                    <div style={styles.roleTitle(isActive, color)}>{label}</div>
                                    <div style={styles.roleDesc}>{desc}</div>
                                    <span style={styles.roleBadge(color)}>{badge}</span>
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* ── Auth Panel ────────────────────────────── */}
                <div style={styles.panel}>
                    {/* Tab switcher */}
                    <div style={styles.tabRow} role="tablist">
                        <button
                            role="tab"
                            style={styles.tab(tab === 'login')}
                            onClick={() => { setTab('login'); resetMessages(); }}
                        >
                            Sign In
                        </button>
                        <button
                            role="tab"
                            style={styles.tab(tab === 'signup')}
                            onClick={() => { setTab('signup'); resetMessages(); }}
                        >
                            Sign Up
                        </button>
                    </div>

                    {/* ── Setup Notice (when .env not configured) ───── */}
                {!isSupabaseConfigured && (
                    <div style={{
                        background: 'rgba(124,92,255,0.12)',
                        border: '1px solid rgba(124,92,255,0.4)',
                        borderRadius: '10px',
                        padding: '14px 16px',
                        marginBottom: '20px',
                        fontSize: '13px',
                        color: 'rgba(200,185,255,0.9)',
                        lineHeight: '1.6',
                    }}>
                        <strong style={{ color: '#a78bfa' }}>⚙️ Setup Required</strong><br />
                        Add your Supabase credentials to <code style={{ background: 'rgba(255,255,255,0.1)', padding: '1px 5px', borderRadius: '4px' }}>.env</code>:<br />
                        <code style={{ fontSize: '11px', opacity: 0.8 }}>VITE_SUPABASE_URL</code> and <code style={{ fontSize: '11px', opacity: 0.8 }}>VITE_SUPABASE_ANON_KEY</code><br />
                        Get them at <strong>supabase.com → Settings → API</strong>
                    </div>
                )}

                {/* Error / Success messages */}
                    {errorMsg && <div style={styles.errorBox}>{errorMsg}</div>}
                    {successMsg && <div style={styles.successBox}>{successMsg}</div>}

                    {/* Google OAuth button */}
                    <button
                        id="google-auth-btn"
                        style={styles.googleBtn}
                        onClick={handleGoogle}
                        disabled={loading}
                        onMouseEnter={e => {
                            e.currentTarget.style.background = 'rgba(255,255,255,0.12)';
                            e.currentTarget.style.borderColor = 'rgba(255,255,255,0.25)';
                        }}
                        onMouseLeave={e => {
                            e.currentTarget.style.background = 'rgba(255,255,255,0.07)';
                            e.currentTarget.style.borderColor = 'rgba(255,255,255,0.15)';
                        }}
                    >
                        <GoogleIcon />
                        {tab === 'login' ? 'Sign in with Google' : 'Sign up with Google'}
                    </button>

                    {/* Divider */}
                    <div style={styles.divider}>
                        <div style={styles.dividerLine} />
                        <span style={styles.dividerText}>or with email</span>
                        <div style={styles.dividerLine} />
                    </div>

                    {/* Email/Password form */}
                    <form onSubmit={handleEmailAuth}>
                        <div style={styles.fieldGroup}>
                            {tab === 'signup' && (
                                <div>
                                    <label style={styles.fieldLabel} htmlFor="auth-name">Full Name</label>
                                    <input
                                        id="auth-name"
                                        type="text"
                                        className="glass-input"
                                        placeholder="e.g. Rahul Sharma"
                                        value={fullName}
                                        onChange={e => setFullName(e.target.value)}
                                        autoComplete="name"
                                        required
                                    />
                                </div>
                            )}
                            <div>
                                <label style={styles.fieldLabel} htmlFor="auth-email">Email Address</label>
                                <input
                                    id="auth-email"
                                    type="email"
                                    className="glass-input"
                                    placeholder="you@example.com"
                                    value={email}
                                    onChange={e => setEmail(e.target.value)}
                                    autoComplete="email"
                                    required
                                />
                            </div>
                            <div>
                                <label style={styles.fieldLabel} htmlFor="auth-password">Password</label>
                                <div style={styles.inputWrap}>
                                    <input
                                        id="auth-password"
                                        type={showPass ? 'text' : 'password'}
                                        className="glass-input"
                                        placeholder={tab === 'signup' ? 'Min. 6 characters' : 'Your password'}
                                        value={password}
                                        onChange={e => setPassword(e.target.value)}
                                        autoComplete={tab === 'signup' ? 'new-password' : 'current-password'}
                                        style={{ paddingRight: '42px' }}
                                        required
                                    />
                                    <button
                                        type="button"
                                        style={styles.eyeBtn}
                                        onClick={() => setShowPass(p => !p)}
                                        aria-label={showPass ? 'Hide password' : 'Show password'}
                                    >
                                        <EyeIcon show={showPass} />
                                    </button>
                                </div>
                            </div>
                        </div>

                        <button
                            id="email-auth-submit"
                            type="submit"
                            style={{
                                ...styles.primaryBtn(activeColor),
                                opacity: loading ? 0.7 : 1,
                                cursor: loading ? 'not-allowed' : 'pointer',
                            }}
                            disabled={loading}
                            onMouseEnter={e => !loading && (e.currentTarget.style.transform = 'translateY(-1px)')}
                            onMouseLeave={e => (e.currentTarget.style.transform = 'none')}
                        >
                            {loading
                                ? 'Please wait...'
                                : tab === 'login'
                                    ? `Sign In as ${role === 'customer' ? 'Customer' : 'Worker'}`
                                    : `Create ${role === 'customer' ? 'Customer' : 'Worker'} Account`
                            }
                        </button>
                    </form>

                    {/* Switch tab hint */}
                    <p style={{ textAlign: 'center', marginTop: '18px', fontSize: '13px', color: 'var(--text-muted)' }}>
                        {tab === 'login' ? "Don't have an account? " : 'Already have an account? '}
                        <button
                            onClick={() => { setTab(tab === 'login' ? 'signup' : 'login'); resetMessages(); }}
                            style={{
                                background: 'none', border: 'none', cursor: 'pointer',
                                color: activeColor, fontWeight: '600', fontSize: '13px',
                                fontFamily: 'var(--font-body)', padding: 0,
                            }}
                        >
                            {tab === 'login' ? 'Sign Up' : 'Sign In'}
                        </button>
                    </p>
                </div>
            </div>
        </div>
    );
};

export default AuthOnboarding;
