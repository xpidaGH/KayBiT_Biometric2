import React, { useEffect } from 'react';
import { UI_THEMES, UiThemeId } from '../types/theme';
import { Palette, Check, X, Sun, Moon } from 'lucide-react';

interface ThemeSettingsModalProps {
  isOpen: boolean;
  currentTheme: UiThemeId;
  onSelectTheme: (themeId: UiThemeId) => void;
  onClose: () => void;
}

export const ThemeSettingsModal: React.FC<ThemeSettingsModalProps> = ({
  isOpen,
  currentTheme,
  onSelectTheme,
  onClose,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="theme-settings-modal-title"
    >
      <div
        className="w-full max-w-2xl rounded-2xl border shadow-2xl overflow-hidden transition-all"
        style={{
          backgroundColor: 'var(--kbt-bg-surface)',
          borderColor: 'var(--kbt-border)',
          color: 'var(--kbt-text-primary)',
        }}
        onClick={e => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div
          className="flex items-center justify-between px-6 py-4 border-b"
          style={{ borderColor: 'var(--kbt-border)' }}
        >
          <div className="flex items-center gap-3">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center"
              style={{
                backgroundColor: 'var(--kbt-accent-soft)',
                color: 'var(--kbt-accent)',
              }}
            >
              <Palette className="w-5 h-5" />
            </div>
            <div>
              <h2 id="theme-settings-modal-title" className="text-base font-bold">
                Theme Settings
              </h2>
              <p className="text-xs" style={{ color: 'var(--kbt-text-muted)' }}>
                Select a visual system. Changes apply immediately and persist across reloads.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-lg transition-colors hover:opacity-80"
            style={{
              backgroundColor: 'var(--kbt-bg-elevated)',
              color: 'var(--kbt-text-secondary)',
            }}
            aria-label="Close Theme Settings"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Theme Options List */}
        <div className="p-6 space-y-3 max-h-[75vh] overflow-y-auto">
          {UI_THEMES.map((theme, idx) => {
            const isSelected = currentTheme === theme.id;
            return (
              <button
                key={theme.id}
                type="button"
                onClick={() => {
                  onSelectTheme(theme.id);
                  onClose();
                }}
                className="w-full text-left p-4 rounded-xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer"
                style={{
                  backgroundColor: isSelected
                    ? 'var(--kbt-accent-soft)'
                    : 'var(--kbt-bg-canvas)',
                  borderColor: isSelected
                    ? 'var(--kbt-accent)'
                    : 'var(--kbt-border)',
                  boxShadow: isSelected
                    ? '0 0 0 1px var(--kbt-accent)'
                    : 'none',
                }}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="text-xs font-mono font-semibold"
                      style={{ color: 'var(--kbt-text-muted)' }}
                    >
                      0{idx + 1}.
                    </span>
                    <span className="text-sm font-bold">{theme.name}</span>
                    <span
                      className="inline-flex items-center gap-1 text-[11px] font-mono"
                      style={{ color: 'var(--kbt-text-muted)' }}
                    >
                      {theme.mode === 'Light' ? (
                        <Sun className="w-3 h-3" />
                      ) : (
                        <Moon className="w-3 h-3" />
                      )}
                      {theme.mode}
                    </span>
                  </div>

                  <p className="text-xs" style={{ color: 'var(--kbt-text-secondary)' }}>
                    {theme.subtitle}
                  </p>

                  <div
                    className="text-[11px] font-mono"
                    style={{ color: 'var(--kbt-text-muted)' }}
                  >
                    Typography: {theme.fontLabel}
                  </div>
                </div>

                {/* Color Swatch Preview + Active Check */}
                <div className="flex items-center gap-3 shrink-0 self-end sm:self-center">
                  <div
                    className="flex items-center gap-1.5 p-1.5 rounded-lg border"
                    style={{
                      backgroundColor: theme.swatches.surface,
                      borderColor: theme.swatches.border,
                    }}
                    title="Canvas, Surface, Border, Primary Accent, Secondary Accent"
                  >
                    <span
                      className="w-4 h-4 rounded-full border border-black/15"
                      style={{ backgroundColor: theme.swatches.canvas }}
                    />
                    <span
                      className="w-4 h-4 rounded-full border border-black/15"
                      style={{ backgroundColor: theme.swatches.surface }}
                    />
                    <span
                      className="w-4 h-4 rounded-full"
                      style={{ backgroundColor: theme.swatches.accent }}
                    />
                    <span
                      className="w-4 h-4 rounded-full"
                      style={{ backgroundColor: theme.swatches.secondary }}
                    />
                  </div>

                  <div
                    className="w-6 h-6 rounded-full flex items-center justify-center border"
                    style={{
                      backgroundColor: isSelected
                        ? 'var(--kbt-accent)'
                        : 'transparent',
                      borderColor: isSelected
                        ? 'var(--kbt-accent)'
                        : 'var(--kbt-border)',
                      color: isSelected ? '#ffffff' : 'transparent',
                    }}
                  >
                    <Check className="w-3.5 h-3.5" />
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Modal Footer */}
        <div
          className="flex items-center justify-between px-6 py-3.5 border-t text-xs"
          style={{
            borderColor: 'var(--kbt-border)',
            backgroundColor: 'var(--kbt-bg-canvas)',
            color: 'var(--kbt-text-muted)',
          }}
        >
          <span>Click any theme to apply &amp; close</span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg font-semibold transition-colors"
            style={{
              backgroundColor: 'var(--kbt-bg-elevated)',
              color: 'var(--kbt-text-primary)',
            }}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
