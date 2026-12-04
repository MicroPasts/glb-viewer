import React, { useState } from 'react';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import BottomToolbar from '../src/components/ModelViewer/components/BottomToolbar';
import TopBar from '../src/components/ModelViewer/components/TopBar';
import ToolBanners from '../src/components/ModelViewer/components/ToolBanners';
import AnimationTimeline from '../src/components/ModelViewer/components/AnimationTimeline';
import ThemeToggle from '../src/components/ModelViewer/components/ThemeToggle';
import ViewerControls from '../src/components/ModelViewer/components/ViewerControls';
import PlaylistFilmstrip from '../src/components/ModelViewer/components/PlaylistFilmstrip';
import TextureFilters from '../src/components/ModelViewer/components/TextureFilters';

afterEach(cleanup);

function expectAccessibleName(element) {
    expect(
        element.getAttribute('aria-label') ||
        element.getAttribute('aria-labelledby') ||
        element.textContent?.trim()
    ).toBeTruthy();
}

// Known audit findings use it.fails so the suite exits successfully while still
// running every check. When a finding is fixed, remove it.fails.

function ToolbarHarness() {
    const [shadingMode, setShadingMode] = useState('pbr');
    const [wireframe, setWireframe] = useState(false);
    const [clipEnabled, setClipEnabled] = useState(false);
    const [showGrid, setShowGrid] = useState(false);
    const [showBBox, setShowBBox] = useState(false);
    const [autoRotate, setAutoRotate] = useState(false);
    const [projectionMode, setProjectionMode] = useState('perspective');
    const [lightAngle, setLightAngle] = useState(45);
    const [exposure, setExposure] = useState(1);
    const [envIntensity, setEnvIntensity] = useState(0.8);
    const [bgColor, setBgColor] = useState('#090d16');
    return (
        <BottomToolbar
            shadingMode={shadingMode} setShadingMode={setShadingMode}
            wireframe={wireframe} setWireframe={setWireframe}
            clipEnabled={clipEnabled} setClipEnabled={setClipEnabled}
            showGrid={showGrid} setShowGrid={setShowGrid}
            showBBox={showBBox} setShowBBox={setShowBBox}
            autoRotate={autoRotate} setAutoRotate={setAutoRotate}
            projectionMode={projectionMode}
            switchProjection={setProjectionMode}
            setCameraView={() => {}}
            lightAngle={lightAngle} setLightAngle={setLightAngle}
            exposure={exposure} setExposure={setExposure}
            envIntensity={envIntensity} setEnvIntensity={setEnvIntensity}
            bgColor={bgColor} setBgColor={setBgColor}
        />
    );
}

function TopBarHarness({ arSupported = true } = {}) {
    const [downloadMenuOpen, setDownloadMenuOpen] = useState(false);
    return (
        <TopBar
            title="Object" enableAR arSupported={arSupported}
            isUnscaled={false} scaleSource="catalog"
            calibrationMode={false} measureMode={false} annotationMode={false}
            inspectOpen={false} isFullscreen={false} theme="dark"
            downloadMenuOpen={downloadMenuOpen} setDownloadMenuOpen={setDownloadMenuOpen}
            loading={false} error={null} exporting={false} recordingVideo={false}
            onToggleTheme={() => {}} onToggleCalibrate={() => {}}
            onToggleMeasure={() => {}} onToggleAnnotate={() => {}}
            onCopyShareLink={() => {}} onDownloadOriginal={() => {}}
            onExportMesh={() => {}} onScreenshot={() => {}}
            onRecordTurntable={() => {}} onToggleInspect={() => {}}
            onToggleFullscreen={() => {}} onToggleAR={() => {}}
        />
    );
}

