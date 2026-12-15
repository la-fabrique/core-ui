import { CodeBlock } from 'core-ui/CodeBlock';
import preview from '../.storybook/preview.tsx';

const meta = preview.meta({
    title: 'Components/CodeBlock',
    parameters: { layout: 'padded' }
});

const SAMPLES = {
    'agent.yaml': {
        language: 'yaml',
        code: `agents:
  root:
    model: claude # default model
    max_iterations: 20
    toolsets:
      - type: mcp
        ref: docker:duckduckgo
    instruction: |
      You answer HR questions from the employee handbook only.
      When the handbook is silent, say so and point to hr@example.com — never guess an answer, a date or an amount.
`
    },
    'greet.ts': {
        language: 'ts',
        code: `type User = { name: string; admin?: boolean };

// Greets a user, louder for admins.
export function greet(user: User): string {
    const greeting = \`Hello \${user.name}\`;
    return user.admin ? greeting.toUpperCase() : greeting;
}
`
    },
    'package.json': {
        language: 'json',
        code: `{
  "name": "factory-ui",
  "private": true,
  "version": "0.4.0",
  "dependencies": { "core-ui": "github:la-fabrique/core-ui#v0.4.0" }
}
`
    },
    'INSTRUCTIONS.md': {
        language: 'md',
        code: `# HR assistant

> Read the handbook before answering.

- Answer **briefly**, in the employee's language.
- Quote the \`section\` you rely on.
`
    },
    'fix.diff': {
        language: 'diff',
        code: `--- a/agent.yaml
+++ b/agent.yaml
@@ -3 +3 @@
-    model: gpt
+    model: claude
`
    }
};

type CodeBlockArgs = {
    sample: keyof typeof SAMPLES;
    language: string;
    title: string;
    showLineNumbers: boolean;
    wrap: boolean;
    copyLabel: string;
    copiedLabel: string;
};

export const Default = meta.type<{ args: CodeBlockArgs }>().story({
    name: 'CodeBlock',
    args: {
        sample: 'agent.yaml',
        language: 'sample',
        title: 'agent.yaml',
        showLineNumbers: true,
        wrap: false,
        copyLabel: 'Copy',
        copiedLabel: 'Copied'
    },
    argTypes: {
        sample: { control: 'select', options: Object.keys(SAMPLES), description: 'The `code` shown' },
        language: {
            control: 'select',
            options: ['sample', 'none', 'yaml', 'typescript', 'json', 'markdown', 'diff', 'shell', 'python', 'cobol'],
            description: '`sample`: the language of the sample; `none`: no `language`, plain text; `cobol`: unknown, plain text'
        },
        title: { control: 'text', description: 'Empty: no title' },
        showLineNumbers: { control: 'boolean' },
        wrap: { control: 'boolean', description: 'Off: long lines scroll horizontally' },
        copyLabel: { control: 'text', description: 'Empty: no copy button' },
        copiedLabel: { control: 'text' }
    },
    render: ({ sample, language, title, showLineNumbers, wrap, copyLabel, copiedLabel }) => (
        <CodeBlock
            className="max-w-2xl"
            code={SAMPLES[sample].code}
            language={language === 'sample' ? SAMPLES[sample].language : language === 'none' ? undefined : language}
            title={title || undefined}
            showLineNumbers={showLineNumbers}
            wrap={wrap}
            copyLabel={copyLabel || undefined}
            copiedLabel={copiedLabel || undefined}
        />
    )
});

export const Languages = meta.story({
    name: 'Every sample',
    render: () => (
        <div className="grid max-w-2xl gap-4">
            {Object.entries(SAMPLES).map(([name, { code, language }]) => (
                <CodeBlock key={name} code={code} language={language} title={name} showLineNumbers copyLabel="Copy" copiedLabel="Copied" />
            ))}
        </div>
    )
});
