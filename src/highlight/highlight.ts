// Adapted from sugar-high 2.8.0 (https://github.com/huozhi/sugar-high), MIT License: see ./LICENSE.
// Returns tokens grouped by line instead of an HTML string, so React renders them without innerHTML.
import { LANGUAGES } from './languages.ts';

export type TokenType = 'identifier' | 'keyword' | 'string' | 'class' | 'property' | 'sign' | 'comment' | 'space';

export type LineAnnotation = 'markdown-heading' | 'markdown-quote' | 'diff-add' | 'diff-remove' | 'diff-hunk' | 'diff-meta';

export type HighlightedToken = { type: TokenType; value: string };

export type HighlightedLine = { value: string; tokens: HighlightedToken[]; annotations: LineAnnotation[] };

type RawToken = [TokenType, string];

export type LanguageConfig = {
    keywords?: Set<string>;
    /** Words shown as types, like numbers and capitalized names. */
    typeKeywords?: Set<string>;
    /** Returns a non-zero comment kind when a comment starts at `index`. */
    onCommentStart?: (curr: string, next: string | undefined, index: number, code: string) => number;
    /** Returns the kind of the comment that ends at `index`. */
    onCommentEnd?: (prev: string, curr: string, index: number, code: string) => number;
    /** Length of a language-specific string starting at `index`, such as a template literal. */
    onLiteral?: (curr: string, index: number, code: string) => number;
    /** Separator after a key; the word or quoted string before it is a property. */
    keys?: ':' | '=';
    caseInsensitive?: boolean;
    /** Sticky (`y`) pattern for words the default lexer would split, such as YAML `don't`. */
    word?: RegExp;
    /** Replaces the default lexer for languages it cannot describe. */
    tokenize?: (code: string) => RawToken[];
    annotateLine?: (line: HighlightedLine) => HighlightedLine;
};

const SIGNS = new Set('+-*/%=!&|^~?:.,;()[]{}<>#@\\');

function isWord(value: string) {
    const c = value.charCodeAt(0);
    return c < 128 ? (c >= 97 && c <= 122) || (c >= 65 && c <= 90) || (c >= 48 && c <= 57) || c === 95 || c === 36 : /[\p{L}\p{N}]/u.test(value);
}

function isDigitCode(c: number) {
    return c >= 48 && c <= 57;
}

function isInlineSpace(code: string, index: number) {
    const c = code.charCodeAt(index);
    return c < 128 ? c === 32 || c === 9 || c === 11 || c === 12 : /\s/.test(code[index] ?? '');
}

function isUpperStart(value: string) {
    const c = value.charCodeAt(0);
    return c < 128 ? c >= 65 && c <= 90 : /^\p{Lu}/u.test(value);
}

// A bare `key:` also needs a space after it, unlike `http://`.
function isKey(code: string, index: number, sign: ':' | '=', bare = false) {
    let at = index;
    while (isInlineSpace(code, at)) at++;
    const next = code[at + 1];
    return code[at] === sign && (sign === '=' ? next === undefined || !'=>'.includes(next) : !bare || !next || /\s/.test(next));
}

