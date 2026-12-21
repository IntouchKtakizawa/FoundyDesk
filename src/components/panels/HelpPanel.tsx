import { BookOpen, Globe, Keyboard, Lock, ShieldCheck, Sparkles } from 'lucide-react';
import { GITHUB_URL } from '../../lib/constants';
import { useRuntime } from '../../state/RuntimeContext';
import { Button, Kbd } from '../ui/primitives';
import { Sheet } from '../ui/Sheet';

const BROWSER_STEPS: { name: string; steps: string }[] = [
  { name: 'Chrome / Edge', steps: 'Open browser settings → On startup → Open a specific page → Add a new page → paste this workspace’s address.' },
  { name: 'Firefox', steps: 'Settings → Home → Homepage and new windows → Custom URLs → paste this workspace’s address.' },
  { name: 'Safari', steps: 'Settings → General → Homepage → paste this workspace’s address (used for new windows).' },
];

function Section({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-line bg-surface-3/40 p-4">
      <h3 className="flex items-center gap-2 text-sm font-bold text-ink">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[color-mix(in_srgb,var(--accent)_16%,transparent)] text-accent" aria-hidden="true">
          {icon}
        </span>
        {title}
      </h3>
      <div className="mt-2.5 space-y-2 text-[13px] leading-relaxed text-muted">{children}</div>
    </section>
  );
}

/** Help, homepage setup tips, and an honest privacy summary. */
export function HelpPanel() {
  const { activePanel, openPanel, setCommandOpen, setEditMode, editMode } = useRuntime();

  return (
    <Sheet
      open={activePanel === 'help'}
      onClose={() => openPanel(null)}
      title="Help & browser tips"
      subtitle="Everything you need to make FoundyDesk feel like home."
      icon={<BookOpen className="h-5 w-5" aria-hidden="true" />}
      width="lg"
      testId="panel-help"
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button
            variant="secondary"
            onClick={() => {
              openPanel('shortcuts');
            }}
          >
            <Keyboard className="h-4 w-4" aria-hidden="true" />
            Keyboard shortcuts
          </Button>
          <a
            href={GITHUB_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-semibold text-accent underline-offset-2 hover:underline"
          >
            FoundyDesk on GitHub
          </a>
        </div>
      }
    >
      <div className="space-y-3">
        <Section icon={<Sparkles className="h-4 w-4" />} title="Your first five minutes">
          <ul className="list-disc space-y-1.5 pl-4">
            <li>
              Flip on <span className="font-semibold text-ink">Edit mode</span> in the top bar to drag, resize, and arrange anything.
            </li>
            <li>
              Click <span className="font-semibold text-ink">Add</span> to drop in a button, widget, or a whole template page.
            </li>
            <li>Double-click a button in edit mode (or right-click it) to open the button editor: icon, colours, shape, action, and a keyboard shortcut.</li>
            <li>Right-click empty space on the canvas to paste, add widgets, or switch wallpaper.</li>
            <li>
              Press <Kbd>⌘K</Kbd> / <Kbd>Ctrl K</Kbd> to search pages, buttons, links, and DevFoundy apps from one place.
            </li>
          </ul>
        </Section>

        <Section icon={<Globe className="h-4 w-4" />} title="Open FoundyDesk from your browser">
          <p>
            FoundyDesk is a web app, so the simplest setup is to keep it open in a pinned tab or bookmark it. Bookmark or share this page’s address, or
            click <span className="font-semibold text-ink">Share</span> if you are using the hosted version.
          </p>
          <div className="mt-2 space-y-2">
            {BROWSER_STEPS.map((item) => (
              <div key={item.name} className="rounded-xl border border-line bg-surface-2/60 px-3 py-2">
                <p className="text-xs font-bold text-ink">{item.name}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-muted">{item.steps}</p>
              </div>
            ))}
          </div>
          <p className="rounded-xl border border-line bg-surface-2/60 px-3 py-2 text-xs leading-relaxed">
            <span className="font-semibold text-ink">Replacing the browser’s New Tab page</span> isn’t something a website can do on its own. That needs a
            browser extension (for example an extension that redirects new tabs to this address). FoundyDesk doesn’t ship one yet, so we won’t pretend
            otherwise.
          </p>
        </Section>

        <Section icon={<ShieldCheck className="h-4 w-4" />} title="Privacy & where your data lives">
          <p>
            Your pages, buttons, widgets, settings, and uploaded images are stored only in this browser using IndexedDB. There is no FoundyDesk account,
            no analytics, and no server receiving your workspace.
          </p>
          <p>
            Because storage is per-browser and per-address, your workspace won’t automatically appear on another device or in a different browser profile.
            Use <span className="font-semibold text-ink">Settings → Export backup</span> to move it, and keep a backup before clearing site data.
          </p>
        </Section>

        <Section icon={<Lock className="h-4 w-4" />} title="Safety by design">
          <p>
            Buttons run a fixed set of typed actions — open a website or page, launch a DevFoundy app, copy text, start a timer, or open a panel. They never
            run custom scripts. Website addresses must be http(s); links such as <code className="font-mono text-[12px]">javascript:</code> or{' '}
            <code className="font-mono text-[12px]">data:</code> are rejected, and uploaded images are limited to PNG, JPG, WebP, and GIF.
          </p>
        </Section>

        <Section icon={<Keyboard className="h-4 w-4" />} title="Try it now">
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={() => setCommandOpen(true)}>
              Open command palette
            </Button>
            <Button variant="secondary" size="sm" onClick={() => openPanel('add')}>
              Add an element
            </Button>
            <Button variant="secondary" size="sm" onClick={() => setEditMode(!editMode)}>
              {editMode ? 'Exit edit mode' : 'Enter edit mode'}
            </Button>
          </div>
        </Section>
      </div>
    </Sheet>
  );
}
