export type InlineToken =
  | { kind: 'text'; value: string }
  | { kind: 'bold'; value: string }
  | { kind: 'italic'; value: string };

const INLINE_FORMAT_REGEX = /(\*\*[^*\n]+\*\*|\*[^*\n]+\*)/g;

export function parseInlineFormatting(text: string): InlineToken[] {
  if (!text) return [];
  const tokens: InlineToken[] = [];
  let lastIndex = 0;

  for (const match of text.matchAll(INLINE_FORMAT_REGEX)) {
    const idx = match.index ?? 0;
    if (idx > lastIndex) {
      tokens.push({ kind: 'text', value: text.slice(lastIndex, idx) });
    }
    const raw = match[0];
    if (raw.startsWith('**') && raw.endsWith('**') && raw.length > 4) {
      tokens.push({ kind: 'bold', value: raw.slice(2, -2) });
    } else if (raw.startsWith('*') && raw.endsWith('*') && raw.length > 2) {
      tokens.push({ kind: 'italic', value: raw.slice(1, -1) });
    } else {
      tokens.push({ kind: 'text', value: raw });
    }
    lastIndex = idx + raw.length;
  }

  if (lastIndex < text.length) {
    tokens.push({ kind: 'text', value: text.slice(lastIndex) });
  }

  return tokens;
}

type MathToken =
  | { type: 'number'; value: number; isPercent: boolean }
  | { type: 'op'; value: '+' | '-' | '*' | '/' }
  | { type: 'lparen' }
  | { type: 'rparen' };

function parseNumberLiteral(rawNum: string, suffix: string): number {
  let normalized = rawNum;
  // Handle Indonesian thousands separator like 15.000 or 1.500.000
  if (/^\d{1,3}(\.\d{3})+$/.test(normalized)) {
    normalized = normalized.replace(/\./g, '');
  } else {
    normalized = normalized.replace(',', '.');
  }

  const base = Number.parseFloat(normalized);
  if (!Number.isFinite(base)) return Number.NaN;

  switch (suffix.toLowerCase()) {
    case 'k':
    case 'rb':
    case 'ribu':
      return base * 1_000;
    case 'jt':
    case 'juta':
      return base * 1_000_000;
    default:
      return base;
  }
}

const NUMBER_TOKEN_PREFIX = /^(\d+(?:[.,]\d+)*)\s*(juta|jt|ribu|rb|k)?(?![a-zA-Z])\s*(%)?/i;

function tokenizeStrictMath(input: string): MathToken[] | null {
  const cleaned = input
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/(\d)\s*[xX]\s*(\d|\()/g, '$1 * $2')
    .trim();

  if (!cleaned) return null;

  const tokens: MathToken[] = [];
  let i = 0;

  while (i < cleaned.length) {
    const ch = cleaned[i];

    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }

    if (ch === '(') {
      tokens.push({ type: 'lparen' });
      i += 1;
      continue;
    }

    if (ch === ')') {
      tokens.push({ type: 'rparen' });
      i += 1;
      continue;
    }

    if (ch === '+' || ch === '-' || ch === '*' || ch === '/') {
      tokens.push({ type: 'op', value: ch });
      i += 1;
      continue;
    }

    const numMatch = cleaned.slice(i).match(NUMBER_TOKEN_PREFIX);
    if (numMatch) {
      const val = parseNumberLiteral(numMatch[1], numMatch[2] ?? '');
      if (!Number.isFinite(val)) return null;
      tokens.push({
        type: 'number',
        value: val,
        isPercent: Boolean(numMatch[3]),
      });
      i += numMatch[0].length;
      continue;
    }

    return null;
  }

  return tokens.length > 0 ? tokens : null;
}

const MIXED_TOKEN_REGEX =
  /(\d+(?:[.,]\d+)*\s*(?:juta|jt|ribu|rb|k)?(?![a-zA-Z])\s*%?|[+\-*×/÷()]|\b(?:tambah|kurang|diskon|potong|potongan|kali|bagi|x)\b)/gi;

