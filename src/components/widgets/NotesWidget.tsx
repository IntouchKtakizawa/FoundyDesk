import { useId } from 'react';
import { StickyNote } from 'lucide-react';
import type { WidgetProps } from './types';

const TONES: Record<string, { tint: string }> = {
  amber: { tint: '#F59E0B' },
  rose: { tint: '#F43F5E' },
  sky: { tint: '#0EA5E9' },
  emerald: { tint: '#10B981' },
  violet: { tint: '#8B5CF6' },
  slate: { tint: '#64748B' },
};

/** Sticky note that saves every keystroke without flooding undo history. */
export function NotesWidget({ config, updateConfig }: WidgetProps<'notes'>) {
  const textareaId = useId();
  const tone = TONES[config.tone] ?? TONES.amber;

  return (
    <div
      className="fd-card flex h-full w-full flex-col p-3.5"
      style={{ backgroundColor: `color-mix(in srgb, var(--card) 94%, ${tone.tint} 6%)` }}
    >
      <div className="mb-2 flex flex-none items-center gap-2">
        <StickyNote className="h-3.5 w-3.5 flex-none" style={{ color: tone.tint }} aria-hidden="true" />
        <h3 className="truncate text-[12px] font-medium text-ink-2">
          {config.title || 'Notes'}
        </h3>
      </div>
      <label htmlFor={textareaId} className="sr-only">
        {config.title || 'Note'} text
      </label>
      <textarea
        id={textareaId}
        value={config.text}
        onChange={(event) => updateConfig({ text: event.target.value.slice(0, 20000) })}
        placeholder="Write something…"
        spellCheck
        data-no-drag="true"
        className="scroll-slim min-h-0 w-full flex-1 resize-none bg-transparent text-[13.5px] leading-relaxed outline-none placeholder:text-ink/35 focus-visible:outline-none"
        style={{ color: 'var(--ink)' }}
      />
    </div>
  );
}
