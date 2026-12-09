import { useId, useState } from 'react';
import { useViewerI18n } from '../../../i18n';

export default function ViewerControls({ visible, onToggle, showToggle = true, children }) {
    const { t } = useViewerI18n();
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
                    aria-label={mobilePanelOpen ? t('controls.closeToolsAria') : t('controls.openToolsAria')}
                    aria-expanded={mobilePanelOpen} aria-controls={id}
                    onClick={() => setMobilePanelOpen((open) => !open)}>
                    {mobilePanelOpen ? t('controls.closeTools') : t('controls.tools')}
                </button>
            )}
            {showToggle && (
                <button type="button" className="gmv-controls-toggle"
                    aria-label={visible ? t('controls.hideAllAria') : t('controls.showAllAria')}
                    aria-expanded={visible} aria-controls={id} onClick={onToggle}>
                    <span>{visible ? t('controls.hideAll') : t('controls.showAll')}</span>
                </button>
            )}
        </>
    );
}
