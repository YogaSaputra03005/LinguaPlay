import React from 'react';

export function IconSpeaker({ className = 'w-5 h-5' }) {
    return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
            <path d="M11 5L6 9H3v6h3l5 4V5z" />
            <path d="M15.5 8.5a5 5 0 0 1 0 7" />
            <path d="M18.8 5.8a9 9 0 0 1 0 12.4" />
        </svg>
    );
}

export function IconVolumeOff({ className = 'w-5 h-5' }) {
    return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
            <path d="M11 5L6 9H3v6h3l5 4V5z" />
            <path d="M22 9l-6 6" />
            <path d="M16 9l6 6" />
        </svg>
    );
}

export function IconMusic({ className = 'w-5 h-5', muted = false }) {
    return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
            <path d="M9 18V5l12-2v13" />
            <circle cx="6" cy="18" r="3" />
            <circle cx="18" cy="16" r="3" />
            {muted && <path d="M3 3l18 18" />}
        </svg>
    );
}

export function IconBook({ className = 'w-5 h-5' }) {
    return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
            <path d="M2 5.5C5.5 4 9 4.5 12 6.5c3-2 6.5-2.5 10-1v13c-3.5-1.5-7-1-10 1-3-2-6.5-2.5-10-1v-13z" />
            <path d="M12 6.5v13" />
        </svg>
    );
}

export function IconPuzzle({ className = 'w-5 h-5' }) {
    return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
            <rect x="3" y="4" width="8" height="7" rx="2" />
            <rect x="13" y="4" width="8" height="7" rx="2" />
            <rect x="3" y="13" width="11" height="7" rx="2" />
            <rect x="16" y="13" width="5" height="7" rx="2" />
        </svg>
    );
}

export function IconStar({ className = 'w-5 h-5', filled = false }) {
    return (
        <svg viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
            <polygon points="12 2.5 14.9 8.4 21.5 9.3 16.7 13.9 17.9 20.5 12 17.4 6.1 20.5 7.3 13.9 2.5 9.3 9.1 8.4 12 2.5" />
        </svg>
    );
}

export function IconCheck({ className = 'w-5 h-5' }) {
    return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
            <path d="M20 6L9 17l-5-5" />
        </svg>
    );
}

export function IconClose({ className = 'w-5 h-5' }) {
    return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
            <path d="M18 6L6 18" />
            <path d="M6 6l12 12" />
        </svg>
    );
}

export function IconArrowLeft({ className = 'w-5 h-5' }) {
    return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
            <path d="M19 12H5" />
            <path d="M12 19l-7-7 7-7" />
        </svg>
    );
}

export function IconPlay({ className = 'w-5 h-5' }) {
    return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
            <path d="M7.5 5.2a1.3 1.3 0 0 1 2-.98l10.2 6.68a1.3 1.3 0 0 1 0 2.2L9.5 19.78a1.3 1.3 0 0 1-2-.98V5.2z" />
        </svg>
    );
}

export function IconUsers({ className = 'w-5 h-5' }) {
    return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
            <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
            <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
    );
}

export function IconSchool({ className = 'w-5 h-5' }) {
    return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
            <path d="M3 21h18" />
            <path d="M5 21V8l7-5 7 5v13" />
            <path d="M9 21v-5h6v5" />
            <path d="M10 10h4" />
        </svg>
    );
}

export function IconLock({ className = 'w-4 h-4' }) {
    return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
            <rect x="4" y="11" width="16" height="10" rx="2" />
            <path d="M8 11V7a4 4 0 0 1 8 0v4" />
        </svg>
    );
}

export function IconUnlock({ className = 'w-4 h-4' }) {
    return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
            <rect x="4" y="11" width="16" height="10" rx="2" />
            <path d="M8 11V7a4 4 0 0 1 7.6-1.7" />
        </svg>
    );
}

export function IconRefresh({ className = 'w-4 h-4' }) {
    return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
            <path d="M21 12a9 9 0 1 1-2.64-6.36L21 8" />
            <path d="M21 3v5h-5" />
        </svg>
    );
}

export function IconPlus({ className = 'w-4 h-4' }) {
    return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
            <path d="M12 5v14" />
            <path d="M5 12h14" />
        </svg>
    );
}