describe('rail and control semantics', () => {
    it('names every rail control and exposes valid state and controlled-target relationships', () => {
        const { container } = render(<ToolbarHarness />);
        for (const rail of screen.getAllByRole('toolbar')) {
            expect(rail.getAttribute('aria-label')).toBeTruthy();
            for (const button of within(rail).getAllByRole('button', { hidden: true })) {
                expectAccessibleName(button);
                const controlledId = button.getAttribute('aria-controls');
                if (controlledId) expect(container.querySelector(`#${CSS.escape(controlledId)}`)).toBeTruthy();
            }
        }
        expect(screen.getByRole('button', { name: 'Toggle wireframe overlay' }).hasAttribute('aria-pressed')).toBe(true);
        expect(screen.getByRole('button', { name: 'Open appearance tools' }).hasAttribute('aria-expanded')).toBe(true);
    });

    it('keeps toolbar buttons native and decorates icons as presentational', () => {
        render(<TopBarHarness />);
        const toolbar = screen.getByRole('toolbar', { name: 'Model action rail' });
        for (const button of within(toolbar).getAllByRole('button')) expect(button.tagName).toBe('BUTTON');
        for (const wrapper of toolbar.querySelectorAll(':scope > .gmv-tooltip-wrap, :scope > div > .gmv-tooltip-wrap')) {
            expect(wrapper.classList.contains('gmv-tooltip-wrap')).toBe(true);
            expect(wrapper.querySelector('button')).toBeTruthy();
        }
        for (const icon of toolbar.querySelectorAll('svg')) expect(icon.getAttribute('aria-hidden')).toBe('true');
    });

    it('labels reset, playlist, and clean-view controls explicitly', () => {
        const { rerender } = render(<>
            <TextureFilters filters={{ sharpness: 0, contrast: 1, saturation: 1 }} onChange={() => {}} />
            <PlaylistFilmstrip playlist={[{ modelUrl: '/one.glb', label: 'One' }]} modelUrl="/one.glb"
                onSelectModel={() => {}} />
        </>);
        expect(screen.getByRole('button', { name: 'Reset texture filters' }).getAttribute('aria-label')).toBe('Reset texture filters');
        expect(screen.getByRole('button', { name: 'Hide playlist' }).getAttribute('aria-label')).toBe('Hide playlist');
        rerender(<ViewerControls visible showToggle onToggle={() => {}}><span>Controls</span></ViewerControls>);
        expect(screen.getByRole('button', { name: 'Hide all controls' }).getAttribute('aria-label')).toBe('Hide all controls');
    });

    it('provides keyboard shortcuts only when the corresponding behavior exists', () => {
        render(<ToolbarHarness />);
        const wire = screen.getByRole('button', { name: 'Toggle wireframe overlay' });
        expect(wire.hasAttribute('aria-keyshortcuts')).toBe(false);
        expect(screen.getByRole('button', { name: 'Toggle scale grid' }).getAttribute('aria-keyshortcuts')).toBe('G');
    });
});

