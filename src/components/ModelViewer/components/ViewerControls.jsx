import { useId, useState } from 'react';

export default function ViewerControls({ visible, onToggle, showToggle = true, children }) {
    const id = useId();
    const [mobilePanelOpen, setMobilePanelOpen] = useState(false);
    return (
        <>
            <div id={id} hidden={!visible}
                className={`gmv-controls ${showToggle ? 'gmv-controls-drawer-enabled' : ''} ${mobilePanelOpen ? 'gmv-controls-mobile-open' : ''}`}>
                {children}
            </div>
            {showToggle && visible && (
                <button type="button" className="gmv-controls-panel-toggle"
                    aria-label={mobilePanelOpen ? 'Close viewer tools panel' : 'Open viewer tools panel'}
                    aria-expanded={mobilePanelOpen} aria-controls={id}
                    onClick={() => setMobilePanelOpen((open) => !open)}>
                    {mobilePanelOpen ? 'Close tools' : 'Tools'}
                </button>
            )}
            {showToggle && (
                <button type="button" className="gmv-controls-toggle"
                    aria-label={visible ? 'Hide all controls' : 'Show all controls'}
                    aria-expanded={visible} aria-controls={id} onClick={onToggle}>
                    <span>{visible ? 'Hide all' : 'Show all'}</span>
                </button>
            )}
        </>
    );
}
