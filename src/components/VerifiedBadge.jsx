import React from 'react';

const VerifiedBadge = () => {
    return (
        <div className="verified-stamp-wrapper">
            <div className="verified-stamp">
                {/* Simple inline SVG checkmark */}
                <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#22C55E"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                >
                    <polyline points="20 6 9 17 4 12"></polyline>
                </svg>
                <span className="verified-stamp-label">VERIFIED</span>
            </div>
        </div>
    );
};

export default VerifiedBadge;