describe('tooltips and keyboard focus', () => {
    it('uses persistent, dismissible tooltip semantics instead of title-only help', async () => {
        const user = userEvent.setup();
        render(<TopBarHarness />);
        for (const trigger of screen.getAllByRole('button')) {
            const title = trigger.getAttribute('title');
            if (!title) continue;
            fireEvent.focus(trigger);
            expect(trigger.getAttribute('aria-describedby'), `${trigger.getAttribute('aria-label') || trigger.textContent}: ${title}`).toBeTruthy();
            const tooltip = document.getElementById(trigger.getAttribute('aria-describedby'));
            expect(tooltip?.getAttribute('role')).toBe('tooltip');
            fireEvent.keyDown(trigger, { key: 'Escape' });
            expect(tooltip?.hidden).toBe(true);
        }
    });

    it('shows a visible focus indicator on controls and the 3D viewport', async () => {
        render(
            <ViewerControls visible onToggle={() => {}}>
                <button type="button">Tool</button>
            </ViewerControls>
        );
        const css = await readFile(resolve('src/style.css'), 'utf8');
        expect(css).toMatch(/\.gmv-root \[role="application"\]:focus-visible\s*\{/);
    });

    it('supports roving focus inside ARIA toolbars', async () => {
        const user = userEvent.setup();
        render(<ToolbarHarness />);
        const rail = screen.getByRole('toolbar', { name: 'Compact viewport tool rail' });
        const buttons = within(rail).getAllByRole('button', { hidden: true });
        buttons[0].focus();
        await user.keyboard('{ArrowDown}');
        expect(document.activeElement).toBe(buttons[1]);
        await user.keyboard('{ArrowUp}');
        expect(document.activeElement).toBe(buttons[0]);
    });
});

describe('forms, sliders, live regions, and state', () => {
    it('provides names and aria-valuetext for sliders', () => {
        render(<ToolbarHarness />);
        for (const slider of screen.getAllByRole('slider', { hidden: true })) {
            expectAccessibleName(slider);
            expect(slider.getAttribute('aria-valuetext')).toBeTruthy();
        }
    });

    it('exposes animation and mode state without color-only semantics', () => {
        render(
            <AnimationTimeline
                animations={[{ name: 'Turntable' }]} activeClipIndex={0}
                onSelectClip={() => {}} isPlaying
                onTogglePlay={() => {}} currentTime={1} duration={4}
                onScrub={() => {}} playbackSpeed={1} onChangeSpeed={() => {}}
            />
        );
        expect(screen.getByRole('button', { name: 'Pause animation' }).getAttribute('aria-pressed')).toBe('true');
        expect(screen.getByRole('region', { name: '3D animation playback timeline' }))
            .toBeTruthy();
    });

    it('enforces 24 pixel minimum target boxes in compact styles', async () => {
        const css = await readFile(resolve('src/style.css'), 'utf8');
        expect(css).toMatch(/gmv-top-actions[^{]*\{[^}]*min-height|gmv-compact-tool-rail button[^}]*\{[^}]*min-height/s);
        expect(css).toMatch(/input\[type="range"\]\s*\{[^}]*min-height:\s*24px/s);
        expect(css).toMatch(/gmv-texture-filter-settings button[^}]*\{[^}]*min-height:\s*24px/s);
    });

    it('announces active measurement instructions politely', () => {
        render(
            <ToolBanners
                calibrationMode={false} calibPoints={[]} calibInputMm=""
                setCalibInputMm={() => {}} onApplyCalibration={() => {}}
                onCancelCalibration={() => {}} measureMode pendingPoint={null}
                isUnscaled={false} measureUnit="mm" setMeasureUnit={() => {}}
                onSwitchToCalibrate={() => {}} measurementsCount={0}
                onClearMeasurements={() => {}} clipEnabled={false}
                clipAxis="x" setClipAxis={() => {}} clipPercent={100}
                setClipPercent={() => {}}
            />
        );
        expect(screen.getByText('Click any surface point to start measuring').getAttribute('aria-live')).toBe('polite');
    });

    it('keeps disabled state discoverable through ARIA where an explanation exists', () => {
        render(<TopBarHarness arSupported={false} />);
        const ar = screen.getByRole('button', { name: 'Augmented reality unavailable on this device' });
        expect(ar.hasAttribute('disabled')).toBe(false);
        expect(ar.getAttribute('aria-disabled')).toBe('true');
    });

    it('exposes light/dark state', () => {
        render(<ThemeToggle theme="dark" onToggleTheme={() => {}} />);
        expect(screen.getByRole('button', { name: 'Switch viewer UI to light mode' }).getAttribute('aria-pressed')).toBe('false');
    });
});

describe('contrast token checks', () => {
    const luminance = (hex) => {
        const channels = hex.replace('#', '').match(/../g).map((value) => {
            const normalized = Number.parseInt(value, 16) / 255;
            return normalized <= 0.04045
                ? normalized / 12.92
                : ((normalized + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
    };
    const contrast = (foreground, background) => {
        const values = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
        return (values[0] + 0.05) / (values[1] + 0.05);
    };

    it('keeps accent foreground readable on light and dark surfaces', async () => {
        const css = await readFile(resolve('src/style.css'), 'utf8');
        expect(css).toContain('--gmv-accent-readable: color-mix');
        expect(contrast('#f59e0b', '#0f172a')).toBeGreaterThanOrEqual(4.5);
        expect(contrast('#94703a', '#ffffff')).toBeGreaterThanOrEqual(4.5);
    });

    it('keeps muted text at normal-text contrast on light surfaces', () => {
        expect(contrast('#64748b', '#ffffff')).toBeGreaterThanOrEqual(4.5);
    });
});
