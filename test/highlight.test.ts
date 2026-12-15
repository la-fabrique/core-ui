import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { highlight, lang, type HighlightedLine } from '../src/highlight/highlight.ts';

const typeOf = (lines: HighlightedLine[], value: string) => lines.flatMap(line => line.tokens).find(token => token.value === value)?.type;

const SAMPLES: Record<string, string> = {
    javascript: 'const total = items.reduce((sum, item) => sum + item.price, 0); // sum\n/* block\ncomment */\nconst label = `Total: ${total}`;\n',
    typescript: "type User = { name: string };\nexport function greet(user: User): string {\n    return 'Hello ' + user.name;\n}\n",
    json: '{\n  "name": "core-ui",\n  "private": true,\n  "version": 4\n}',
    yaml: "agents:\n  root:\n    model: claude # main model\n    instruction: |\n      Be brief, don't guess.\n",
    toml: '[package]\nname = "core-ui"\nprivate = true # never published\n',
    markdown: '# Title\n\n> A quote\n\n- a **bold** item\n\n```ts\nconst a = 1;\n```\n',
    shell: 'if [ -f .env ]; then\n  export $(cat .env) # load\nfi\n',
    python: 'def greet(name):\n    return f"Hello {name}"  # greet\n',
    dockerfile: 'FROM node:24\nRUN npm ci\n',
    diff: 'diff --git a/a.ts b/a.ts\n--- a/a.ts\n+++ b/a.ts\n@@ -1 +1 @@\n-const a = 1;\n+const a = 2;\n',
    plaintext: 'plain\ntext\r\nwith CRLF'
};

describe('highlight', () => {
    for (const [language, code] of Object.entries(SAMPLES)) {
        test(`keeps every character of ${language}, line by line`, () => {
            const lines = highlight(code, { lang: language });
            assert.deepEqual(
                lines.map(line => line.value),
                code.split('\n').map(line => line.replace(/\r$/, ''))
            );
            for (const line of lines) assert.equal(line.tokens.map(token => token.value).join(''), line.value);
        });
    }

    test('types the tokens of yaml', () => {
        const lines = highlight(SAMPLES.yaml ?? '', { lang: 'yml' });
        assert.equal(typeOf(lines, 'model'), 'property');
        assert.equal(typeOf(lines, '# main model'), 'comment');
        assert.equal(typeOf(lines, "don't"), 'identifier');
    });

    test('types the tokens of json', () => {
        const lines = highlight(SAMPLES.json ?? '', { lang: 'json' });
        assert.equal(typeOf(lines, '"name"'), 'property');
        assert.equal(typeOf(lines, '"core-ui"'), 'string');
        assert.equal(typeOf(lines, 'true'), 'keyword');
        assert.equal(typeOf(lines, '4'), 'class');
    });

    test('types the tokens of javascript, block comments and template literals included', () => {
        const lines = highlight(SAMPLES.javascript ?? '', { lang: 'js' });
        assert.equal(typeOf(lines, 'const'), 'keyword');
        assert.equal(typeOf(lines, 'price'), 'property');
        assert.equal(typeOf(lines, '/* block'), 'comment');
        assert.equal(typeOf(lines, 'comment */'), 'comment');
        assert.equal(typeOf(lines, '`Total: ${total}`'), 'string');
    });

    test('marks markdown headings and diff lines', () => {
        assert.deepEqual(highlight(SAMPLES.markdown ?? '', { lang: 'md' })[0]?.annotations, ['markdown-heading']);
        assert.deepEqual(
            highlight(SAMPLES.diff ?? '', { lang: 'diff' }).map(line => line.annotations[0]),
            ['diff-meta', 'diff-meta', 'diff-meta', 'diff-hunk', 'diff-remove', 'diff-add', undefined]
        );
    });

    test('falls back to plain text for an unknown or missing language', () => {
        const code = 'const a = 1;\nb';
        const plain = [
            { value: 'const a = 1;', tokens: [{ type: 'identifier', value: 'const a = 1;' }], annotations: [] },
            { value: 'b', tokens: [{ type: 'identifier', value: 'b' }], annotations: [] }
        ];
        assert.deepEqual(highlight(code), plain);
        assert.deepEqual(highlight(code, { lang: 'cobol' }), plain);
    });

    test('keeps empty lines empty', () => {
        assert.deepEqual(
            highlight('a\n\nb', { lang: 'js' }).map(line => line.tokens.length),
            [1, 0, 1]
        );
    });
});

describe('lang', () => {
    test('resolves names, aliases and extensions', () => {
        assert.equal(lang('YAML'), 'yaml');
        assert.equal(lang('.yml'), 'yaml');
        assert.equal(lang('bash'), 'shell');
        assert.equal(lang('tsx'), 'typescript');
        assert.equal(lang('cobol'), undefined);
    });
});
