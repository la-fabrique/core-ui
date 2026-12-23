# Code highlighting: `core-ui/highlight`

Splits code into typed tokens to color. To simply show code, use `core-ui/CodeBlock` with its `language` prop: it calls this module for you, loaded on first use. Import `core-ui/highlight` directly for a display of your own:

```tsx
import { type HighlightedToken, highlight } from 'core-ui/highlight';

const COLORS: Partial<Record<HighlightedToken['type'], string>> = {
    keyword: 'text-code-keyword',
    string: 'text-code-string',
    property: 'text-code-property',
    class: 'text-code-number',
    comment: 'text-muted-foreground italic',
};

export function Snippet({ code, language }: { code: string; language: string }) {
    return (
        <pre>
            <code>
                {highlight(code, { lang: language }).map((line, lineIndex) => (
                    <span key={lineIndex} className="block min-h-lh">
                        {line.tokens.map((token, tokenIndex) => (
                            <span key={tokenIndex} className={COLORS[token.type]}>
                                {token.value}
                            </span>
                        ))}
                    </span>
                ))}
            </code>
        </pre>
    );
}
```

- Each line has its text (`value`), its `tokens` (`type` and `value`) and its `annotations`, such as `diff-add` or `markdown-heading`.
- Tokens are rendered as text by React: no HTML string, no `dangerouslySetInnerHTML`.
- An unknown or missing language gives plain text, without an error.

`lang` resolves a name, an alias or a file extension, and gives `undefined` for an unsupported language:

```ts
import { lang } from 'core-ui/highlight';

lang('yml'); // 'yaml'
lang('.sh'); // 'shell'
lang('cobol'); // undefined
```
