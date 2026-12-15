// Adapted from sugar-high 2.8.0 (https://github.com/huozhi/sugar-high), MIT License: see ./LICENSE.
// JavaScript and TypeScript use the generic lexer rather than sugar-high's JSX-aware one: no JSX, no regex literals.
import type { HighlightedLine, LanguageConfig, TokenType } from './highlight.ts';

const hashComment: LanguageConfig = {
    onCommentStart: curr => (curr === '#' ? 1 : 0),
    onCommentEnd: (_prev, curr) => (curr === '\n' ? 1 : 0)
};

const clikeComment: LanguageConfig = {
    onCommentStart: (curr, next) => (curr + (next ?? '') === '//' ? 1 : curr + (next ?? '') === '/*' ? 2 : 0),
    onCommentEnd: (prev, curr) => (curr === '\n' ? 1 : prev + curr === '*/' ? 2 : 0)
};

// An unclosed template literal runs to the end of the code, like an unclosed string.
const TEMPLATE = /`(?:\\[\s\S]|[^\\`])*`?/y;

function templateLiteral(curr: string, index: number, code: string) {
    if (curr !== '`') return 0;
    TEMPLATE.lastIndex = index;
    return TEMPLATE.test(code) ? TEMPLATE.lastIndex - index : 0;
}

const JS_KEYWORDS = [
    'for', 'do', 'while', 'if', 'else', 'return', 'function', 'var', 'let', 'const', 'true', 'false', 'undefined', 'this', 'new',
    'delete', 'typeof', 'in', 'of', 'instanceof', 'void', 'break', 'continue', 'switch', 'case', 'default', 'throw', 'try', 'catch',
    'finally', 'debugger', 'with', 'yield', 'async', 'await', 'class', 'extends', 'super', 'import', 'export', 'from', 'static'
];

const TS_KEYWORDS = [
    ...JS_KEYWORDS,
    'type', 'interface', 'enum', 'implements', 'readonly', 'abstract', 'declare', 'namespace', 'module', 'private', 'protected',
    'public', 'override', 'keyof', 'infer', 'is', 'asserts', 'satisfies', 'as', 'unknown', 'never', 'any', 'number', 'string',
    'boolean', 'bigint', 'symbol', 'object'
];

function annotateMarkdown(line: HighlightedLine): HighlightedLine {
    if (/^#{1,6}\s/.test(line.value)) return { ...line, annotations: ['markdown-heading'] };
    if (/^\s*>/.test(line.value)) return { ...line, annotations: ['markdown-quote'] };
    return line;
}

// Markdown marks (heading, list, quote, fence, emphasis, inline code) are signs, the rest is text.
function tokenizeMarkdown(code: string): [TokenType, string][] {
    const tokens: [TokenType, string][] = [];
    let fence = '';
    let fenceQuoted = false;

    function append(type: TokenType, value: string) {
        if (!value) return;
        const previous = tokens.at(-1);
        if (previous?.[0] === type) previous[1] += value;
        else tokens.push([type, value]);
    }

    for (const part of code.match(/[^\n]*(?:\n|$)/g) ?? []) {
        if (!part) continue;
        const newline = part.match(/\r?\n$/)?.[0] ?? '';
        const line = part.slice(0, part.length - newline.length);
        const ranges: [number, number][] = [];
        const container = line.match(/^(?: {0,3}>[ \t]?)*/)?.[0] ?? '';
        if (!fence || fenceQuoted) {
            for (const match of container.matchAll(/>/g)) ranges.push([match.index, match.index + 1]);
        }

        let start = container.length;
        let spaces = 0;
        while (spaces < 3 && line[start] === ' ') {
            start++;
            spaces++;
        }
        const fenceMarker = line.slice(start).match(/^(`{3,}|~{3,})/)?.[1];

        if (fence) {
            if (fenceMarker?.[0] === fence[0] && fenceMarker.length >= fence.length && /^\s*$/.test(line.slice(start + fenceMarker.length))) {
                ranges.push([start, start + fenceMarker.length]);
                fence = '';
                fenceQuoted = false;
            }
        } else if (fenceMarker) {
            ranges.push([start, start + fenceMarker.length]);
            fence = fenceMarker;
            fenceQuoted = container.includes('>');
        } else {
            const prefix = line.slice(start).match(/^(#{1,6}(?=\s)|(?:[-+*]|\d+[.)])(?=\s)|(?:(?:\*\s*){3,}|(?:-\s*){3,}|(?:_\s*){3,})$)/)?.[1];
            if (prefix) ranges.push([start, start + prefix.length]);

            for (const match of line.matchAll(/(`+)(.*?)\1|(\*{1,3}|_{1,3}|~{2})(?=\S)(.*?\S)\3/g)) {
                const marker = match[1] ?? match[3] ?? '';
                if (line[match.index - 1] === '\\' || (marker[0] === '_' && /\w/.test(line[match.index - 1] ?? ''))) continue;
                ranges.push([match.index, match.index + marker.length], [match.index + match[0].length - marker.length, match.index + match[0].length]);
            }
        }

        let offset = 0;
        for (const [rangeStart, rangeEnd] of ranges.toSorted((a, b) => a[0] - b[0])) {
            if (rangeStart < offset) continue;
            append('identifier', line.slice(offset, rangeStart));
            append('sign', line.slice(rangeStart, rangeEnd));
            offset = rangeEnd;
        }
        append('identifier', line.slice(offset) + newline);
    }

    return tokens;
}

