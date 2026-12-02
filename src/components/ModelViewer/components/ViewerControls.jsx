import { useId } from 'react';

export default function ViewerControls({ visible, onToggle, showToggle = true, children }) {
    const id = useId();
    return (
        <>
            <div id={id} hidden={!visible} className="gmv-controls">
                {children}
            </div>
            {showToggle && (
                <button type="button" className="gmv-controls-toggle"
                    aria-label={visible ? 'Hide all controls' : 'Show all controls'}
                    aria-expanded={visible} aria-controls={id} onClick={onToggle}>
                    {visible ? 'Hide controls' : 'Show controls'}
                </button>
            )}
        </>
    );
}
