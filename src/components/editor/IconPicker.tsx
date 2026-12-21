import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import { createPortal } from 'react-dom';
import { Globe, ImagePlus, Search, Upload, X } from 'lucide-react';
import type { IconRef } from '../../types/workspace';
import { ICON_CATEGORIES, ICON_LIBRARY, humanizeIconName, searchIcons, type IconCategory } from '../../lib/iconRegistry';
import { MAX_ICON_ASSET_BYTES } from '../../lib/constants';
import { sanitizeUrl } from '../../lib/url';
import { useFocusTrap } from '../../hooks/useOverlay';
import { useAssets } from '../../state/AssetContext';
import { cx } from '../../lib/cx';
import { IconGlyph } from '../IconGlyph';
import { Button, Field, Input, Segmented } from '../ui/primitives';

type Tab = 'icons' | 'emoji' | 'website' | 'upload';

const EMOJI_GROUPS: { name: string; emojis: string[] }[] = [
  { name: 'Popular', emojis: ['⭐', '❤️', '🔥', '✨', '🚀', '🎯', '💡', '🎉', '👑', '💎', '🍀', '🌈', '⚡', '🌙', '☀️', '🧠'] },
  { name: 'Work & study', emojis: ['📚', '📝', '📅', '📌', '📎', '📁', '🗂️', '📊', '📈', '🧮', '🔬', '🎓', '🏫', '✏️', '🖊️', '📖', '⌛', '⏰', '💼', '🗓️'] },
  { name: 'Tech & code', emojis: ['💻', '🖥️', '⌨️', '🖱️', '📱', '🛠️', '⚙️', '🧩', '🤖', '🐙', '🧪', '🔧', '🔌', '📡', '💾', '🗄️', '🕹️', '🎮', '🔐', '🌐'] },
  { name: 'Fun & life', emojis: ['🎵', '🎧', '🎬', '📷', '🎨', '🖌️', '🍕', '☕', '🍩', '🏀', '⚽', '🏋️', '🧘', '✈️', '🚗', '🏠', '🐶', '🐱', '🌱', '🌸', '🎁', '🛒', '💰', '🗺️'] },
];

const WEBSITE_FALLBACK_ICONS = ['Globe', 'Star', 'Heart', 'Bookmark', 'Rocket', 'Music2', 'Youtube', 'Instagram', 'Github', 'Mail', 'BookOpen', 'Gamepad2'];

interface IconPickerProps {
  open: boolean;
  value: IconRef;
  onChange: (icon: IconRef) => void;
  onClose: () => void;
}

