import { Input } from 'core-ui/primitives/input';
import { Label } from 'core-ui/primitives/label';
import { NativeSelect, NativeSelectOptGroup, NativeSelectOption } from 'core-ui/primitives/native-select';
import { Textarea } from 'core-ui/primitives/textarea';
import { useId } from 'react';
import type { ReactNode } from 'react';
import preview from '../.storybook/preview.tsx';

const meta = preview.meta({
    title: 'Primitives/Fields'
});

function Field({ label, children }: { label: string; children: (id: string) => ReactNode }) {
    const id = useId();
    return (
        <div className="grid w-72 gap-2">
            <Label htmlFor={id}>{label}</Label>
            {children(id)}
        </div>
    );
}

type TextFieldArgs = { label: string; placeholder: string; disabled: boolean; invalid: boolean };

const TEXT_FIELD_ARG_TYPES = {
    label: { control: 'text' },
    placeholder: { control: 'text' },
    disabled: { control: 'boolean' },
    invalid: { control: 'boolean', description: '`aria-invalid`' }
} as const;

export const InputStory = meta.type<{ args: TextFieldArgs & { type: 'text' | 'email' | 'password' | 'number' | 'date' | 'file' } }>().story({
    name: 'Input',
    args: { type: 'text', label: 'Name', placeholder: 'hr-support', disabled: false, invalid: false },
    argTypes: {
        ...TEXT_FIELD_ARG_TYPES,
        type: { control: 'select', options: ['text', 'email', 'password', 'number', 'date', 'file'] }
    },
    render: ({ type, label, placeholder, disabled, invalid }) => (
        <Field label={label}>
            {/* `key`: a browser refuses to turn a filled field into a file field. */}
            {id => <Input key={type} id={id} type={type} placeholder={placeholder} disabled={disabled} aria-invalid={invalid} />}
        </Field>
    )
});

export const TextareaStory = meta.type<{ args: TextFieldArgs }>().story({
    name: 'Textarea',
    args: { label: 'Instructions', placeholder: 'What the agent should do…', disabled: false, invalid: false },
    argTypes: TEXT_FIELD_ARG_TYPES,
    render: ({ label, placeholder, disabled, invalid }) => (
        <Field label={label}>{id => <Textarea id={id} placeholder={placeholder} disabled={disabled} aria-invalid={invalid} />}</Field>
    )
});

export const NativeSelectStory = meta.type<{ args: { label: string; size: 'default' | 'sm'; groups: boolean; disabled: boolean; invalid: boolean } }>().story({
    name: 'NativeSelect',
    args: { label: 'Team', size: 'default', groups: false, disabled: false, invalid: false },
    argTypes: {
        label: { control: 'text' },
        size: { control: 'select', options: ['default', 'sm'] },
        groups: { control: 'boolean', description: 'Options grouped with `NativeSelectOptGroup`' },
        disabled: { control: 'boolean' },
        invalid: { control: 'boolean', description: '`aria-invalid`' }
    },
    render: ({ label, size, groups, disabled, invalid }) => (
        <Field label={label}>
            {id => (
                <NativeSelect id={id} size={size} disabled={disabled} aria-invalid={invalid}>
                    {groups ? (
                        <>
                            <NativeSelectOptGroup label="Product">
                                <NativeSelectOption value="design">Design</NativeSelectOption>
                                <NativeSelectOption value="mobile">Mobile</NativeSelectOption>
                            </NativeSelectOptGroup>
                            <NativeSelectOptGroup label="Infrastructure">
                                <NativeSelectOption value="platform">Platform</NativeSelectOption>
                            </NativeSelectOptGroup>
                        </>
                    ) : (
                        <>
                            <NativeSelectOption value="design">Design</NativeSelectOption>
                            <NativeSelectOption value="mobile">Mobile</NativeSelectOption>
                            <NativeSelectOption value="platform">Platform</NativeSelectOption>
                        </>
                    )}
                </NativeSelect>
            )}
        </Field>
    )
});

export const LabelStory = meta.type<{ args: { text: string; disabled: boolean } }>().story({
    name: 'Label',
    args: { text: 'Send me a summary every week', disabled: false },
    argTypes: {
        text: { control: 'text' },
        disabled: { control: 'boolean', description: 'State of the control: a `peer` placed before the label dims it' }
    },
    render: ({ text, disabled }) => <LabelDemo text={text} disabled={disabled} />
});

function LabelDemo({ text, disabled }: { text: string; disabled: boolean }) {
    const id = useId();
    return (
        <div className="flex items-center gap-2">
            <input id={id} type="checkbox" className="peer" disabled={disabled} />
            <Label htmlFor={id}>{text}</Label>
        </div>
    );
}
