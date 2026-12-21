import { useId, useState, type FormEvent } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import { buildSearchUrl, SEARCH_PROVIDERS, type SearchProvider } from '../../lib/url';
import { openSafeUrl } from '../../lib/actions';
import { useRuntime } from '../../state/RuntimeContext';
import type { WidgetProps } from './types';

/** Web search box with a selectable provider. Opens results in a new tab by default. */
export function SearchWidget({ config, updateConfig }: WidgetProps<'search'>) {
  const [query, setQuery] = useState('');
  const { showToast } = useRuntime();
  const inputId = useId();
  const providers = Object.keys(SEARCH_PROVIDERS) as SearchProvider[];

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const url = buildSearchUrl(config.provider, query);
    if (!query.trim() || !url) return;
    const opened = openSafeUrl(url, config.newTab ? 'new' : 'self');
    if (!opened) showToast('Could not open that search. Try a different provider.', { tone: 'error' });
  };

  return (
    <form
      onSubmit={submit}
      role="search"
      aria-label="Web search"
      className="flex h-full w-full items-center gap-1.5 rounded-[22px] border border-white/12 bg-[rgba(14,14,20,0.62)] px-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_18px_40px_-24px_rgba(0,0,0,0.7)] backdrop-blur-xl transition-colors focus-within:border-accent/70"
      data-no-drag="true"
    >
      <Search className="ml-1.5 h-4.5 w-4.5 flex-none text-white/50" aria-hidden="true" />
      <label htmlFor={inputId} className="sr-only">
        {config.placeholder}
      </label>
      <input
        id={inputId}
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder={config.placeholder}
        autoComplete="off"
        enterKeyHint="search"
        className="h-full min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-white/45"
      />
      <label htmlFor={`${inputId}-provider`} className="sr-only">
        Search provider
      </label>
      <select
        id={`${inputId}-provider`}
        value={config.provider}
        onChange={(event) => updateConfig({ provider: event.target.value as SearchProvider })}
        title="Search provider"
        className="h-8 max-w-[44%] flex-none rounded-lg border border-white/10 bg-white/8 px-1.5 text-[11px] font-semibold text-white/75 outline-none transition-colors hover:bg-white/14 [&>option]:bg-[#16161d] [&>option]:text-white"
      >
        {providers.map((provider) => (
          <option key={provider} value={provider}>
            {SEARCH_PROVIDERS[provider].label}
          </option>
        ))}
      </select>
      <button
        type="submit"
        aria-label={`Search with ${SEARCH_PROVIDERS[config.provider].label}`}
        className="flex h-8 w-8 flex-none items-center justify-center rounded-xl bg-accent text-accent-fg transition-[transform,filter] duration-150 hover:brightness-110 active:scale-95"
      >
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </button>
    </form>
  );
}
