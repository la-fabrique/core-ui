import { cn } from 'cn';
import { CheckIcon, CopyIcon } from 'lucide-react';
import { type ComponentProps, type CSSProperties, type ReactNode, Suspense, use, useEffect, useId, useState } from 'react';
import type { HighlightedLine, LineAnnotation, TokenType } from './highlight/highlight.ts';
import { Button } from './primitives/button.tsx';

const TOKEN = {
    identifier: '',
    space: '',
    keyword: 'text-code-keyword',
    string: 'text-code-string',
    property: 'text-code-property',
    class: 'text-code-number',
    sign: 'text-muted-foreground',
    comment: 'text-muted-foreground italic'
} satisfies Record<TokenType, string>;

const LINE = {
    'markdown-heading': 'font-medium',
    'markdown-quote': 'text-muted-foreground',
    'diff-add': 'bg-success-soft',
    'diff-remove': 'bg-danger-soft',
    'diff-hunk': 'text-muted-foreground',
    'diff-meta': 'font-medium'
} satisfies Record<LineAnnotation, string>;

type Highlighter = typeof import('./highlight/highlight.ts');

let highlighter: Promise<Highlighter | null> | undefined;

// Loaded on the first block with a `language`, in its own chunk: apps without highlighting never download it.
// A failed load leaves the code in plain text rather than throwing to an error boundary.
function loadHighlighter() {
    highlighter ??= import('./highlight/highlight.ts').catch(() => null);
    return highlighter;
}

// Same line split as the highlighter, so the block does not move when colors arrive.
function plainLines(code: string): HighlightedLine[] {
    return code.split('\n').map(line => {
        const value = line.replace(/\r$/, '');
        return { value, tokens: value ? [{ type: 'identifier', value }] : [], annotations: [] };
    });
}

type CodeLinesProps = { lines: HighlightedLine[]; showLineNumbers: boolean; wrap: boolean };

function CodeLines({ lines, showLineNumbers, wrap }: CodeLinesProps) {
    const digits: CSSProperties & Record<'--code-block-digits', number> = { '--code-block-digits': String(lines.length).length };
    return (
        <code data-slot="code-block-code" className={cn('block', !wrap && 'w-max min-w-full')} style={digits}>
            {lines.map((line, index) => (
                <span
                    // biome-ignore lint/suspicious/noArrayIndexKey: a line has no identity of its own, only its position in the code.
                    key={index}
                    data-slot="code-block-line"
                    className={cn('flex min-h-lh bg-card px-4', line.annotations.map(annotation => LINE[annotation]))}
                >
                    {showLineNumbers && (
                        // Out of the selection and the accessibility tree: copying a range or reading the code skips the numbers.
                        <span aria-hidden data-slot="code-block-line-number" className="sticky left-0 -ml-4 box-content w-[calc(var(--code-block-digits)*1ch)] shrink-0 bg-inherit pr-4 pl-4 text-right text-muted-foreground/70 tabular-nums select-none">
                            {index + 1}
                        </span>
                    )}
                    <span className={cn('min-w-0', wrap ? 'whitespace-pre-wrap break-words' : 'whitespace-pre')}>
                        {line.tokens.map((token, tokenIndex) => (
                            // biome-ignore lint/suspicious/noArrayIndexKey: tokens are fixed by the code, in order.
                            <span key={tokenIndex} className={TOKEN[token.type] || undefined}>
                                {token.value}
                            </span>
                        ))}
                    </span>
                </span>
            ))}
        </code>
    );
}

function HighlightedLines({ code, language, ...props }: Omit<CodeLinesProps, 'lines'> & { code: string; language: string }) {
    const loaded = use(loadHighlighter());
    return <CodeLines lines={loaded ? loaded.highlight(code, { lang: language }) : plainLines(code)} {...props} />;
}

type CopyButtonProps = { code: string; copyLabel: ReactNode; copiedLabel?: ReactNode };

function CopyButton({ code, copyLabel, copiedLabel = copyLabel }: CopyButtonProps) {
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        if (!copied) return;
        const timer = setTimeout(() => setCopied(false), 2000);
        return () => clearTimeout(timer);
    }, [copied]);

    async function handleCopy() {
        try {
            await navigator.clipboard.writeText(code);
            setCopied(true);
        } catch {
            // Clipboard refused (insecure context, permission): the code stays selectable by hand.
        }
    }

    return (
        <Button data-slot="code-block-copy" variant="ghost" size="xs" className="ml-auto" onClick={handleCopy}>
            {copied ? <CheckIcon /> : <CopyIcon />}
            <span aria-live="polite">{copied ? copiedLabel : copyLabel}</span>
        </Button>
    );
}

type CodeBlockProps = Omit<ComponentProps<'div'>, 'children' | 'title'> & {
    /** The code shown and copied as is; one final line break is not shown as an empty line. */
    code: string;
    /** Name, alias or extension of the language (`yaml`, `ts`, `sh`…): colors the code, loading the highlighter on first use. Unknown or missing: plain text. */
    language?: string;
    /** Shown in the header, typically the file name. */
    title?: ReactNode;
    showLineNumbers?: boolean;
    /** Long lines wrap instead of scrolling horizontally. */
    wrap?: boolean;
    /** Label of the copy button; without it, no button. */
    copyLabel?: ReactNode;
    /** Label of the copy button once the code is copied; `copyLabel` by default. */
    copiedLabel?: ReactNode;
};

/** Code or a file's content, read and copied as is: optional title, line numbers, copy button and syntax colors. */
export function CodeBlock({ code, language, title, showLineNumbers = false, wrap = false, copyLabel, copiedLabel, className, ...props }: CodeBlockProps) {
    const titleId = useId();
    const shown = code.replace(/\r?\n$/, '');
    const lineProps = { showLineNumbers, wrap };
    return (
        <div data-slot="code-block" className={cn('overflow-hidden rounded-xl bg-card text-card-foreground ring-1 ring-foreground/10', className)} {...props}>
            {title || copyLabel ? (
                <div data-slot="code-block-header" className="flex min-h-9 items-center gap-2 border-b border-border py-1 pr-1.5 pl-4 text-xs text-muted-foreground">
                    {title ? (
                        <span id={titleId} data-slot="code-block-title" className="min-w-0 truncate font-mono">
                            {title}
                        </span>
                    ) : null}
                    {copyLabel ? <CopyButton code={code} copyLabel={copyLabel} copiedLabel={copiedLabel} /> : null}
                </div>
            ) : null}
            {/* Focusable so the keyboard can scroll long lines; a region named by the title when there is one. */}
            <pre
                data-slot="code-block-content"
                tabIndex={wrap ? undefined : 0}
                role={title ? 'region' : undefined}
                aria-labelledby={title ? titleId : undefined}
                className="overflow-x-auto py-3 font-mono text-xs/5 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
            >
                {language ? (
                    <Suspense fallback={<CodeLines lines={plainLines(shown)} {...lineProps} />}>
                        <HighlightedLines code={shown} language={language} {...lineProps} />
                    </Suspense>
                ) : (
                    <CodeLines lines={plainLines(shown)} {...lineProps} />
                )}
            </pre>
        </div>
    );
}
