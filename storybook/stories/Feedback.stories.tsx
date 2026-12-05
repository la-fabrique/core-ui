import { ErrorAlert, Loading, Notice } from 'core-ui/Feedback';
import preview from '../.storybook/preview.tsx';

const meta = preview.meta({
    title: 'Components/Feedback',
    parameters: { layout: 'padded' }
});

export const Notices = meta.story({
    render: () => (
        <div className="grid max-w-lg gap-3">
            <Notice>Default notice.</Notice>
            <Notice tone="success">Changes saved.</Notice>
            <Notice tone="warning">The quota is almost reached.</Notice>
            <Notice tone="info">A new version is available.</Notice>
            <ErrorAlert>The server did not answer.</ErrorAlert>
        </div>
    )
});

export const LoadingState = meta.story({
    name: 'Loading',
    render: () => <Loading>Loading…</Loading>
});
