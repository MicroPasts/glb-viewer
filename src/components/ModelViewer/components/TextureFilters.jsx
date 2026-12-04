import { DEFAULT_TEXTURE_FILTERS } from '../utils/textureFilters';

export default function TextureFilters({ filters, onChange }) {
    return (
        <details className="gmv-texture-filters pointer-events-auto" aria-label="Texture filter controls">
            <summary>Texture filters</summary>
            <div className="gmv-texture-filter-settings">
                <p>Display only - PBR base color</p>
                {[
                    { key: 'sharpness', label: 'Sharpness', min: 0, max: 2, step: 0.1 },
                    { key: 'contrast', label: 'Contrast', min: 0.5, max: 1.5, step: 0.05 },
                    { key: 'saturation', label: 'Saturation', min: 0, max: 2, step: 0.05 },
                ].map(({ key, label, min, max, step }) => (
                    <label key={key}>
                        <span>{label}</span>
                        <input type="range" aria-label={`Texture ${key}`} aria-valuetext={`${filters[key]} ${key}`} min={min} max={max} step={step}
                            value={filters[key]}
                            onChange={(event) => onChange({ ...filters, [key]: Number(event.target.value) })} />
                        <output>{filters[key].toFixed(2)}</output>
                    </label>
                ))}
                <button type="button" aria-label="Reset texture filters"
                    onClick={() => onChange({ ...DEFAULT_TEXTURE_FILTERS })}>Reset texture filters</button>
            </div>
        </details>
    );
}
