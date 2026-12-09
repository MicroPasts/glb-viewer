import { useEffect, useId, useState } from 'react';
import { getModelThumbnail } from '../utils/modelThumbnails';
import { useViewerI18n } from '../../../i18n';

function PlaylistThumbnail({ modelUrl, dracoDecoderPath, ktx2TranscoderPath }) {
    const { t } = useViewerI18n();
    const [result, setResult] = useState(null);
    const [attempt, setAttempt] = useState(0);
    useEffect(() => {
        let cancelled = false;
        setResult(null);
        getModelThumbnail(modelUrl, { dracoDecoderPath, ktx2TranscoderPath }).then(
            (src) => { if (!cancelled) setResult(src ? { src } : { unavailable: true }); },
            (error) => {
                console.error(`Could not generate thumbnail for ${modelUrl}:`, error);
                if (!cancelled) setResult({ error: true });
            }
        );
        return () => { cancelled = true; };
    }, [modelUrl, dracoDecoderPath, ktx2TranscoderPath, attempt]);

    if (result?.error || result?.unavailable) {
        return <span role="status" className="gmv-thumbnail-message">
            {t('playlist.previewUnavailable')}
            {!result?.unavailable && <button type="button" onClick={() => setAttempt((value) => value + 1)}>{t('playlist.retryPreview')}</button>}
        </span>;
    }
    return result?.src
        ? <img src={result.src} alt="" width={160} height={112} />
        : <span role="status" aria-live="polite" className="gmv-thumbnail-message">{t('playlist.generatingPreview')}</span>;
}

export default function PlaylistFilmstrip({
    playlist, modelUrl, onSelectModel, dracoDecoderPath, ktx2TranscoderPath,
    expanded: controlledExpanded,
    onExpandedChange,
    id,
}) {
    const { t } = useViewerI18n();
    const [internalExpanded, setInternalExpanded] = useState(true);
    const expanded = controlledExpanded ?? internalExpanded;
    const generatedId = useId();
    const playlistId = id || generatedId;
    const setExpanded = (nextValue) => {
        const resolved = typeof nextValue === 'function' ? nextValue(expanded) : nextValue;
        if (controlledExpanded === undefined) setInternalExpanded(resolved);
        onExpandedChange?.(resolved);
    };
    return (
        <div className="gmv-filmstrip-container pointer-events-auto">
            <nav id={playlistId} aria-label={t('playlist.navAria')} className="gmv-filmstrip" hidden={!expanded}>
                {playlist.map((model) => {
                    const label = model.label || model.title || model.modelUrl.split('/').pop();
                    return (
                        <div className="gmv-filmstrip-item" key={model.modelUrl}>
                            <button type="button" className="gmv-filmstrip-select"
                                aria-label={label} aria-pressed={model.modelUrl === modelUrl}
                                onClick={() => onSelectModel(model)}>
                                <span className="gmv-filmstrip-image" aria-hidden="true" />
                                <span className="gmv-filmstrip-label">{label}</span>
                            </button>
                            <div className="gmv-filmstrip-preview">
                                <PlaylistThumbnail modelUrl={model.modelUrl}
                                    dracoDecoderPath={dracoDecoderPath} ktx2TranscoderPath={ktx2TranscoderPath} />
                            </div>
                        </div>
                    );
                })}
            </nav>
            <button type="button" className="gmv-filmstrip-toggle"
                aria-label={expanded ? t('playlist.hidePlaylist') : t('playlist.showPlaylist')}
                aria-expanded={expanded} aria-controls={playlistId}
                onClick={() => setExpanded((value) => !value)}>
                {expanded ? t('playlist.hidePlaylist') : t('playlist.showPlaylist')}
            </button>
        </div>
    );
}
