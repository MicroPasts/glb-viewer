import React, { createContext, useContext, useMemo } from 'react';
import { en } from './locales/en';
import { fr } from './locales/fr';
import { de } from './locales/de';
import { es } from './locales/es';
import { it } from './locales/it';
import { cy } from './locales/cy';
import { ar } from './locales/ar';
import { nl } from './locales/nl';
import { pt } from './locales/pt';
import { el } from './locales/el';
import { ja } from './locales/ja';

export const VIEWER_LOCALE_STORAGE_KEY = 'glb-model-viewer:locale';

const localeRegistry = new Map([
    ['en', { info: { code: 'en', label: 'English', nativeLabel: 'English', dir: 'ltr' }, messages: en }],
    ['fr', { info: { code: 'fr', label: 'French', nativeLabel: 'Français', dir: 'ltr' }, messages: fr }],
    ['de', { info: { code: 'de', label: 'German', nativeLabel: 'Deutsch', dir: 'ltr' }, messages: de }],
    ['es', { info: { code: 'es', label: 'Spanish', nativeLabel: 'Español', dir: 'ltr' }, messages: es }],
    ['it', { info: { code: 'it', label: 'Italian', nativeLabel: 'Italiano', dir: 'ltr' }, messages: it }],
    ['cy', { info: { code: 'cy', label: 'Welsh', nativeLabel: 'Cymraeg', dir: 'ltr' }, messages: cy }],
    ['ar', { info: { code: 'ar', label: 'Arabic', nativeLabel: 'العربية', dir: 'rtl' }, messages: ar }],
    ['nl', { info: { code: 'nl', label: 'Dutch', nativeLabel: 'Nederlands', dir: 'ltr' }, messages: nl }],
    ['pt', { info: { code: 'pt', label: 'Portuguese', nativeLabel: 'Português', dir: 'ltr' }, messages: pt }],
    ['el', { info: { code: 'el', label: 'Greek', nativeLabel: 'Ελληνικά', dir: 'ltr' }, messages: el }],
    ['ja', { info: { code: 'ja', label: 'Japanese', nativeLabel: '日本語', dir: 'ltr' }, messages: ja }],
]);

export const BUILTIN_VIEWER_LOCALES = Object.freeze([
    'en',
    'fr',
    'de',
    'es',
    'it',
    'cy',
    'ar',
    'nl',
    'pt',
    'el',
    'ja',
]);

/**
 * Registers or updates a custom locale dictionary at runtime.
 * Partial dictionaries automatically fall back to English (`en`) for omitted keys.
 */
export function registerLocale(code, messages = {}, options = {}) {
    const normalized = String(code || '').trim().toLowerCase().replace(/_/g, '-');
    if (!normalized) return;

    const existing = localeRegistry.get(normalized);
    const info = {
        code: normalized,
        label: options?.label ?? existing?.info.label ?? normalized.toUpperCase(),
        nativeLabel: options?.nativeLabel ?? existing?.info.nativeLabel ?? options?.label ?? normalized.toUpperCase(),
        dir: options?.dir ?? existing?.info.dir ?? (
            normalized.startsWith('ar') ||
            normalized.startsWith('he') ||
            normalized.startsWith('fa') ||
            normalized.startsWith('ur')
                ? 'rtl'
                : 'ltr'
        ),
    };

    localeRegistry.set(normalized, {
        info,
        messages: { ...(existing?.messages ?? {}), ...(messages ?? {}) },
    });
}

/**
 * Returns metadata for all registered locales (built-in + custom).
 */
export function getRegisteredLocales() {
    return Array.from(localeRegistry.values()).map((entry) => ({ ...entry.info }));
}

/**
 * Matches a BCP-47 locale tag (e.g. "fr-CA", "cy-GB", "ar-EG") to a registered locale code.
 */
export function normalizeLocaleCode(raw) {
    if (!raw || typeof raw !== 'string') return null;
    const cleaned = raw.trim().toLowerCase().replace(/_/g, '-');
    if (!cleaned) return null;
    if (localeRegistry.has(cleaned)) return cleaned;
    const base = cleaned.split('-')[0];
    if (base && localeRegistry.has(base)) return base;
    return null;
}

/**
 * Resolves the initial locale from `localStorage` or `navigator.languages` / `navigator.language`,
 * falling back to `'en'`.
 */
export function detectBrowserLocale() {
    if (typeof window !== 'undefined') {
        try {
            const saved = window.localStorage.getItem(VIEWER_LOCALE_STORAGE_KEY);
            const normalizedSaved = normalizeLocaleCode(saved);
            if (normalizedSaved) return normalizedSaved;
        } catch {
            // Ignore storage access errors in restricted iframes/sandboxes
        }

        const candidates = [];
        if (Array.isArray(window.navigator?.languages)) {
            candidates.push(...window.navigator.languages);
        }
        if (window.navigator?.language) {
            candidates.push(window.navigator.language);
        }
        for (const candidate of candidates) {
            const match = normalizeLocaleCode(candidate);
            if (match) return match;
        }
    }
    return 'en';
}

export function getLocaleInfo(locale) {
    const code = normalizeLocaleCode(locale) ?? 'en';
    const entry = localeRegistry.get(code) ?? localeRegistry.get('en');
    return { ...entry.info };
}

export function getLocaleDirection(locale) {
    return getLocaleInfo(locale).dir;
}

/**
 * Merges English fallback -> registered locale dictionary -> per-instance `overrides`.
 */
export function resolveMessages(locale, overrides) {
    const code = normalizeLocaleCode(locale) ?? 'en';
    const entry = localeRegistry.get(code);
    return {
        ...en,
        ...(entry?.messages ?? {}),
        ...(overrides ?? {}),
    };
}

/**
 * Interpolates `{key}` placeholders in a translation string.
 */
export function formatMessage(template, params) {
    if (!params) return template;
    return String(template).replace(/\{([a-zA-Z0-9_]+)\}/g, (match, key) => {
        const val = params[key];
        return val === undefined ? match : String(val);
    });
}

const defaultTranslate = (key, params) => formatMessage(en[key] ?? key, params);

const ViewerI18nContext = createContext({
    locale: 'en',
    dir: 'ltr',
    locales: getRegisteredLocales(),
    messages: en,
    t: defaultTranslate,
    setLocale: () => {},
});

export function ViewerI18nProvider({
    locale = 'en',
    messages: overrides,
    onLocaleChange,
    children,
}) {
    const value = useMemo(() => {
        const normalized = normalizeLocaleCode(locale) ?? 'en';
        const dir = getLocaleDirection(normalized);
        const resolved = resolveMessages(normalized, overrides);
        const t = (key, params) => formatMessage(resolved[key] ?? en[key] ?? key, params);
        return {
            locale: normalized,
            dir,
            locales: getRegisteredLocales(),
            messages: resolved,
            t,
            setLocale: (next) => {
                const nextNormalized = normalizeLocaleCode(next) ?? 'en';
                onLocaleChange?.(nextNormalized);
            },
        };
    }, [locale, overrides, onLocaleChange]);

    return React.createElement(ViewerI18nContext.Provider, { value }, children);
}

export function useViewerI18n() {
    return useContext(ViewerI18nContext);
}
