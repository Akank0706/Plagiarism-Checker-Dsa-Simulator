/**
 * Preprocessing module for text normalization.
 * Strips punctuation, lowercases, maps normalized indices back to original positions.
 */

export interface PreprocessResult {
  normalized: string;
  indexMap: number[];
}

export function normalize(text: string): PreprocessResult {
  const indexMap: number[] = [];
  const out: string[] = [];

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    
    // Normalize unicode whitespace
    if (/\s/.test(ch)) {
      out.push(" ");
      indexMap.push(i);
    } else if (/[a-zA-Z0-9]/.test(ch)) {
      out.push(ch.toLowerCase());
      indexMap.push(i);
    }
    // Other punctuation is ignored, thus its index is omitted from the normalized map.
  }

  // Collapse consecutive whitespaces and map indices accordingly
  const collapsedOut: string[] = [];
  const collapsedIdxMap: number[] = [];
  let lastWasSpace = false;

  for (let i = 0; i < out.length; i++) {
    const ch = out[i];
    if (ch === " ") {
      if (!lastWasSpace) {
        collapsedOut.push(" ");
        collapsedIdxMap.push(indexMap[i]);
        lastWasSpace = true;
      }
    } else {
      collapsedOut.push(ch);
      collapsedIdxMap.push(indexMap[i]);
      lastWasSpace = false;
    }
  }

  const finalStr = collapsedOut.join("");
  // Trim start/end and align index map
  let startTrim = 0;
  while (startTrim < finalStr.length && finalStr[startTrim] === " ") {
    startTrim++;
  }
  let endTrim = finalStr.length;
  while (endTrim > startTrim && finalStr[endTrim - 1] === " ") {
    endTrim--;
  }

  const normalized = finalStr.slice(startTrim, endTrim);
  const finalIdxMap = collapsedIdxMap.slice(startTrim, endTrim);

  return {
    normalized,
    indexMap: finalIdxMap
  };
}

/**
 * Splits original text into sentences with their character bounds.
 */
export interface SentenceBounds {
  text: string;
  start: number;
  end: number;
}

export function splitOriginalSentences(text: string): SentenceBounds[] {
  const sentences: SentenceBounds[] = [];
  const regex = /[^.!?\r\n]+([.!?\r\n]+|$)/g;
  let match;

  while ((match = regex.exec(text)) !== null) {
    const rawText = match[0];
    const trimmed = rawText.trim();
    if (trimmed.length > 0) {
      sentences.push({
        text: trimmed,
        start: match.index,
        end: match.index + rawText.length
      });
    }
  }

  return sentences;
}