export function IconTrash({ className = 'w-4 h-4' }) {
    return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
            <path d="M3 6h18" />
            <path d="M8 6V4h8v2" />
            <path d="M19 6l-1 14H6L5 6" />
        </svg>
    );
}

export function IconKey({ className = 'w-4 h-4' }) {
    return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
            <circle cx="8" cy="15" r="4" />
            <path d="M10.85 12.15L19 4" />
            <path d="M18 5l2 2" />
            <path d="M15 8l2 2" />
        </svg>
    );
}

export function IconFullscreen({ className = 'w-4 h-4' }) {
    return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
            <path d="M8 3H5a2 2 0 0 0-2 2v3" />
            <path d="M21 8V5a2 2 0 0 0-2-2h-3" />
            <path d="M3 16v3a2 2 0 0 0 2 2h3" />
            <path d="M16 21h3a2 2 0 0 0 2-2v-3" />
        </svg>
    );
}

/**
 * Authored SVG illustration plates for English vocabulary and sentence contexts.
 */
export function IllustrationPlate({ name = 'book', className = 'w-24 h-24' }) {
    const key = String(name || 'book').toLowerCase();

    const renderSubject = () => {
        switch (key) {
            case 'apple':
                return (
                    <>
                        <path d="M48 24c0-6 5-10 10-10" stroke="#157A58" strokeWidth="3.5" strokeLinecap="round" />
                        <path d="M50 20c7-5 15-3 16 3-5 4-12 3-16-3z" fill="#1E9E6B" stroke="#16263E" strokeWidth="2.5" />
                        <path d="M48 29c-12-5-24 4-23 19 1 16 12 28 23 25 11 3 22-9 23-25 1-15-11-24-23-19z" fill="#E04D33" stroke="#16263E" strokeWidth="3" />
                        <path d="M33 38c-2 5-1 11 2 15" stroke="#FBF8F1" strokeWidth="3" strokeLinecap="round" />
                    </>
                );
            case 'pencil':
                return (
                    <>
                        <g transform="rotate(-32 48 48)">
                            <rect x="40" y="18" width="16" height="44" rx="2" fill="#E09F1F" stroke="#16263E" strokeWidth="3" />
                            <rect x="40" y="12" width="16" height="9" rx="3" fill="#E67A6B" stroke="#16263E" strokeWidth="3" />
                            <polygon points="40,62 56,62 48,78" fill="#F3DFC1" stroke="#16263E" strokeWidth="3" strokeLinejoin="round" />
                            <polygon points="45,72 51,72 48,78" fill="#16263E" />
                            <line x1="48" y1="22" x2="48" y2="60" stroke="#16263E" strokeWidth="2" />
                        </g>
                    </>
                );
            case 'chair':
                return (
                    <>
                        <rect x="30" y="18" width="32" height="22" rx="4" fill="#D88B3A" stroke="#16263E" strokeWidth="3" />
                        <rect x="26" y="46" width="44" height="10" rx="3" fill="#E09F1F" stroke="#16263E" strokeWidth="3" />
                        <line x1="33" y1="40" x2="33" y2="46" stroke="#16263E" strokeWidth="3.5" />
                        <line x1="59" y1="40" x2="59" y2="46" stroke="#16263E" strokeWidth="3.5" />
                        <line x1="31" y1="56" x2="28" y2="76" stroke="#16263E" strokeWidth="3.5" strokeLinecap="round" />
                        <line x1="65" y1="56" x2="68" y2="76" stroke="#16263E" strokeWidth="3.5" strokeLinecap="round" />
                    </>
                );
            case 'teacher':
            case 'family':
                return (
                    <>
                        <rect x="20" y="22" width="56" height="34" rx="5" fill="#1E6B52" stroke="#16263E" strokeWidth="3" />
                        <path d="M28 33h18M28 42h12" stroke="#FBF8F1" strokeWidth="2.8" strokeLinecap="round" />
                        <circle cx="62" cy="50" r="10" fill="#F4C99B" stroke="#16263E" strokeWidth="3" />
                        <path d="M47 76c2-9 8-14 15-14s13 5 15 14" fill="#D84A2A" stroke="#16263E" strokeWidth="3" strokeLinecap="round" />
                    </>
                );
            case 'sun':
                return (
                    <>
                        <circle cx="48" cy="48" r="16" fill="#F2B129" stroke="#16263E" strokeWidth="3" />
                        {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
                            <line
                                key={deg}
                                x1="48"
                                y1="22"
                                x2="48"
                                y2="14"
                                stroke="#D84A2A"
                                strokeWidth="3.5"
                                strokeLinecap="round"
                                transform={`rotate(${deg} 48 48)`}
                            />
                        ))}
                    </>
                );
            case 'cat':
                return (
                    <>
                        <polygon points="27,38 31,19 44,31" fill="#E09F1F" stroke="#16263E" strokeWidth="3" strokeLinejoin="round" />
                        <polygon points="69,38 65,19 52,31" fill="#E09F1F" stroke="#16263E" strokeWidth="3" strokeLinejoin="round" />
                        <ellipse cx="48" cy="51" rx="22" ry="19" fill="#F2B84B" stroke="#16263E" strokeWidth="3" />
                        <circle cx="40" cy="48" r="2.8" fill="#16263E" />
                        <circle cx="56" cy="48" r="2.8" fill="#16263E" />
                        <polygon points="45,54 51,54 48,58" fill="#D84A2A" />
                        <path d="M22 50h10M22 56h10M64 50h10M64 56h10" stroke="#16263E" strokeWidth="2.3" strokeLinecap="round" />
                    </>
                );
            case 'bird':
                return (
                    <>
                        <ellipse cx="46" cy="52" rx="20" ry="15" fill="#2A85A8" stroke="#16263E" strokeWidth="3" />
                        <circle cx="60" cy="40" r="11" fill="#359EC7" stroke="#16263E" strokeWidth="3" />
                        <polygon points="70,38 80,42 70,45" fill="#E09F1F" stroke="#16263E" strokeWidth="2.5" strokeLinejoin="round" />
                        <path d="M35 49c6-6 15-4 17 4-6 5-14 4-17-4z" fill="#FBF8F1" stroke="#16263E" strokeWidth="2.5" />
                        <circle cx="62" cy="38" r="2.3" fill="#16263E" />
                    </>
                );
            case 'fish':
                return (
                    <>
                        <polygon points="26,48 14,36 14,60" fill="#D84A2A" stroke="#16263E" strokeWidth="3" strokeLinejoin="round" />
                        <ellipse cx="50" cy="48" rx="24" ry="15" fill="#E8743B" stroke="#16263E" strokeWidth="3" />
                        <circle cx="63" cy="44" r="2.7" fill="#16263E" />
                        <path d="M48 39c-5 5-5 13 0 18" stroke="#FBF8F1" strokeWidth="3" strokeLinecap="round" />
                    </>
                );
            case 'tree':
            case 'leaf':
                return (
                    <>
                        <rect x="43" y="54" width="10" height="22" rx="2" fill="#9A6238" stroke="#16263E" strokeWidth="3" />
                        <circle cx="48" cy="34" r="17" fill="#1E9E6B" stroke="#16263E" strokeWidth="3" />
                        <circle cx="35" cy="45" r="12" fill="#157A58" stroke="#16263E" strokeWidth="3" />
                        <circle cx="61" cy="45" r="12" fill="#157A58" stroke="#16263E" strokeWidth="3" />
                    </>
                );
            case 'milk':
                return (
                    <>
                        <polygon points="32,30 40,18 56,18 64,30" fill="#DCE9F2" stroke="#16263E" strokeWidth="3" strokeLinejoin="round" />
                        <rect x="32" y="30" width="32" height="44" rx="4" fill="#FFFFFF" stroke="#16263E" strokeWidth="3" />
                        <rect x="32" y="44" width="32" height="14" fill="#2A85A8" />
                    </>
                );
            case 'bread':
            case 'rice':
                return (
                    <>
                        <path d="M24 44c0-11 10-18 24-18s24 7 24 18c0 4-2 7-5 9v17H29V53c-3-2-5-5-5-9z" fill="#E3A456" stroke="#16263E" strokeWidth="3" strokeLinejoin="round" />
                        <path d="M37 36c2 4 2 8 0 12M48 35c2 4 2 8 0 12M59 36c2 4 2 8 0 12" stroke="#9A5B25" strokeWidth="2.6" strokeLinecap="round" />
                    </>
                );
            case 'clock':
                return (
                    <>
                        <circle cx="48" cy="48" r="26" fill="#FFFFFF" stroke="#16263E" strokeWidth="3.5" />
                        <circle cx="48" cy="48" r="20" fill="#FBF8F1" stroke="#D84A2A" strokeWidth="2.5" />
                        <path d="M48 34v14l10 6" stroke="#16263E" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
                    </>
                );
            case 'bicycle':
                return (
                    <>
                        <circle cx="28" cy="58" r="12" fill="none" stroke="#16263E" strokeWidth="3.2" />
                        <circle cx="68" cy="58" r="12" fill="none" stroke="#16263E" strokeWidth="3.2" />
                        <path d="M28 58l14-20h18L47 58H28zM60 38l8 20M39 38h-7M57 32h9" stroke="#D84A2A" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
                    </>
                );
            case 'backpack':
                return (
                    <>
                        <path d="M39 24a9 9 0 0 1 18 0" fill="none" stroke="#16263E" strokeWidth="3.2" />
                        <rect x="28" y="26" width="40" height="48" rx="12" fill="#2A85A8" stroke="#16263E" strokeWidth="3" />
                        <rect x="35" y="48" width="26" height="18" rx="6" fill="#E09F1F" stroke="#16263E" strokeWidth="2.8" />
                    </>
                );
            case 'library':
            case 'hospital':
            case 'market':
            case 'bridge':
                return (
                    <>
                        <polygon points="20,38 48,18 76,38" fill="#D84A2A" stroke="#16263E" strokeWidth="3" strokeLinejoin="round" />
                        <rect x="25" y="38" width="46" height="36" fill="#FFFFFF" stroke="#16263E" strokeWidth="3" />
                        <rect x="42" y="54" width="12" height="20" fill="#E09F1F" stroke="#16263E" strokeWidth="2.8" />
                        <rect x="31" y="45" width="8" height="8" fill="#DCE9F2" stroke="#16263E" strokeWidth="2.3" />
                        <rect x="57" y="45" width="8" height="8" fill="#DCE9F2" stroke="#16263E" strokeWidth="2.3" />
                    </>
                );
            case 'science':
            case 'globe':
            case 'compass':
                return (
                    <>
                        <circle cx="48" cy="44" r="21" fill="#359EC7" stroke="#16263E" strokeWidth="3" />
                        <path d="M36 33c6 2 9 8 6 14s1 10 8 11c5 1 9-4 11-9" fill="#1E9E6B" stroke="#16263E" strokeWidth="2.3" />
                        <path d="M34 74h28M48 65v9" stroke="#16263E" strokeWidth="3.5" strokeLinecap="round" />
                    </>
                );
            case 'guitar':
            case 'camera':
                return (
                    <>
                        <rect x="22" y="32" width="52" height="36" rx="8" fill="#3B3468" stroke="#16263E" strokeWidth="3" />
                        <rect x="35" y="25" width="16" height="7" rx="2" fill="#E09F1F" stroke="#16263E" strokeWidth="2.5" />
                        <circle cx="48" cy="50" r="11" fill="#DCE9F2" stroke="#16263E" strokeWidth="3" />
                        <circle cx="64" cy="40" r="3" fill="#D84A2A" />
                    </>
                );
            default:
                return (
                    <>
                        <path d="M20 30c9-4 19-3 28 3 9-6 19-7 28-3v38c-9-4-19-3-28 3-9-6-19-7-28-3V30z" fill="#FFFFFF" stroke="#16263E" strokeWidth="3" strokeLinejoin="round" />
                        <line x1="48" y1="33" x2="48" y2="71" stroke="#16263E" strokeWidth="3" />
                        <rect x="27" y="40" width="14" height="8" rx="2" fill="#D84A2A" />
                        <path d="M55 43h14M55 52h12M27 56h14" stroke="#43546D" strokeWidth="2.8" strokeLinecap="round" />
                    </>
                );
        }
    };

    return (
        <svg viewBox="0 0 96 96" fill="none" className={className} aria-hidden="true">
            <rect x="4" y="4" width="88" height="88" rx="22" fill="#F5EFE0" stroke="#DDD4C0" strokeWidth="2" />
            {renderSubject()}
        </svg>
    );
}
