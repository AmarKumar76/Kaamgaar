import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
    const [currentUser, setCurrentUser] = useState(null);
    const [workerProfile, setWorkerProfile] = useState(null);
    const [loading, setLoading] = useState(true);

    const API_URL = 'http://localhost:5000/api';

    // ─── Sync with Flask backend (optional, graceful fallback) ─────────────
    const syncUserWithBackend = async (supabaseUser, role) => {
        const userObj = {
            firebase_uid: supabaseUser.id, // Supabase UUID used as the uid
            name: supabaseUser.user_metadata?.full_name || supabaseUser.email?.split('@')[0] || 'User',
            phone: supabaseUser.phone || '',
            email: supabaseUser.email || '',
            role: role || supabaseUser.user_metadata?.role || 'customer',
        };

        try {
            const response = await fetch(`${API_URL}/auth/sync`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-Mock-Firebase-UID': userObj.firebase_uid,
                    'Authorization': `Bearer ${userObj.firebase_uid}`
                },
                body: JSON.stringify({
                    name: userObj.name,
                    phone: userObj.phone,
                    email: userObj.email,
                    role: userObj.role
                })
            });
            const data = await response.json();
            if (response.ok && data.status === 'success') {
                setCurrentUser(data.user);
                if (data.worker_profile) {
                    setWorkerProfile(data.worker_profile);
                } else {
                    setWorkerProfile(null);
                }
                return { success: true, user: data.user };
            }
            // Backend responded but with error — fall back to local user obj
            setCurrentUser(userObj);
            return { success: true, user: userObj };
        } catch (err) {
            // Backend unreachable — graceful fallback to Supabase user data
            console.warn('[Kaamgar] Backend unreachable, using local user object:', err.message);
            setCurrentUser(userObj);
            return { success: true, user: userObj };
        }
    };

    // ─── Listen to Supabase auth state changes ────────────────────────────
    useEffect(() => {
        if (!isSupabaseConfigured || !supabase) {
            setLoading(false);
            return;
        }
        setLoading(true);

        // Get initial session
        supabase.auth.getSession().then(async ({ data: { session } }) => {
            if (session?.user) {
                await syncUserWithBackend(session.user);
            }
            setLoading(false);
        });

        // Subscribe to auth changes (login, logout, token refresh)
        const { data: { subscription } } = supabase.auth.onAuthStateChange(
            async (event, session) => {
                if (event === 'SIGNED_IN' && session?.user) {
                    await syncUserWithBackend(session.user);
                } else if (event === 'SIGNED_OUT') {
                    setCurrentUser(null);
                    setWorkerProfile(null);
                } else if (event === 'TOKEN_REFRESHED' && session?.user) {
                    // silently update; no full re-sync needed
                }
            }
        );

        return () => subscription.unsubscribe();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // ─── Email / Password Sign Up ─────────────────────────────────────────
    const signUpWithEmail = async (email, password, role, fullName) => {
        if (!isSupabaseConfigured || !supabase)
            return { success: false, error: 'Supabase is not configured. Please add your credentials to the .env file.' };
        try {
            const { data, error } = await supabase.auth.signUp({
                email,
                password,
                options: {
                    data: {
                        full_name: fullName,
                        role: role,
                    }
                }
            });
            if (error) return { success: false, error: error.message };

            if (data.user) {
                const result = await syncUserWithBackend(data.user, role);
                return result;
            }
            // Email confirmation required
            return {
                success: true,
                needsConfirmation: true,
                user: null
            };
        } catch (err) {
            return { success: false, error: err.message };
        }
    };

    // ─── Email / Password Sign In ─────────────────────────────────────────
    const signInWithEmail = async (email, password) => {
        if (!isSupabaseConfigured || !supabase)
            return { success: false, error: 'Supabase is not configured. Please add your credentials to the .env file.' };
        try {
            const { data, error } = await supabase.auth.signInWithPassword({
                email,
                password
            });
            if (error) return { success: false, error: error.message };
            if (data.user) {
                const result = await syncUserWithBackend(data.user);
                return result;
            }
            return { success: false, error: 'Unexpected error. Please try again.' };
        } catch (err) {
            return { success: false, error: err.message };
        }
    };

    // ─── Google OAuth ─────────────────────────────────────────────────────
    const signInWithGoogle = async (role) => {
        if (!isSupabaseConfigured || !supabase)
            return { success: false, error: 'Supabase is not configured. Please add your credentials to the .env file.' };
        try {
            const { error } = await supabase.auth.signInWithOAuth({
                provider: 'google',
                options: {
                    redirectTo: window.location.origin,
                    queryParams: {
                        // Pass selected role via state so we can pick it up after redirect
                        access_type: 'offline',
                        prompt: 'consent',
                    },
                    data: { role }
                }
            });
            if (error) return { success: false, error: error.message };
            // OAuth redirects the browser, so this return is mostly unused
            return { success: true };
        } catch (err) {
            return { success: false, error: err.message };
        }
    };

    // ─── Logout ───────────────────────────────────────────────────────────
    const logout = async () => {
        if (supabase) await supabase.auth.signOut();
        setCurrentUser(null);
        setWorkerProfile(null);
    };

    // ─── Refresh Worker Profile from Backend ──────────────────────────────
    const refreshWorkerProfile = async () => {
        if (!currentUser || currentUser.role !== 'worker') return;
        try {
            const response = await fetch(`${API_URL}/auth/sync`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-Mock-Firebase-UID': currentUser.firebase_uid,
                    'Authorization': `Bearer ${currentUser.firebase_uid}`
                }
            });
            const data = await response.json();
            if (response.ok && data.worker_profile) {
                setWorkerProfile(data.worker_profile);
            }
        } catch (e) {
            console.error('[Kaamgar] Failed to refresh worker profile:', e);
        }
    };

    const value = {
        currentUser,
        workerProfile,
        loading,
        signUpWithEmail,
        signInWithEmail,
        signInWithGoogle,
        logout,
        refreshWorkerProfile,
        API_URL,
        getAuthHeaders: () => {
            if (!currentUser) return {};
            return {
                'X-Mock-Firebase-UID': currentUser.firebase_uid,
                'Authorization': `Bearer ${currentUser.firebase_uid}`,
                'Content-Type': 'application/json'
            };
        }
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};
