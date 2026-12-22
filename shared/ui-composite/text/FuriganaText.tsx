'use client';
import { Fragment, ReactNode, memo } from 'react';
import { useThemePreferences } from '@/features/Preferences';

interface FuriganaTextProps {
  text: string;
  reading?: string;
  className?: string;
  furiganaClassName?: string;
  lang?: string;
  children?: ReactNode;
}

/**
 * Extracts the kana (hiragana/katakana) part from a reading string.
 *
 * Reading strings in the kanji data follow the format "romaji kana"
 * (e.g. "otoko おとこ", "dan ダン"). This helper reliably extracts only
 * the kana portion so furigana is never shown with the romaji prefix.
 *
 * Examples:
 *   "otoko おとこ" → "おとこ"
 *   "dan ダン"     → "ダン"
 *   "おとこ"       → "おとこ"  (kana-only, returned as-is)
 */
const extractKanaFromReading = (reading: string): string => {
  if (!reading) return reading;
  const spaceIndex = reading.indexOf(' ');
  if (spaceIndex !== -1) {
    return reading.slice(spaceIndex + 1).trim();
  }
  return reading;
};

// Kanji, including the CJK extension ranges and the iteration marks that
// appear inside words (々, 〆, ヶ).
const KANJI_RE =
  /[\u3005\u3006\u30f6\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uff66-\uff9f]/;

const isKanji = (ch: string): boolean => KANJI_RE.test(ch);

interface FuriganaSegment {
  text: string;
  reading?: string;
}

/**
 * Splits a mixed kanji/kana word into segments so furigana can be placed over
 * the kanji only (あ above 開 in 開ける, instead of あける above the whole word).
 *
 * Returns null when the kana of the word cannot be matched against the reading
 * in order; callers then fall back to the whole-word annotation.
 */
const splitForFurigana = (
  text: string,
  reading: string,
): FuriganaSegment[] | null => {
  if (!text || !reading) return null;
  if (![...text].some(isKanji)) return null;
  if (![...text].some(ch => !isKanji(ch))) return null;

  // Group the word into alternating runs of kanji / non-kanji characters.
  const runs: { text: string; kanji: boolean }[] = [];
  for (const ch of text) {
    const kanji = isKanji(ch);
    const last = runs[runs.length - 1];
    if (last && last.kanji === kanji) last.text += ch;
    else runs.push({ text: ch, kanji });
  }

  const segments: FuriganaSegment[] = [];
  let pos = 0;
  for (let i = 0; i < runs.length; i++) {
    const run = runs[i];
    if (!run.kanji) {
      // Kana in the word must appear verbatim at the current reading offset,
      // otherwise the reading and the word disagree and we bail out.
      if (reading.slice(pos, pos + run.text.length) !== run.text) return null;
      segments.push({ text: run.text });
      pos += run.text.length;
      continue;
    }
    const next = runs[i + 1];
    let end: number;
    if (next) {
      const idx = reading.indexOf(next.text, pos);
      if (idx === -1) return null;
      end = idx;
    } else {
      end = reading.length;
    }
    if (end <= pos) return null;
    segments.push({ text: run.text, reading: reading.slice(pos, end) });
    pos = end;
  }
  if (pos !== reading.length) return null;
  return segments;
};

/**
 * Component for displaying Japanese text with optional furigana (reading annotations)
 * When furigana is enabled in settings, displays reading above the main text
 * When disabled, displays only the main text
 */
const FuriganaText = ({
  text,
  reading,
  className = '',
  furiganaClassName = '',
  lang = 'ja',
  children,
}: FuriganaTextProps) => {
  const { furiganaEnabled } = useThemePreferences();

  // If children are provided, render them with optional furigana
  if (children) {
    if (furiganaEnabled && reading) {
      return (
        <ruby className={className} lang={lang}>
          {children}
          <rt
            className={`text-xs ${furiganaClassName} text-(--secondary-color)`}
          >
            {extractKanaFromReading(reading)}
          </rt>
        </ruby>
      );
    }
    return (
      <span className={className} lang={lang}>
        {children}
      </span>
    );
  }

  if (furiganaEnabled && reading) {
    const kana = extractKanaFromReading(reading);
    const segments = splitForFurigana(text, kana);
    const rtClassName = `text-xs ${furiganaClassName} text-(--secondary-color)`;

    // Mixed kanji/kana words get the reading over the kanji only.
    if (segments) {
      return (
        <span className={className} lang={lang}>
          {segments.map((segment, index) =>
            segment.reading ? (
              <ruby key={index}>
                {segment.text}
                <rt className={rtClassName}>{segment.reading}</rt>
              </ruby>
            ) : (
              <Fragment key={index}>{segment.text}</Fragment>
            ),
          )}
        </span>
      );
    }

    return (
      <ruby className={className} lang={lang}>
        {text}
        <rt className={rtClassName}>{kana}</rt>
      </ruby>
    );
  }
  return (
    <span className={className} lang={lang}>
      {text}
    </span>
  );
};

export default memo(FuriganaText);
