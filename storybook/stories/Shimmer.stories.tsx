import preview from '../.storybook/preview.tsx';

const meta = preview.meta({
    title: 'Theme/Shimmer'
});

export const OnTextColors = meta.story({
    render: () => (
        <div className="grid gap-2 text-sm">
            <p className="shimmer">Writing…</p>
            <p className="shimmer text-muted-foreground">Read leave balance</p>
            <p className="shimmer font-heading text-2xl font-semibold text-primary-text">Generating the report</p>
        </div>
    )
});
