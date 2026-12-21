import { describe, expect, it } from 'vitest';
import { buildSearchUrl, hostnameOf, isAllowedDataUrl, isValidUrl, sanitizeUrl } from './url';

describe('sanitizeUrl', () => {
  it('keeps valid http and https links intact', () => {
    expect(sanitizeUrl('https://github.com/DevFoundy/FoundyDesk')).toBe('https://github.com/DevFoundy/FoundyDesk');
    expect(sanitizeUrl('http://example.com/path?q=1#top')).toBe('http://example.com/path?q=1#top');
  });

  it('adds https:// to bare domains and protocol-relative links', () => {
    expect(sanitizeUrl('example.com')).toBe('https://example.com/');
    expect(sanitizeUrl('  www.github.com/DevFoundy  ')).toBe('https://www.github.com/DevFoundy');
    expect(sanitizeUrl('//cdn.example.com/app')).toBe('https://cdn.example.com/app');
  });

  it.each([
    'javascript:alert(1)',
    'JavaScript:alert(document.cookie)',
    'data:text/html,<script>alert(1)</script>',
    'vbscript:msgbox(1)',
    'file:///etc/passwd',
    'blob:https://example.com/abc',
    'ftp://example.com/file',
    'mailto:someone@example.com',
    'chrome://settings',
    'about:blank',
  ])('rejects the dangerous or unsupported scheme %s', (input) => {
    expect(sanitizeUrl(input)).toBeNull();
    expect(isValidUrl(input)).toBe(false);
  });

  it('rejects empty input, control characters, credentials, and malformed hosts', () => {
    expect(sanitizeUrl('')).toBeNull();
    expect(sanitizeUrl('   ')).toBeNull();
    expect(sanitizeUrl('https://exa\nmple.com')).toBeNull();
    expect(sanitizeUrl('https://example.com/\u0000')).toBeNull();
    expect(sanitizeUrl('https://user:pass@example.com')).toBeNull();
    expect(sanitizeUrl('https://.')).toBeNull();
    expect(sanitizeUrl('https://example.com:notaport')).toBeNull();
  });

  it('rejects over-long URLs and non-strings', () => {
    expect(sanitizeUrl(`https://example.com/${'a'.repeat(5000)}`)).toBeNull();
    expect(sanitizeUrl(undefined as unknown as string)).toBeNull();
  });
});

describe('hostnameOf', () => {
  it('returns the hostname of safe URLs only', () => {
    expect(hostnameOf('https://www.instagram.com/user')).toBe('www.instagram.com');
    expect(hostnameOf('javascript:alert(1)')).toBeNull();
  });
});

describe('buildSearchUrl', () => {
  it('encodes the query for each provider', () => {
    expect(buildSearchUrl('google', 'foundy desk')).toBe('https://www.google.com/search?q=foundy%20desk');
    expect(buildSearchUrl('duckduckgo', '  a+b  ')).toBe('https://duckduckgo.com/?q=a%2Bb');
  });
});

describe('isAllowedDataUrl', () => {
  it('accepts raster image data URLs and rejects everything else', () => {
    expect(isAllowedDataUrl('data:image/png;base64,iVBORw0KGgo=')).toBe(true);
    expect(isAllowedDataUrl('data:image/svg+xml;base64,PHN2Zz4=')).toBe(false);
    expect(isAllowedDataUrl('data:text/html;base64,PHNjcmlwdD4=')).toBe(false);
    expect(isAllowedDataUrl('javascript:alert(1)')).toBe(false);
    expect(isAllowedDataUrl(42)).toBe(false);
  });
});
