import React, { useState } from 'react';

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

const VOCAB_3D_IMAGE_KEYS = new Set([
    'apple',
    'backpack',
    'bicycle',
    'bird',
    'book',
    'bread',
    'bridge',
    'camera',
    'cat',
    'chair',
    'clock',
    'family',
    'fish',
    'globe',
    'guitar',
    'hospital',
    'library',
    'market',
    'milk',
    'pencil',
    'rice',
    'science',
    'sun',
    'teacher',
]);

/**
 * Authored 3D storybook image cards (for generated vocab keys) with unique SVG fallback plates.
 */
export function IllustrationPlate({ name = 'book', className = 'w-24 h-24' }) {
    const key = String(name || 'book').toLowerCase();
    const [imgFailed, setImgFailed] = useState(false);

    if (VOCAB_3D_IMAGE_KEYS.has(key) && !imgFailed) {
        return (
            <img
                src={`/images/vocab/${key}.jpg?v=1`}
                alt={key}
                loading="lazy"
                decoding="async"
                onError={() => setImgFailed(true)}
                className={`${className} rounded-2xl object-cover border border-[#E7DEC9] shadow-xs bg-[#F5EFE0]`}
            />
        );
    }

    const renderBgColor = () => {
        switch (key) {
            case 'apple':
                return '#FDEEEB';
            case 'milk':
                return '#E7F3FC';
            case 'bread':
                return '#FDF3E3';
            case 'fish':
                return '#E3F6F5';
            case 'tree':
            case 'leaf':
                return '#E8F7EC';
            case 'clock':
                return '#EDF3FE';
            case 'backpack':
                return '#E7F4FA';
            case 'family':
                return '#FEF2EE';
            case 'library':
                return '#FDF5E6';
            case 'camera':
                return '#EFEFFB';
            case 'globe':
            case 'compass':
                return '#E6F5FA';
            default:
                return '#EAF3FD';
        }
    };

    const renderSubject = () => {
        switch (key) {
            case 'apple':
                return (
                    <>
                        <ellipse cx="48" cy="76" rx="18" ry="4.5" fill="#16263E" opacity="0.1" />
                        <path d="M48 25c0-6 5-11 11-11" stroke="#7A4E29" strokeWidth="4" strokeLinecap="round" />
                        <path d="M51 22c8-6 17-3 18 4-6 5-13 3-18-4z" fill="#2BB673" stroke="#16263E" strokeWidth="2.5" strokeLinejoin="round" />
                        <path d="M48 31c-13-6-26 4-25 20 1 17 13 28 25 25 12 3 24-8 25-25 1-16-12-26-25-20z" fill="#EE5338" stroke="#16263E" strokeWidth="3" />
                        <path d="M48 31c8-4 17 2 18 14-4 15-10 26-18 28 9 3 24-8 25-25 1-16-12-26-25-17z" fill="#D23D24" opacity="0.28" />
                        <path d="M33 41c-2 6-1 12 2 16" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" opacity="0.8" />
                        <circle cx="38" cy="36" r="2.2" fill="#FFFFFF" opacity="0.85" />
                    </>
                );
            case 'pencil':
                return (
                    <>
                        <g transform="rotate(-32 48 48)">
                            <rect x="40" y="18" width="16" height="44" rx="2" fill="#F2B129" stroke="#16263E" strokeWidth="3" />
                            <rect x="40" y="12" width="16" height="9" rx="3" fill="#F08074" stroke="#16263E" strokeWidth="3" />
                            <rect x="40" y="19" width="16" height="5" fill="#CBD5E1" stroke="#16263E" strokeWidth="2.5" />
                            <polygon points="40,62 56,62 48,78" fill="#F3DFC1" stroke="#16263E" strokeWidth="3" strokeLinejoin="round" />
                            <polygon points="45,72 51,72 48,78" fill="#16263E" />
                            <line x1="48" y1="24" x2="48" y2="60" stroke="#16263E" strokeWidth="2" opacity="0.5" />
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
                return (
                    <>
                        <rect x="18" y="20" width="46" height="32" rx="5" fill="#1E6B52" stroke="#16263E" strokeWidth="3" />
                        <path d="M26 31h18M26 40h12" stroke="#FBF8F1" strokeWidth="2.8" strokeLinecap="round" />
                        <circle cx="62" cy="48" r="11" fill="#F4C99B" stroke="#16263E" strokeWidth="3" />
                        <circle cx="58.5" cy="47" r="1.8" fill="#16263E" />
                        <circle cx="65.5" cy="47" r="1.8" fill="#16263E" />
                        <path d="M47 76c2-10 8-15 15-15s13 5 15 15" fill="#E86441" stroke="#16263E" strokeWidth="3" strokeLinecap="round" />
                    </>
                );
            case 'family':
                return (
                    <>
                        <ellipse cx="48" cy="76" rx="30" ry="4.5" fill="#16263E" opacity="0.1" />
                        {/* Father */}
                        <circle cx="32" cy="34" r="9.5" fill="#F4C99B" stroke="#16263E" strokeWidth="2.8" />
                        <path d="M23 31c2-6 16-6 18 0" fill="#4A3426" stroke="#16263E" strokeWidth="2.2" />
                        <path d="M18 72c1-15 6-24 14-24s13 9 14 24z" fill="#3B82C4" stroke="#16263E" strokeWidth="2.8" strokeLinejoin="round" />
                        {/* Mother */}
                        <circle cx="64" cy="35" r="9.5" fill="#F4C99B" stroke="#16263E" strokeWidth="2.8" />
                        <path d="M54 36c0-9 20-9 20 0v8h-4v-7H58v7h-4z" fill="#633D2E" stroke="#16263E" strokeWidth="2.2" strokeLinejoin="round" />
                        <path d="M50 72c1-15 6-24 14-24s13 9 14 24z" fill="#EE724D" stroke="#16263E" strokeWidth="2.8" strokeLinejoin="round" />
                        {/* Child */}
                        <circle cx="48" cy="48" r="8" fill="#F6D1A8" stroke="#16263E" strokeWidth="2.6" />
                        <path d="M40 46c2-5 14-5 16 0" fill="#4A3426" stroke="#16263E" strokeWidth="2" />
                        <path d="M36 74c1-11 5-17 12-17s11 6 12 17z" fill="#2BB673" stroke="#16263E" strokeWidth="2.6" strokeLinejoin="round" />
                        {/* Tiny Heart */}
                        <path d="M48 25c-2.5-4-8-2.5-8 1.5 0 3.5 8 7.5 8 7.5s8-4 8-7.5c0-4-5.5-5.5-8-1.5z" fill="#EE5338" />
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
                        <circle cx="24" cy="28" r="3.5" fill="#FFFFFF" stroke="#2A85A8" strokeWidth="2" />
                        <circle cx="32" cy="21" r="2.2" fill="#FFFFFF" stroke="#2A85A8" strokeWidth="1.8" />
                        <polygon points="28,50 13,35 13,65" fill="#EE5338" stroke="#16263E" strokeWidth="3" strokeLinejoin="round" />
                        <path d="M44 34c5-9 17-10 21-2" fill="#F29E38" stroke="#16263E" strokeWidth="2.6" strokeLinejoin="round" />
                        <ellipse cx="52" cy="50" rx="26" ry="17" fill="#F2793B" stroke="#16263E" strokeWidth="3" />
                        <path d="M46 34c-6 10-6 22 0 32" fill="none" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" opacity="0.9" />
                        <path d="M58 36c-4 9-4 19 0 28" fill="none" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" opacity="0.9" />
                        <circle cx="67" cy="46" r="4" fill="#FFFFFF" stroke="#16263E" strokeWidth="2" />
                        <circle cx="68" cy="46" r="2" fill="#16263E" />
                        <path d="M74 53c-2 2-5 2-6 0" stroke="#16263E" strokeWidth="2.2" strokeLinecap="round" />
                    </>
                );
            case 'tree':
            case 'leaf':
                return (
                    <>
                        <ellipse cx="48" cy="77" rx="24" ry="5" fill="#157A58" opacity="0.2" />
                        <rect x="42" y="52" width="12" height="25" rx="3" fill="#9A6238" stroke="#16263E" strokeWidth="3" />
                        <path d="M48 64l-6-4M48 59l6-3" stroke="#7A4926" strokeWidth="2.4" strokeLinecap="round" />
                        <circle cx="33" cy="44" r="14" fill="#1E9E6B" stroke="#16263E" strokeWidth="3" />
                        <circle cx="63" cy="44" r="14" fill="#157A58" stroke="#16263E" strokeWidth="3" />
                        <circle cx="48" cy="31" r="19" fill="#2BB673" stroke="#16263E" strokeWidth="3" />
                        <circle cx="41" cy="25" r="5" fill="#63D499" opacity="0.65" />
                        <circle cx="57" cy="39" r="3" fill="#EE5338" />
                        <circle cx="36" cy="46" r="2.8" fill="#EE5338" />
                    </>
                );
            case 'milk':
                return (
                    <>
                        <ellipse cx="48" cy="76" rx="28" ry="4.5" fill="#16263E" opacity="0.1" />
                        {/* Carton */}
                        <polygon points="22,31 32,19 48,19 56,31" fill="#DCE9F2" stroke="#16263E" strokeWidth="2.8" strokeLinejoin="round" />
                        <rect x="22" y="31" width="34" height="43" rx="4" fill="#FFFFFF" stroke="#16263E" strokeWidth="2.8" />
                        <rect x="22" y="45" width="34" height="15" fill="#3B82C4" />
                        <circle cx="39" cy="52" r="4" fill="#FFFFFF" opacity="0.9" />
                        {/* Glass of Milk */}
                        <polygon points="60,44 78,44 74,74 64,74" fill="#E6F4FE" stroke="#16263E" strokeWidth="2.6" strokeLinejoin="round" />
                        <polygon points="61.5,52 76.5,52 73.5,73 64.5,73" fill="#FFFFFF" />
                        <ellipse cx="69" cy="52" rx="7.5" ry="2.5" fill="#F0F8FF" stroke="#CBD5E1" strokeWidth="1.2" />
                    </>
                );
            case 'bread':
                return (
                    <>
                        <ellipse cx="48" cy="75" rx="30" ry="5" fill="#16263E" opacity="0.1" />
                        {/* Whole Loaf */}
                        <path d="M18 46c0-13 11-21 26-21s26 8 26 21c0 4-2 7-5 9v17H23V55c-3-2-5-5-5-9z" fill="#E5A24C" stroke="#16263E" strokeWidth="3" strokeLinejoin="round" />
                        <path d="M32 36c2 5 2 9 0 13M44 35c2 5 2 9 0 13M56 36c2 5 2 9 0 13" stroke="#9A5B25" strokeWidth="3" strokeLinecap="round" />
                        {/* Front Slice */}
                        <path d="M46 53c0-7 6-11 15-11s15 4 15 11c0 2-1 4-3 5v15H49V58c-2-1-3-3-3-5z" fill="#FDF1D6" stroke="#16263E" strokeWidth="2.8" strokeLinejoin="round" />
                        <path d="M46 53c0-7 6-11 15-11s15 4 15 11" fill="none" stroke="#C97F2E" strokeWidth="4" strokeLinecap="round" />
                    </>
                );
            case 'rice':
                return (
                    <>
                        <path d="M24 50c0-12 10-20 24-20s24 8 24 20z" fill="#FFFFFF" stroke="#16263E" strokeWidth="3" strokeLinejoin="round" />
                        <path d="M20 50h56c0 15-12 25-28 25S20 65 20 50z" fill="#2A85A8" stroke="#16263E" strokeWidth="3" strokeLinejoin="round" />
                        <path d="M42 26c-2-4 2-7 0-11M54 26c-2-4 2-7 0-11" stroke="#CBD5E1" strokeWidth="2.5" strokeLinecap="round" />
                    </>
                );
            case 'clock':
                return (
                    <>
                        <ellipse cx="48" cy="78" rx="24" ry="4" fill="#16263E" opacity="0.1" />
                        {/* Alarm Bells & Feet */}
                        <path d="M24 26c4-8 14-9 18-3z" fill="#EE724D" stroke="#16263E" strokeWidth="2.8" strokeLinejoin="round" />
                        <path d="M72 26c-4-8-14-9-18-3z" fill="#EE724D" stroke="#16263E" strokeWidth="2.8" strokeLinejoin="round" />
                        <line x1="30" y1="69" x2="25" y2="76" stroke="#16263E" strokeWidth="4" strokeLinecap="round" />
                        <line x1="66" y1="69" x2="71" y2="76" stroke="#16263E" strokeWidth="4" strokeLinecap="round" />
                        {/* Face */}
                        <circle cx="48" cy="49" r="26" fill="#3B82C4" stroke="#16263E" strokeWidth="3" />
                        <circle cx="48" cy="49" r="21" fill="#FFFFFF" stroke="#16263E" strokeWidth="2.2" />
                        {[0, 90, 180, 270].map((deg) => (
                            <line key={deg} x1="48" y1="31" x2="48" y2="35" stroke="#16263E" strokeWidth="2.8" strokeLinecap="round" transform={`rotate(${deg} 48 49)`} />
                        ))}
                        <path d="M48 37v12l10 6" stroke="#16263E" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
                        <circle cx="48" cy="49" r="3" fill="#EE5338" stroke="#16263E" strokeWidth="1.5" />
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
                        <ellipse cx="48" cy="78" rx="22" ry="4" fill="#16263E" opacity="0.1" />
                        <path d="M38 25a10 10 0 0 1 20 0" fill="none" stroke="#16263E" strokeWidth="3.8" strokeLinecap="round" />
                        <rect x="25" y="26" width="46" height="50" rx="14" fill="#2A85A8" stroke="#16263E" strokeWidth="3" />
                        <path d="M26 39c6 5 38 5 44 0" fill="none" stroke="#16263E" strokeWidth="2.5" opacity="0.4" />
                        <rect x="33" y="48" width="30" height="20" rx="7" fill="#F2B129" stroke="#16263E" strokeWidth="2.8" />
                        <line x1="38" y1="54" x2="58" y2="54" stroke="#16263E" strokeWidth="2.6" strokeLinecap="round" />
                        <circle cx="54" cy="54" r="2.2" fill="#FFFFFF" stroke="#16263E" strokeWidth="1.5" />
                        <rect x="20" y="52" width="6" height="16" rx="3" fill="#1D6480" stroke="#16263E" strokeWidth="2.4" />
                        <rect x="70" y="52" width="6" height="16" rx="3" fill="#1D6480" stroke="#16263E" strokeWidth="2.4" />
                    </>
                );
            case 'library':
                return (
                    <>
                        <ellipse cx="48" cy="78" rx="32" ry="4" fill="#16263E" opacity="0.1" />
                        {/* Bookshelf frame */}
                        <rect x="18" y="18" width="60" height="58" rx="5" fill="#C98A4B" stroke="#16263E" strokeWidth="3" />
                        <rect x="24" y="24" width="48" height="22" rx="2" fill="#6F4423" />
                        <rect x="24" y="51" width="48" height="20" rx="2" fill="#6F4423" />
                        {/* Top row books */}
                        <rect x="26" y="28" width="9" height="18" rx="1.5" fill="#EE5338" stroke="#16263E" strokeWidth="2" />
                        <rect x="36" y="26" width="9" height="20" rx="1.5" fill="#F2B129" stroke="#16263E" strokeWidth="2" />
                        <rect x="46" y="30" width="9" height="16" rx="1.5" fill="#2BB673" stroke="#16263E" strokeWidth="2" />
                        <rect x="57" y="27" width="9" height="19" rx="1.5" fill="#3B82C4" stroke="#16263E" strokeWidth="2" transform="rotate(-12 61 36)" />
                        {/* Bottom row books */}
                        <rect x="26" y="54" width="10" height="17" rx="1.5" fill="#5D66B8" stroke="#16263E" strokeWidth="2" />
                        <rect x="37" y="56" width="9" height="15" rx="1.5" fill="#EE724D" stroke="#16263E" strokeWidth="2" />
                        <rect x="47" y="53" width="10" height="18" rx="1.5" fill="#2BB673" stroke="#16263E" strokeWidth="2" />
                        <rect x="58" y="55" width="11" height="16" rx="1.5" fill="#F2B129" stroke="#16263E" strokeWidth="2" />
                    </>
                );
            case 'hospital':
                return (
                    <>
                        <rect x="22" y="24" width="52" height="50" rx="4" fill="#FFFFFF" stroke="#16263E" strokeWidth="3" />
                        <rect x="36" y="30" width="24" height="18" rx="3" fill="#FDEEEB" />
                        <path d="M48 33v12M42 39h12" stroke="#EE5338" strokeWidth="4.5" strokeLinecap="round" />
                        <rect x="41" y="55" width="14" height="19" fill="#DCE9F2" stroke="#16263E" strokeWidth="2.5" />
                    </>
                );
            case 'market':
                return (
                    <>
                        <rect x="22" y="42" width="52" height="32" fill="#E3A456" stroke="#16263E" strokeWidth="3" />
                        <path d="M16 42l8-16h48l8 16z" fill="#EE5338" stroke="#16263E" strokeWidth="3" strokeLinejoin="round" />
                        <rect x="28" y="48" width="16" height="10" rx="2" fill="#2BB673" stroke="#16263E" strokeWidth="2" />
                        <rect x="52" y="48" width="16" height="10" rx="2" fill="#F2B129" stroke="#16263E" strokeWidth="2" />
                    </>
                );
            case 'bridge':
                return (
                    <>
                        <path d="M12 66h72v10H12z" fill="#359EC7" />
                        <path d="M16 56Q48 24 80 56" fill="none" stroke="#9A6238" strokeWidth="6" strokeLinecap="round" />
                        <path d="M22 54v12M35 44v22M48 40v26M61 44v22M74 54v12" stroke="#16263E" strokeWidth="3" />
                    </>
                );
            case 'science':
                return (
                    <>
                        <path d="M40 20h16v18l16 32a5 5 0 0 1-4.5 7H28.5A5 5 0 0 1 24 70l16-32V20z" fill="#FFFFFF" stroke="#16263E" strokeWidth="3" strokeLinejoin="round" />
                        <path d="M32 56h32l8 16a3 3 0 0 1-2.5 4H26.5A3 3 0 0 1 24 72l8-16z" fill="#2BB673" />
                        <circle cx="48" cy="64" r="3" fill="#FFFFFF" opacity="0.8" />
                        <circle cx="44" cy="12" r="3" fill="#2BB673" />
                    </>
                );
            case 'guitar':
                return (
                    <>
                        <g transform="rotate(-35 48 48)">
                            <rect x="44" y="14" width="8" height="32" rx="2" fill="#7A4926" stroke="#16263E" strokeWidth="2.5" />
                            <ellipse cx="48" cy="54" rx="14" ry="12" fill="#E3A456" stroke="#16263E" strokeWidth="2.8" />
                            <ellipse cx="48" cy="66" rx="17" ry="13" fill="#E3A456" stroke="#16263E" strokeWidth="2.8" />
                            <circle cx="48" cy="56" r="5" fill="#4A3426" stroke="#16263E" strokeWidth="2" />
                        </g>
                    </>
                );
            case 'globe':
                return (
                    <>
                        <ellipse cx="48" cy="77" rx="18" ry="4" fill="#16263E" opacity="0.1" />
                        <path d="M48 64v11M34 75h28" stroke="#8C5A2B" strokeWidth="4" strokeLinecap="round" />
                        <path d="M34 22a27 27 0 0 1 28 45" fill="none" stroke="#C98A4B" strokeWidth="3.5" strokeLinecap="round" />
                        <circle cx="46" cy="43" r="22" fill="#359EC7" stroke="#16263E" strokeWidth="3" />
                        <path d="M33 32c7 2 10 8 7 15s1 11 9 11c5 1 10-4 12-9 2-6-2-12-8-14-5-2-9 2-12-3z" fill="#2BB673" stroke="#16263E" strokeWidth="2.2" strokeLinejoin="round" />
                        <circle cx="38" cy="31" r="3" fill="#FFFFFF" opacity="0.5" />
                    </>
                );
            case 'compass':
                return (
                    <>
                        <circle cx="48" cy="48" r="26" fill="#F2B129" stroke="#16263E" strokeWidth="3" />
                        <circle cx="48" cy="48" r="20" fill="#FFFFFF" stroke="#16263E" strokeWidth="2.2" />
                        <polygon points="48,30 55,48 48,52 41,48" fill="#EE5338" stroke="#16263E" strokeWidth="2" strokeLinejoin="round" />
                        <polygon points="48,66 55,48 48,44 41,48" fill="#16263E" stroke="#16263E" strokeWidth="2" strokeLinejoin="round" />
                        <circle cx="48" cy="48" r="3" fill="#FFFFFF" stroke="#16263E" strokeWidth="1.5" />
                    </>
                );
            case 'camera':
                return (
                    <>
                        <ellipse cx="48" cy="74" rx="26" ry="4" fill="#16263E" opacity="0.1" />
                        <rect x="34" y="25" width="18" height="9" rx="3" fill="#F2B129" stroke="#16263E" strokeWidth="2.8" />
                        <rect x="24" y="28" width="9" height="6" rx="2" fill="#EE5338" stroke="#16263E" strokeWidth="2.2" />
                        <rect x="18" y="33" width="60" height="38" rx="9" fill="#3B3468" stroke="#16263E" strokeWidth="3" />
                        <circle cx="48" cy="52" r="14" fill="#DCE9F2" stroke="#16263E" strokeWidth="3" />
                        <circle cx="48" cy="52" r="8.5" fill="#2A85A8" stroke="#16263E" strokeWidth="2.2" />
                        <circle cx="45" cy="49" r="3" fill="#FFFFFF" opacity="0.85" />
                        <circle cx="67" cy="41" r="3" fill="#EE5338" />
                    </>
                );
            default:
                return (
                    <>
                        <ellipse cx="48" cy="75" rx="30" ry="4.5" fill="#16263E" opacity="0.1" />
                        <path d="M18 32c10-4 21-3 30 3 9-6 20-7 30-3v39c-10-4-21-3-30 3-9-6-20-7-30-3V32z" fill="#EE724D" stroke="#16263E" strokeWidth="3" strokeLinejoin="round" />
                        <path d="M22 29c9-3 18-2 26 4 8-6 17-7 26-4v36c-9-3-18-2-26 4-8-6-17-7-26-4V29z" fill="#FFFDF9" stroke="#16263E" strokeWidth="2.6" strokeLinejoin="round" />
                        <line x1="48" y1="33" x2="48" y2="69" stroke="#16263E" strokeWidth="2.6" />
                        <rect x="28" y="38" width="14" height="9" rx="2" fill="#3B82C4" />
                        <path d="M55 41h13M55 49h11M28 54h13" stroke="#43546D" strokeWidth="2.8" strokeLinecap="round" />
                        <polygon points="62,27 68,27 68,42 65,39 62,42" fill="#EE5338" />
                    </>
                );
        }
    };

    return (
        <svg viewBox="0 0 96 96" fill="none" className={className} aria-hidden="true">
            <rect x="4" y="4" width="88" height="88" rx="22" fill={renderBgColor()} stroke="#E5DEC9" strokeWidth="2" />
            {renderSubject()}
        </svg>
    );
}
