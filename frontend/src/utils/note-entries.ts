export const ENTRY_SEPARATOR = '\n\n---\n\n';
export const CHECKLIST_REGEX = /^(\s*)\[([ xX])\]\s*(.*)$/;
export const HASHTAG_REGEX = /#([a-zA-Z0-9_-]+)/g;

export type SearchContentBlock =
  | { kind: 'text'; text: string }
  | { kind: 'checklist'; checked: boolean; label: string; checklistIdx: number };

export function parseEntries(rawContent: string): string[] {
  const trimmed = rawContent.trim();
  if (!trimmed) return [];
  return trimmed
    .split(/\r?\n\s*---\s*\r?\n/)
    .map((part) => part.trim())
    .filter(Boolean);
}

export function serializeEntries(entries: string[]): string {
  return entries
    .map((entry) => entry.trim())
    .filter(Boolean)
    .join(ENTRY_SEPARATOR);
}

export function splitNoteEntries(raw: string): string[] {
  const trimmed = raw.trim();
  if (!trimmed) return [];
  return trimmed
    .split(/(?:\r?\n\s*---\s*\r?\n|\s+---\s+)/)
    .map((part) => part.trim())
    .filter(Boolean);
}

export function extractInlineTags(text: string): string[] {
  const found = new Set<string>();
  for (const match of text.matchAll(HASHTAG_REGEX)) {
    found.add(match[1].toLowerCase());
  }
  return Array.from(found);
}

export function parseSearchContentBlocks(text: string): SearchContentBlock[] {
  const blocks: SearchContentBlock[] = [];
  let checklistCounter = 0;

  for (const rawLine of text.split(/\r?\n/)) {
    const segments = rawLine
      .split(/(?=\[[ xX]\](?:\s|$))/)
      .map((seg) => seg.trim())
      .filter(Boolean);

    for (const seg of segments) {
      const match = seg.match(CHECKLIST_REGEX);
      if (match) {
        blocks.push({
          kind: 'checklist',
          checked: match[2].toLowerCase() === 'x',
          label: match[3].trim(),
          checklistIdx: checklistCounter,
        });
        checklistCounter += 1;
      } else {
        blocks.push({ kind: 'text', text: seg });
      }
    }
  }

  return blocks;
}

export function toggleChecklistLineInEntries(
  entries: string[],
  targetEntryIndex: number,
  checklistIdx: number,
  label: string,
): string[] | null {
  const nextEntries = [...entries];

  const tryToggleInEntry = (entryIdx: number): boolean => {
    const entry = nextEntries[entryIdx];
    if (entry === undefined) return false;
    const lines = entry.split('\n');
    let seenChecklist = 0;

    for (let i = 0; i < lines.length; i += 1) {
      const match = lines[i].match(CHECKLIST_REGEX);
      if (!match) continue;
      const lineLabel = match[3].trim();
      const isExactIndex = entryIdx === targetEntryIndex && seenChecklist === checklistIdx;
      const isLabelMatch = label.length > 0 && lineLabel === label;
      if (isExactIndex || isLabelMatch) {
        const nextMark = match[2].toLowerCase() === 'x' ? ' ' : 'x';
        lines[i] = `${match[1]}[${nextMark}] ${match[3]}`;
        nextEntries[entryIdx] = lines.join('\n');
        return true;
      }
      seenChecklist += 1;
    }
    return false;
  };

  if (tryToggleInEntry(targetEntryIndex)) {
    return nextEntries;
  }

  for (let idx = 0; idx < nextEntries.length; idx += 1) {
    if (idx !== targetEntryIndex && tryToggleInEntry(idx)) {
      return nextEntries;
    }
  }

  return null;
}
