import { ScoreMeter } from 'core-ui/ScoreMeter';
import { ToneBadge } from 'core-ui/ToneBadge';
import { Meter, MeterIndicator, MeterLabel, MeterTrack, MeterValue } from 'core-ui/primitives/meter';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from 'core-ui/primitives/table';
import preview from '../.storybook/preview.tsx';

const meta = preview.meta({
    title: 'Components/ScoreMeter',
    parameters: { layout: 'padded' }
});

type ScoreMeterArgs = {
    passed: number;
    failed: number;
    skipped: number;
    breakdown: boolean;
    size: 'default' | 'sm';
    label: string;
    valueLabel: string;
    valueText: string;
};

export const Score = meta.type<{ args: ScoreMeterArgs }>().story({
    name: 'ScoreMeter',
    args: {
        passed: 7,
        failed: 2,
        skipped: 1,
        breakdown: true,
        size: 'default',
        label: 'Evaluation · hr-support',
        valueLabel: '7 / 10 pass',
        valueText: '7 of 10 examples pass'
    },
    argTypes: {
        passed: { control: { type: 'number', min: 0 } },
        failed: { control: { type: 'number', min: 0 } },
        skipped: { control: { type: 'number', min: 0 } },
        breakdown: { control: 'boolean', description: 'Off: a single `ok` part, the rest of the track left empty' },
        size: { control: 'select', options: ['default', 'sm'] },
        label: { control: 'text', description: 'Empty: the meter is named by `aria-label`' },
        valueLabel: { control: 'text' },
        valueText: { control: 'text', description: '`aria-valuetext`, read by screen readers' }
    },
    render: ({ passed, failed, skipped, breakdown, size, label, valueLabel, valueText }) => (
        <ScoreMeter
            className={size === 'sm' ? undefined : 'max-w-sm'}
            value={passed}
            max={passed + failed + skipped}
            parts={
                breakdown
                    ? [
                          { value: passed, tone: 'ok' },
                          { value: failed, tone: 'danger' },
                          { value: skipped, tone: 'neutral' }
                      ]
                    : undefined
            }
            size={size}
            label={label || undefined}
            aria-label={label ? undefined : 'Evaluation'}
            valueLabel={valueLabel || undefined}
            aria-valuetext={valueText || undefined}
        />
    )
});

const AGENTS = [
    { name: 'hr-support', status: 'ok', statusLabel: 'Running', passed: 7, total: 10 },
    { name: 'it-helpdesk', status: 'warn', statusLabel: 'Degraded', passed: 4, total: 10 },
    { name: 'legal-review', status: 'danger', statusLabel: 'Failed', passed: 1, total: 8 },
    { name: 'onboarding', status: 'neutral', statusLabel: 'Stopped', passed: 12, total: 12 }
] as const;

export const InTable = meta.story({
    name: 'In a table',
    render: () => (
        <Table className="max-w-2xl">
            <TableHeader>
                <TableRow>
                    <TableHead>Agent</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Evaluation</TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {AGENTS.map(agent => (
                    <TableRow key={agent.name}>
                        <TableCell className="font-medium">{agent.name}</TableCell>
                        <TableCell>
                            <ToneBadge tone={agent.status}>{agent.statusLabel}</ToneBadge>
                        </TableCell>
                        <TableCell>
                            <ScoreMeter
                                size="sm"
                                value={agent.passed}
                                max={agent.total}
                                parts={[
                                    { value: agent.passed, tone: 'ok' },
                                    { value: agent.total - agent.passed, tone: 'danger' }
                                ]}
                                aria-label={`Evaluation of ${agent.name}`}
                                aria-valuetext={`${agent.passed} of ${agent.total} examples pass`}
                                valueLabel={`${agent.passed} / ${agent.total}`}
                            />
                        </TableCell>
                    </TableRow>
                ))}
            </TableBody>
        </Table>
    )
});

export const Primitive = meta.type<{ args: { value: number; max: number; label: string } }>().story({
    name: 'Meter primitive',
    args: { value: 64, max: 100, label: 'Storage used' },
    argTypes: {
        value: { control: { type: 'number', min: 0 } },
        max: { control: { type: 'number', min: 1 } },
        label: { control: 'text' }
    },
    render: ({ value, max, label }) => (
        <Meter value={value} max={max} className="max-w-sm">
            <MeterLabel>{label}</MeterLabel>
            <MeterValue />
            <MeterTrack>
                <MeterIndicator />
            </MeterTrack>
        </Meter>
    )
});
