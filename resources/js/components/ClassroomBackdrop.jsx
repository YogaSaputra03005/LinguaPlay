import React from 'react';

/**
 * Illustrated storybook classroom banner sourced from the LinguaPlay visual concept.
 * Positioned absolutely inside its section so the Hero displays the full classroom scene cleanly.
 */
export default function ClassroomBackdrop({ variant = 'hero' }) {
    const soft = variant === 'soft';

    return (
        <div
            aria-hidden="true"
            className="pointer-events-none select-none absolute inset-0 overflow-hidden z-0"
        >
            <img
                src="/images/classroom-hero-bg.jpg?v=2"
                alt=""
                className={`w-full h-full object-cover object-center ${
                    soft ? 'contrast-110 saturate-125' : ''
                }`}
            />
        </div>
    );
}
