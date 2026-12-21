import { useId } from 'react';
import { StickyNote } from 'lucide-react';
import { rgba } from '../../lib/color';
import type { WidgetProps } from './types';

const TONES: Record<string, { heading: string; tint: string; border: string; text: string }> = {
  amber: { heading: '#FCD34D', tint: '#F59E0B', border: 'rgba(251,191,36,0.3)', text: '#FEF3C7' },
  rose: { heading: '#FDA4AF', tint: '#F43F5E', border: 'rgba(251,113,133,0.3)', text: '#FFE4E6' },
  sky: { heading: '#7DD3FC', tint: '#0EA5E9', border: 'rgba(56,189,248,0.3)', text: '#E0F2FE' },
  emerald: { heading: '#6EE7B7', tint: '#10B981', border: 'rgba(52,211,153,0.3)', text: '#D1FAE5' },
  violet: { heading: '#C4B5FD', tint: '#8B5CF6', border: 'rgba(167,139,250,0.3)', text: '#EDE9FE' },
  slate: { heading: '#E2E8F0', tint: '#64748B', border: 'rgba(148,163,184,0.3)', text: '#F1F5F9' },
};

/** Sticky note that saves every keystroke without flooding undo history. */
export function NotesWidget({ config, updateConfig }: WidgetProps<'notes'>) {
  const textareaId = useId();
  const tone = TONES[config.tone] ?? TONES.amber;

  return (
    <div
      className="flex h-full w-full flex-col rounded-[22px] border p-4"
      style={{
        borderColor: tone.border,
        backgroundImage: `linear-gradient(155deg, ${rgba(tone.tint, 0.3)} 0%, ${rgba(tone.tint, 0.1)} 55%, rgba(14,14,20,0.55) 100%)`,
        boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.1), 0 18px 40px -24px rgba(0,0,0,0.65)',
        WebkitBackdropFilter: 'blur(18px) saturate(140%)',
        backdropFilter: 'blur(18px) saturate(140%)',
      }}
    >
      <div className="mb-2 flex flex-none items-center gap-2">
        <StickyNote className="h-4 w-4 flex-none" style={{ color: tone.heading }} aria-hidden="true" />
        <h3 className="truncate text-[13px] font-bold tracking-[-0.01em]" style={{ color: tone.heading }}>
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
        className="scroll-slim min-h-0 w-full flex-1 resize-none bg-transparent text-[13.5px] leading-relaxed outline-none placeholder:text-white/35 focus-visible:outline-none"
        style={{ color: tone.text }}
      />
    </div>
  );
}
