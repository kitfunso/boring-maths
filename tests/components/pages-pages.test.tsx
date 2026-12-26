import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/preact';
import fs from 'node:fs';
import path from 'node:path';
import ShareResults from '../../src/components/ui/ShareResults';

afterEach(() => {
  window.history.replaceState({}, '', '/');
});

describe('sharing from an embed', () => {
  it('shares the full calculator page and copies when the browser blocks the clipboard', async () => {
    window.history.replaceState({}, '', '/embed/tip-calculator/');
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: vi.fn().mockRejectedValue(new Error('NotAllowedError')) },
    });
    let copied = '';
    document.execCommand = vi.fn(() => {
      copied = (document.querySelector('body > textarea') as HTMLTextAreaElement).value;
      return true;
    });

    render(<ShareResults result="Tip: $9.00" calculatorName="Tip Calculator" />);
    fireEvent.click(screen.getByText('Share Result'));
    fireEvent.click(screen.getByText('Copy Link'));

    await waitFor(() => expect(screen.getByText('Link Copied!')).toBeTruthy());
    expect(copied).toMatch(/\/calculators\/tip-calculator\/$/);
    expect(document.querySelector('body > textarea')).toBeNull();
  });
});

describe('guide pages', () => {
  it('take the number of calculators from the registry', () => {
    const dir = path.resolve(__dirname, '../../src/pages/guides');
    for (const file of fs.readdirSync(dir)) {
      const source = fs.readFileSync(path.join(dir, file), 'utf8');
      expect(source, file).not.toMatch(/\d+\+? free calculators/);
    }
  });
});