/** Splits `code` into typed tokens, line breaks included, using the keywords, comments and strings of `config`. */
export function tokenize(code: string, config: LanguageConfig = {}): RawToken[] {
    if (config.tokenize) return config.tokenize(code);

    const keywords = config.keywords ?? new Set<string>();
    const typeKeywords = config.typeKeywords ?? new Set<string>();
    // Only a sticky pattern matches at the cursor; others would search ahead or never advance.
    const word = config.word?.sticky ? config.word : undefined;
    const normalize = config.caseInsensitive ? (value: string) => value.toLowerCase() : (value: string) => value;
    const tokens: RawToken[] = [];
    let lastSignificant = '';

    function append(type: TokenType, value: string) {
        if (!value) return;
        tokens.push([type, value]);
        if (type !== 'space') lastSignificant = value;
    }

    for (let i = 0; i < code.length; ) {
        const curr = code[i] ?? '';
        const next = code[i + 1];

        const commentType = config.onCommentStart?.(curr, next, i, code) ?? 0;
        if (commentType) {
            const start = i++;
            while (i < code.length) {
                if (config.onCommentEnd?.(code[i - 1] ?? '', code[i] ?? '', i, code) === commentType) {
                    i++;
                    break;
                }
                i++;
            }
            append('comment', code.slice(start, i));
            continue;
        }

        const literalLength = config.onLiteral?.(curr, i, code) ?? 0;
        if (literalLength) {
            append('string', code.slice(i, i + literalLength));
            i += literalLength;
            continue;
        }

        if (curr === '\n' || (curr === '\r' && next === '\n')) {
            const lineBreak = curr === '\r' ? '\r\n' : curr;
            append('space', lineBreak);
            i += lineBreak.length;
            continue;
        }

        if (isInlineSpace(code, i)) {
            const start = i++;
            while (i < code.length && isInlineSpace(code, i)) i++;
            append('space', code.slice(start, i));
            continue;
        }

        // A language word pattern runs before strings, so it can claim apostrophes.
        if (word) word.lastIndex = i;
        const wordEnd = word?.test(code) ? word.lastIndex : 0;

        if (!wordEnd && (curr === '"' || curr === "'")) {
            const start = i++;
            while (i < code.length) {
                if (code[i] === '\\') {
                    i++;
                } else if (code[i] === curr) {
                    i++;
                    break;
                }
                i++;
            }
            append(config.keys && isKey(code, i, config.keys) ? 'property' : 'string', code.slice(start, i));
            continue;
        }

        if (wordEnd || isWord(curr)) {
            const start = i++;
            if (wordEnd) i = wordEnd;
            else while (i < code.length && isWord(code[i] ?? '')) i++;
            if (isDigitCode(curr.charCodeAt(0)) && code[i] === '.' && isDigitCode(code.charCodeAt(i + 1))) {
                i++;
                while (i < code.length && isWord(code[i] ?? '')) i++;
            }
            const value = code.slice(start, i);
            const normalized = normalize(value);
            const type: TokenType = typeKeywords.has(normalized)
                ? 'class'
                : keywords.has(normalized)
                  ? 'keyword'
                  : lastSignificant === '.' || (config.keys && isKey(code, i, config.keys, true))
                    ? 'property'
                    : isDigitCode(value.charCodeAt(0)) || value === 'null' || isUpperStart(value)
                      ? 'class'
                      : 'identifier';
            append(type, value);
            continue;
        }

        if (SIGNS.has(curr)) {
            // A run of dots (`..`, `...`) is one operator, so only a single `.` starts a property.
            const start = i++;
            if (curr === '.') while (code[i] === '.') i++;
            append('sign', code.slice(start, i));
            continue;
        }

        append('string', curr);
        i++;
    }

    return tokens;
}

// A token may span several lines (block comment, multiline string): it is cut at each line break.
function toLines(tokens: RawToken[]): HighlightedLine[] {
    const lines: HighlightedLine[] = [];
    let current: HighlightedToken[] = [];

    function flush() {
        const last = current.at(-1);
        const tokens = last?.value.endsWith('\r') ? current.with(-1, { ...last, value: last.value.slice(0, -1) }) : current;
        lines.push({ value: tokens.map(token => token.value).join(''), tokens: tokens.filter(token => token.value), annotations: [] });
        current = [];
    }

    for (const [type, value] of tokens) {
        value.split('\n').forEach((part, index) => {
            if (index > 0) flush();
            if (part) current.push({ type, value: part });
        });
    }
    flush();
    return lines;
}

/** Splits `code` into lines of typed tokens for `config`, ready to color. */
export function parse(code: string, config: LanguageConfig = {}): HighlightedLine[] {
    const lines = toLines(tokenize(code, config));
    return config.annotateLine ? lines.map(config.annotateLine) : lines;
}

const LOOKUP = new Map(LANGUAGES.flatMap(language => [language.id, ...language.aliases].map(name => [name, language] as const)));

const find = (name: string) => LOOKUP.get(name.trim().toLowerCase().replace(/^\./, ''));

/** Canonical name of a language from its name, alias or file extension (`yml`, `.sh`, `tsx`); `undefined` when not supported. */
export function lang(name: string) {
    return find(name)?.id;
}

/** Lines of typed tokens for `code`; an unknown or missing `lang` gives plain text, one token per line. */
export function highlight(code: string, options: { lang?: string } = {}): HighlightedLine[] {
    return parse(code, find(options.lang ?? 'plaintext')?.config ?? find('plaintext')?.config);
}
