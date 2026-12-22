import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import FuriganaText from './FuriganaText';

vi.mock('@/features/Preferences', () => ({
  useThemePreferences: () => ({ furiganaEnabled: true }),
}));

describe('FuriganaText', () => {
  it('removes the romaji prefix from data-formatted readings in both render paths', () => {
    const { rerender } = render(
      <FuriganaText text='男' reading='otoko おとこ' />,
    );

    expect(screen.getByText('おとこ')).not.toBeNull();
    expect(screen.queryByText('otoko おとこ')).toBeNull();

    rerender(
      <FuriganaText text='unused' reading='otoko おとこ'>
        男
      </FuriganaText>,
    );

    expect(screen.getByText('おとこ')).not.toBeNull();
    expect(screen.queryByText('otoko おとこ')).toBeNull();
  });

  it('leaves kana-only readings unchanged', () => {
    render(<FuriganaText text='男' reading='おとこ' />);

    expect(screen.getByText('おとこ')).not.toBeNull();
  });

  it('annotates only the kanji of a mixed word', () => {
    const { container, rerender } = render(
      <FuriganaText text='開ける' reading='あける' />,
    );

    expect(screen.getByText('あ')).not.toBeNull();
    expect(screen.queryByText('あける')).toBeNull();
    // 開 carries the ruby and the trailing ける stays plain text.
    expect(container.querySelectorAll('ruby')).toHaveLength(1);
    expect(container.querySelector('ruby')?.textContent).toBe('開あ');
    expect(container.textContent).toContain('ける');

    rerender(<FuriganaText text='お茶' reading='おちゃ' />);
    expect(screen.getByText('ちゃ')).not.toBeNull();
    expect(screen.queryByText('おちゃ')).toBeNull();

    rerender(<FuriganaText text='食べ物' reading='たべもの' />);
    expect(screen.getByText('た')).not.toBeNull();
    expect(screen.getByText('もの')).not.toBeNull();
  });

  it('falls back to the whole word when the reading does not match the kana', () => {
    render(<FuriganaText text='今日' reading='きょうと' />);

    // 今日 has no kana to anchor the split, so the whole reading is shown once.
    expect(screen.getByText('きょうと')).not.toBeNull();
  });

  it('keeps the whole-word annotation for kanji-only words', () => {
    render(<FuriganaText text='足' reading='あし' />);

    expect(screen.getByText('あし')).not.toBeNull();
  });
});
