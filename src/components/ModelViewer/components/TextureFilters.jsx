import { DEFAULT_TEXTURE_FILTERS } from '../utils/textureFilters';
import { useViewerI18n } from '../../../i18n';

export default function TextureFilters({ filters, onChange }) {
    const { t } = useViewerI18n();
    return (
        <details className="gmv-texture-filters pointer-events-auto" aria-label={t('texture.controlsAria')}>
            <summary>{t('texture.summary')}</summary>
            <div className="gmv-texture-filter-settings">
                <p>{t('texture.displayOnlyNote')}</p>
                {[
                    { key: 'sharpness', label: t('texture.sharpness'), min: 0, max: 2, step: 0.1 },
                    { key: 'contrast', label: t('texture.contrast'), min: 0.5, max: 1.5, step: 0.05 },
                    { key: 'saturation', label: t('texture.saturation'), min: 0, max: 2, step: 0.05 },
                ].map(({ key, label, min, max, step }) => (
                    <label key={key}>
                        <span>{label}</span>
                        <input type="range" aria-label={t('texture.sliderAria', { name: label.toLowerCase() })} aria-valuetext={t('texture.sliderValueText', { value: filters[key], name: label.toLowerCase() })} min={min} max={max} step={step}
                            value={filters[key]}
                            onChange={(event) => onChange({ ...filters, [key]: Number(event.target.value) })} />
                        <output>{filters[key].toFixed(2)}</output>
                    </label>
                ))}
                <button type="button" aria-label={t('texture.reset')}
                    onClick={() => onChange({ ...DEFAULT_TEXTURE_FILTERS })}>{t('texture.reset')}</button>
            </div>
        </details>
    );
}