function annotateDiff(line: HighlightedLine): HighlightedLine {
    if (line.value.startsWith('+') && !line.value.startsWith('+++')) return { ...line, annotations: ['diff-add'] };
    if (line.value.startsWith('-') && !line.value.startsWith('---')) return { ...line, annotations: ['diff-remove'] };
    if (line.value.startsWith('@@')) return { ...line, annotations: ['diff-hunk'] };
    if (/^(diff --git|index |--- |\+\+\+ )/.test(line.value)) {
        return {
            ...line,
            annotations: ['diff-meta'],
            tokens: line.tokens.map(token => (token.type === 'property' ? { ...token, type: 'identifier' } : token))
        };
    }
    return line;
}

type Language = { id: string; aliases: string[]; config: LanguageConfig };

export const LANGUAGES: Language[] = [
    { id: 'javascript', aliases: ['js', 'jsx', 'mjs', 'cjs', 'node'], config: { ...clikeComment, keywords: new Set(JS_KEYWORDS), onLiteral: templateLiteral } },
    { id: 'typescript', aliases: ['ts', 'tsx', 'mts', 'cts'], config: { ...clikeComment, keywords: new Set(TS_KEYWORDS), onLiteral: templateLiteral } },
    { id: 'json', aliases: ['jsonc'], config: { ...clikeComment, keywords: new Set(['true', 'false', 'null']), keys: ':' } },
    {
        id: 'yaml',
        aliases: ['yml'],
        config: {
            ...hashComment,
            keywords: new Set(['false', 'False', 'FALSE', 'no', 'No', 'NO', 'null', 'Null', 'NULL', 'off', 'Off', 'OFF', 'on', 'On', 'ON', 'true', 'True', 'TRUE', 'yes', 'Yes', 'YES']),
            keys: ':',
            // Plain scalars keep apostrophes inside the word, such as `don't` or `users'`.
            word: /[\p{L}\p{N}_$]+(?:'[\p{L}\p{N}_$]*)*/uy
        }
    },
    { id: 'toml', aliases: [], config: { ...hashComment, keywords: new Set(['false', 'true']), keys: '=' } },
    { id: 'markdown', aliases: ['md', 'mdx'], config: { tokenize: tokenizeMarkdown, annotateLine: annotateMarkdown } },
    {
        id: 'shell',
        aliases: ['sh', 'bash', 'zsh'],
        config: {
            ...hashComment,
            keywords: new Set(['case', 'coproc', 'do', 'done', 'elif', 'else', 'esac', 'export', 'fi', 'for', 'function', 'if', 'in', 'local', 'readonly', 'return', 'select', 'then', 'time', 'until', 'while'])
        }
    },
    {
        id: 'python',
        aliases: ['py', 'python3'],
        config: {
            ...hashComment,
            keywords: new Set(['and', 'as', 'assert', 'async', 'await', 'break', 'class', 'continue', 'def', 'del', 'elif', 'else', 'except', 'finally', 'for', 'from', 'global', 'if', 'import', 'in', 'is', 'lambda', 'nonlocal', 'not', 'or', 'pass', 'raise', 'return', 'try', 'while', 'with', 'yield'])
        }
    },
    {
        id: 'dockerfile',
        aliases: ['docker'],
        config: {
            ...hashComment,
            caseInsensitive: true,
            keywords: new Set(['add', 'arg', 'cmd', 'copy', 'entrypoint', 'env', 'expose', 'from', 'healthcheck', 'label', 'maintainer', 'onbuild', 'run', 'shell', 'stopsignal', 'user', 'volume', 'workdir'])
        }
    },
    { id: 'diff', aliases: ['patch'], config: { annotateLine: annotateDiff } },
    { id: 'plaintext', aliases: ['text', 'txt', 'plain'], config: { tokenize: code => [['identifier', code]] } }
];