/** Modal icon chooser: Lucide search, categories, emoji, favicons, and uploaded images. */
export function IconPicker({ open, value, onChange, onClose }: IconPickerProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  useFocusTrap('icon-picker', panelRef, { active: open, onEscape: onClose, initialFocus: '[data-icon-search]' });

  const initialTab: Tab = value.type === 'emoji' ? 'emoji' : value.type === 'favicon' ? 'website' : value.type === 'image' ? 'upload' : 'icons';
  const [tab, setTab] = useState<Tab>(initialTab);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<IconCategory | 'All'>('All');
  const [faviconHost, setFaviconHost] = useState(value.type === 'favicon' ? value.hostname : '');
  const [faviconFallback, setFaviconFallback] = useState(
    value.type === 'favicon' ? (value.fallback ?? 'Globe') : 'Globe',
  );
  const [faviconError, setFaviconError] = useState('');
  const [uploadError, setUploadError] = useState('');
  const [uploading, setUploading] = useState(false);
  const { addImage } = useAssets();

  const results = useMemo(() => searchIcons(query, category), [query, category]);

  if (!open) return null;

  const select = (icon: IconRef) => {
    onChange(icon);
    onClose();
  };

  const applyFavicon = () => {
    let host: string | null = null;
    const raw = faviconHost.trim();
    if (!raw) {
      setFaviconError('Enter a website address first.');
      return;
    }
    if (/^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(raw) && !/^https?:/i.test(raw)) {
      setFaviconError('Only http:// and https:// websites are supported.');
      return;
    }
    const safe = sanitizeUrl(raw);
    if (safe) {
      host = new URL(safe).hostname;
    } else if (/^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(raw)) {
      host = raw.toLowerCase();
    }
    if (!host) {
      setFaviconError('That doesn’t look like a website address. Try example.com.');
      return;
    }
    select({ type: 'favicon', hostname: host, fallback: faviconFallback });
  };

  const onUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setUploadError('');
    setUploading(true);
    const result = await addImage(file, MAX_ICON_ASSET_BYTES);
    setUploading(false);
    if (result.ok) select({ type: 'image', assetId: result.id });
    else setUploadError(result.error);
  };

  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-end justify-center p-0 sm:items-center sm:p-6" role="presentation">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm animate-fade-in" onClick={onClose} aria-hidden="true" />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Choose an icon"
        tabIndex={-1}
        data-testid="icon-picker"
        className="glass-strong relative flex h-[86dvh] w-full max-w-[760px] animate-scale-in flex-col overflow-hidden rounded-t-[28px] outline-none sm:h-[620px] sm:rounded-[28px] sm:shadow-[0_40px_100px_-20px_rgba(0,0,0,0.75)]"
      >
        <header className="flex flex-none items-center justify-between gap-3 border-b border-line px-5 py-4">
          <div>
            <h2 className="text-base font-bold tracking-[-0.01em] text-ink">Choose an icon</h2>
            <p className="text-xs text-muted">Search Lucide icons, pick an emoji, fetch a favicon, or upload your own.</p>
          </div>
          <Button variant="ghost" size="icon-sm" onClick={onClose} aria-label="Close icon picker">
            <X className="h-4 w-4" aria-hidden="true" />
          </Button>
        </header>

        <div className="flex-none px-5 pt-4">
          <Segmented<Tab>
            ariaLabel="Icon source"
            value={tab}
            onChange={setTab}
            options={[
              { value: 'icons', label: 'Lucide icons' },
              { value: 'emoji', label: 'Emoji' },
              { value: 'website', label: 'Website' },
              { value: 'upload', label: 'Upload' },
            ]}
          />
        </div>

        {tab === 'icons' ? (
          <>
            <div className="flex flex-none flex-col gap-2.5 px-5 pt-4 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
                <Input
                  data-icon-search
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder={`Search ${ICON_LIBRARY.length} icons…`}
                  aria-label="Search icons"
                  className="pl-9"
                  autoComplete="off"
                />
              </div>
              <div className="scroll-slim flex gap-1 overflow-x-auto pb-0.5" role="group" aria-label="Icon categories">
                {(['All', ...ICON_CATEGORIES] as const).map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setCategory(item)}
                    aria-pressed={category === item}
                    className={cx(
                      'h-8 flex-none rounded-lg px-2.5 text-xs font-semibold transition-colors',
                      category === item ? 'bg-accent text-accent-fg' : 'bg-surface-3 text-muted hover:text-ink',
                    )}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>
            <div className="scroll-slim min-h-0 flex-1 overflow-y-auto px-5 py-4">
              {results.length === 0 ? (
                <p className="py-10 text-center text-sm text-muted">No icons match “{query}”. Try another word or category.</p>
              ) : (
                <div className="grid grid-cols-[repeat(auto-fill,minmax(76px,1fr))] gap-2">
                  {results.map((entry) => {
                    const active = value.type === 'lucide' && value.name === entry.name;
                    return (
                      <button
                        key={entry.name}
                        type="button"
                        onClick={() => select({ type: 'lucide', name: entry.name })}
                        aria-label={humanizeIconName(entry.name)}
                        aria-pressed={active}
                        title={humanizeIconName(entry.name)}
                        className={cx(
                          'group flex flex-col items-center gap-1.5 rounded-2xl border px-1.5 py-3 transition-all duration-150',
                          active
                            ? 'border-accent bg-[color-mix(in_srgb,var(--accent)_16%,transparent)] text-accent'
                            : 'border-transparent bg-surface-3/60 text-ink hover:-translate-y-0.5 hover:border-line-strong hover:bg-surface-3',
                        )}
                      >
                        <entry.Icon className="h-6 w-6" strokeWidth={1.8} aria-hidden="true" />
                        <span className="w-full truncate text-center text-[10.5px] font-medium text-muted group-hover:text-ink">
                          {humanizeIconName(entry.name)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </>
        ) : null}

        {tab === 'emoji' ? (
          <div className="scroll-slim min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-4">
            {EMOJI_GROUPS.map((group) => (
              <section key={group.name} aria-label={group.name}>
                <h3 className="section-label mb-2">{group.name}</h3>
                <div className="grid grid-cols-[repeat(auto-fill,minmax(48px,1fr))] gap-1.5">
                  {group.emojis.map((emoji) => {
                    const active = value.type === 'emoji' && value.value === emoji;
                    return (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => select({ type: 'emoji', value: emoji })}
                        aria-label={`Use emoji ${emoji}`}
                        aria-pressed={active}
                        className={cx(
                          'flex h-11 items-center justify-center rounded-xl border text-[22px] transition-all duration-150 hover:-translate-y-0.5',
                          active ? 'border-accent bg-[color-mix(in_srgb,var(--accent)_16%,transparent)]' : 'border-transparent bg-surface-3/60 hover:border-line-strong hover:bg-surface-3',
                        )}
                      >
                        {emoji}
                      </button>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        ) : null}

        {tab === 'website' ? (
          <div className="scroll-slim min-h-0 flex-1 overflow-y-auto px-5 py-5">
            <div className="rounded-2xl border border-line bg-surface-3/50 p-4">
              <div className="flex items-start gap-3">
                <span className="flex h-12 w-12 flex-none items-center justify-center rounded-2xl border border-line bg-surface-2 text-ink">
                  {faviconHost.trim() ? (
                    <IconGlyph
                      icon={{ type: 'favicon', hostname: (faviconHost || 'example.com').replace(/^https?:\/\//, '').split('/')[0].toLowerCase(), fallback: faviconFallback }}
                      className="h-7 w-7"
                    />
                  ) : (
                    <Globe className="h-6 w-6" aria-hidden="true" />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-ink">Website favicon</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted">
                    Fetches the site’s icon from DuckDuckGo’s public favicon service. If it can’t be loaded, your chosen fallback icon is shown instead.
                  </p>
                </div>
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_180px]">
                <Field label="Website address" htmlFor="icon-favicon-host" error={faviconError || undefined}>
                  <Input
                    id="icon-favicon-host"
                    value={faviconHost}
                    onChange={(event) => {
                      setFaviconHost(event.target.value);
                      setFaviconError('');
                    }}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') {
                        event.preventDefault();
                        applyFavicon();
                      }
                    }}
                    placeholder="instagram.com"
                    autoComplete="off"
                    spellCheck={false}
                    aria-invalid={Boolean(faviconError)}
                  />
                </Field>
                <Field label="Fallback icon" htmlFor="icon-favicon-fallback">
                  <select
                    id="icon-favicon-fallback"
                    className="field"
                    value={faviconFallback}
                    onChange={(event) => setFaviconFallback(event.target.value)}
                  >
                    {WEBSITE_FALLBACK_ICONS.map((name) => (
                      <option key={name} value={name}>
                        {humanizeIconName(name)}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>
              <Button variant="primary" className="mt-4 w-full sm:w-auto" onClick={applyFavicon}>
                <Globe className="h-4 w-4" aria-hidden="true" />
                Use this website’s icon
              </Button>
            </div>
          </div>
        ) : null}

        {tab === 'upload' ? (
          <div className="scroll-slim min-h-0 flex-1 overflow-y-auto px-5 py-5">
            <div className="rounded-2xl border border-dashed border-line-strong bg-surface-3/40 p-6 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-surface-3 text-accent">
                <ImagePlus className="h-6 w-6" aria-hidden="true" />
              </div>
              <h3 className="mt-3 text-sm font-bold text-ink">Upload your own icon</h3>
              <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-muted">
                PNG, JPG, WebP, or GIF up to 1.5 MB. Images are stored only in this browser’s local IndexedDB and never uploaded anywhere.
              </p>
              <label
                className={cx(
                  'mt-4 inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl bg-accent px-4 text-sm font-bold text-accent-fg transition-[filter,transform] hover:brightness-110 active:scale-95',
                  uploading && 'pointer-events-none opacity-60',
                )}
              >
                <Upload className="h-4 w-4" aria-hidden="true" />
                {uploading ? 'Saving image…' : 'Choose image'}
                <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="sr-only" onChange={(event) => void onUpload(event)} aria-label="Upload icon image" />
              </label>
              {uploadError ? (
                <p className="mt-3 text-xs font-medium text-danger" role="alert">
                  {uploadError}
                </p>
              ) : null}
            </div>
          </div>
        ) : null}

        <footer className="flex flex-none items-center justify-between gap-3 border-t border-line px-5 py-3">
          <span className="flex min-w-0 items-center gap-2 text-xs text-muted">
            <span className="flex h-6 w-6 flex-none items-center justify-center rounded-lg bg-surface-3 text-ink">
              <IconGlyph icon={value} className="h-3.5 w-3.5" emojiClassName="text-[13px]" />
            </span>
            <span className="truncate">
              Current: {value.type === 'lucide' ? humanizeIconName(value.name) : value.type === 'emoji' ? `Emoji ${value.value}` : value.type === 'favicon' ? value.hostname : 'Uploaded image'}
            </span>
          </span>
          <Button variant="ghost" size="sm" onClick={onClose}>
            Cancel
          </Button>
        </footer>
      </div>
    </div>,
    document.body,
  );
}