function tokenizeMixedTextMath(input: string): MathToken[] | null {
  const rawTokens: MathToken[] = [];
  let numberCount = 0;

  for (const match of input.matchAll(MIXED_TOKEN_REGEX)) {
    const part = match[0].trim();
    const lower = part.toLowerCase();

    if (part === '(') {
      rawTokens.push({ type: 'lparen' });
    } else if (part === ')') {
      rawTokens.push({ type: 'rparen' });
    } else if (part === '+' || lower === 'tambah') {
      rawTokens.push({ type: 'op', value: '+' });
    } else if (
      part === '-' ||
      lower === 'kurang' ||
      lower === 'diskon' ||
      lower === 'potong' ||
      lower === 'potongan'
    ) {
      rawTokens.push({ type: 'op', value: '-' });
    } else if (part === '*' || part === '×' || lower === 'kali' || lower === 'x') {
      rawTokens.push({ type: 'op', value: '*' });
    } else if (part === '/' || part === '÷' || lower === 'bagi') {
      rawTokens.push({ type: 'op', value: '/' });
    } else {
      const numMatch = part.match(NUMBER_TOKEN_PREFIX);
      if (numMatch) {
        const val = parseNumberLiteral(numMatch[1], numMatch[2] ?? '');
        if (Number.isFinite(val)) {
          rawTokens.push({
            type: 'number',
            value: val,
            isPercent: Boolean(numMatch[3]),
          });
          numberCount += 1;
        }
      }
    }
  }

  if (numberCount === 0) return null;

  // Normalize token stream: drop leading/trailing binary ops, collapse consecutive ops,
  // and insert implicit '+' between adjacent numbers (e.g. "makan mi 5k, minum jus 10k").
  const normalized: MathToken[] = [];
  for (const tok of rawTokens) {
    const prev = normalized[normalized.length - 1];
    if (tok.type === 'op') {
      if (!prev || prev.type === 'lparen') {
        if (tok.value === '-') {
          normalized.push(tok);
        }
        continue;
      }
      if (prev.type === 'op') {
        normalized[normalized.length - 1] = tok;
        continue;
      }
      normalized.push(tok);
      continue;
    }

    if (
      (tok.type === 'number' || tok.type === 'lparen') &&
      prev &&
      (prev.type === 'number' || prev.type === 'rparen')
    ) {
      normalized.push({ type: 'op', value: '+' });
    }
    normalized.push(tok);
  }

  while (normalized.length > 0 && normalized[normalized.length - 1].type === 'op') {
    normalized.pop();
  }

  return normalized.length > 0 ? normalized : null;
}

function evaluateTokens(tokens: MathToken[]): number | null {
  let pos = 0;

  function peek(): MathToken | undefined {
    return tokens[pos];
  }

  function consume(): MathToken {
    const tok = tokens[pos];
    pos += 1;
    return tok;
  }

  function parseExpression(): number {
    let left = parseTerm();

    while (true) {
      const next = peek();
      if (!next || next.type !== 'op' || (next.value !== '+' && next.value !== '-')) {
        break;
      }
      const op = consume() as { type: 'op'; value: '+' | '-' };
      const rightStart = pos;
      const rightTok = peek();
      const isSimplePercent =
        rightTok?.type === 'number' &&
        rightTok.isPercent &&
        (tokens[rightStart + 1]?.type !== 'op' ||
          (tokens[rightStart + 1] as { type: 'op'; value: string }).value === '+' ||
          (tokens[rightStart + 1] as { type: 'op'; value: string }).value === '-');

      if (isSimplePercent && rightTok.type === 'number') {
        consume();
        const delta = left * (rightTok.value / 100);
        left = op.value === '+' ? left + delta : left - delta;
      } else {
        const right = parseTerm();
        left = op.value === '+' ? left + right : left - right;
      }
    }

    return left;
  }

  function parseTerm(): number {
    let left = parseFactor();

    while (true) {
      const next = peek();
      if (!next || next.type !== 'op' || (next.value !== '*' && next.value !== '/')) {
        break;
      }
      const op = consume() as { type: 'op'; value: '*' | '/' };
      const right = parseFactor();
      if (op.value === '*') {
        left *= right;
      } else {
        if (right === 0) return Number.NaN;
        left /= right;
      }
    }

    return left;
  }

  function parseFactor(): number {
    const next = peek();
    if (!next) return Number.NaN;

    if (next.type === 'op' && (next.value === '+' || next.value === '-')) {
      consume();
      const inner = parseFactor();
      return next.value === '-' ? -inner : inner;
    }

    if (next.type === 'lparen') {
      consume();
      const inner = parseExpression();
      const closing = peek();
      if (!closing || closing.type !== 'rparen') return Number.NaN;
      consume();
      return inner;
    }

    if (next.type === 'number') {
      consume();
      return next.isPercent ? next.value / 100 : next.value;
    }

    return Number.NaN;
  }

  const result = parseExpression();
  if (pos !== tokens.length || !Number.isFinite(result)) {
    return null;
  }

  return Math.round(result * 10000) / 10000;
}

export function evaluateNoteMath(expression: string): number | null {
  const strict = tokenizeStrictMath(expression);
  if (strict) {
    return evaluateTokens(strict);
  }
  const mixed = tokenizeMixedTextMath(expression);
  if (!mixed) return null;
  return evaluateTokens(mixed);
}

export function formatIndonesianNumber(value: number): string {
  return new Intl.NumberFormat('id-ID', {
    maximumFractionDigits: 2,
  }).format(value);
}

const AMOUNT_EXTRACT_REGEX =
  /\b\d+(?:[.,]\d+)*\s*(?:juta|jt|ribu|rb|k)\b|\b\d{1,3}(?:\.\d{3})+\b|\b\d{4,}\b/gi;

export function extractAmountsExpression(text: string): string {
  const matches = text.match(AMOUNT_EXTRACT_REGEX);
  if (!matches || matches.length === 0) return '';
  return matches.map((m) => m.replace(/\s+/g, '')).join(' + ');
}
