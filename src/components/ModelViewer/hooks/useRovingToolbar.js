import { useCallback } from 'react';

export function useRovingToolbar() {
    return useCallback((event) => {
        if (!['ArrowDown', 'ArrowUp', 'ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) return;
        const toolbar = event.currentTarget;
        const controls = [...toolbar.querySelectorAll('button:not([disabled]), [role="button"]:not([aria-disabled="true"])')];
        if (!controls.length) return;
        const current = controls.indexOf(document.activeElement);
        const next = event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? controls.length - 1
              : (current + (event.key === 'ArrowDown' || event.key === 'ArrowRight' ? 1 : -1) + controls.length) % controls.length;
        event.preventDefault();
        controls[next].focus();
    }, []);
}
