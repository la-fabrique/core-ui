import { ErrorAlert } from 'core-ui/Feedback';
import { FileChip, FileDropzone, FileDropzoneDescription, FileDropzoneIcon, FileDropzoneTitle, FilePreview, FileUploadList, FileUploadItem } from 'core-ui/FileUpload';
import { Button } from 'core-ui/primitives/button';
import { type FileRejection, type UploadItem, type UploadOptions, useFileUploads } from 'core-ui/upload';
import { DownloadIcon, ImageIcon, PaperclipIcon, RotateCwIcon, XIcon } from 'lucide-react';
import { useId, useState } from 'react';
import preview from '../.storybook/preview.tsx';

const meta = preview.meta({
    title: 'Components/FileUpload',
    parameters: { layout: 'padded' }
});

const MAX_SIZE = 10_000_000;

/** Stands for `sendFile(file, { url, signal, onProgress })`: progresses, can be cancelled, and fails one time in four. */
function fakeUpload(file: File, { signal, onProgress }: UploadOptions) {
    return new Promise<string>((resolve, reject) => {
        let sent = 0;
        const timer = setInterval(() => {
            sent = Math.min(sent + 0.08 + Math.random() * 0.12, 1);
            onProgress(sent);
            if (sent < 1) return;
            clearInterval(timer);
            if (Math.random() < 0.25) reject(new Error('The server refused the file.'));
            else resolve(`/files/${encodeURIComponent(file.name)}`);
        }, 250);
        signal.addEventListener('abort', () => {
            clearInterval(timer);
            reject(signal.reason);
        });
    });
}

const REASONS: Record<FileRejection['reason'], string> = {
    type: 'this type of file is not accepted',
    size: 'the file is larger than 10 MB',
    count: 'too many files',
    directory: 'folders cannot be uploaded'
};

const STATUS_TEXT: Record<UploadItem['status'], string> = {
    queued: 'Waiting…',
    uploading: 'Uploading…',
    done: 'Uploaded',
    error: 'Upload failed',
    canceled: 'Cancelled'
};

function UploadDemo() {
    const hintId = useId();
    const uploads = useFileUploads({ upload: fakeUpload, concurrency: 2 });
    const [rejections, setRejections] = useState<FileRejection[]>([]);

    return (
        <div className="grid w-full max-w-xl gap-4">
            <FileDropzone
                multiple
                accept="image/*,.pdf"
                maxSize={MAX_SIZE}
                aria-describedby={hintId}
                onFilesAccepted={files => {
                    setRejections([]);
                    uploads.add(files);
                }}
                onFilesRejected={setRejections}
            >
                <FileDropzoneIcon />
                <FileDropzoneTitle>
                    Drop files here or <span className="text-primary-text underline underline-offset-4">browse</span>
                </FileDropzoneTitle>
                <FileDropzoneDescription id={hintId}>Images or PDF, up to 10 MB each</FileDropzoneDescription>
            </FileDropzone>

            {rejections.length > 0 && (
                <ErrorAlert>
                    <ul>
                        {rejections.map(({ file, reason }) => (
                            <li key={`${file.name}-${file.lastModified}`}>
                                {file.name}: {REASONS[reason]}
                            </li>
                        ))}
                    </ul>
                </ErrorAlert>
            )}

            {uploads.items.length > 0 && (
                <FileUploadList>
                    {uploads.items.map(item => (
                        <FileUploadItem
                            key={item.id}
                            file={item.file}
                            status={item.status}
                            progress={item.progress}
                            description={item.status === 'error' && item.error instanceof Error ? item.error.message : STATUS_TEXT[item.status]}
                            actions={
                                <>
                                    {(item.status === 'error' || item.status === 'canceled') && (
                                        <Button variant="ghost" size="icon" aria-label={`Retry ${item.file.name}`} onClick={() => uploads.retry(item.id)}>
                                            <RotateCwIcon />
                                        </Button>
                                    )}
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        aria-label={item.status === 'uploading' || item.status === 'queued' ? `Cancel ${item.file.name}` : `Remove ${item.file.name}`}
                                        onClick={() => (item.status === 'uploading' || item.status === 'queued' ? uploads.cancel(item.id) : uploads.remove(item.id))}
                                    >
                                        <XIcon />
                                    </Button>
                                </>
                            }
                        />
                    ))}
                </FileUploadList>
            )}
        </div>
    );
}

export const Multiple = meta.story({
    render: () => <UploadDemo />
});

function AvatarDemo() {
    const [file, setFile] = useState<File>();
    return (
        <div className="grid w-full max-w-sm gap-3">
            <FileDropzone layout="inline" accept="image/*" onFilesAccepted={([chosen]) => setFile(chosen)}>
                <FileDropzoneIcon>
                    <ImageIcon />
                </FileDropzoneIcon>
                <span>
                    <FileDropzoneTitle>Choose a profile picture</FileDropzoneTitle>
                    <FileDropzoneDescription>PNG or JPEG, square works best</FileDropzoneDescription>
                </span>
            </FileDropzone>
            {file && (
                <FileUploadList>
                    <FileUploadItem
                        file={file}
                        actions={
                            <Button variant="ghost" size="icon" aria-label={`Remove ${file.name}`} onClick={() => setFile(undefined)}>
                                <XIcon />
                            </Button>
                        }
                    />
                </FileUploadList>
            )}
        </div>
    );
}

export const SingleInline = meta.story({
    name: 'Single, inline',
    render: () => <AvatarDemo />
});

export const Disabled = meta.story({
    render: () => (
        <FileDropzone disabled className="w-full max-w-xl" onFilesAccepted={() => {}}>
            <FileDropzoneIcon />
            <FileDropzoneTitle>Uploads are closed</FileDropzoneTitle>
            <FileDropzoneDescription>The quota of this project is reached</FileDropzoneDescription>
        </FileDropzone>
    )
});

/** Files already kept by a server: only their name, type and size are known. */
const SENT_FILES = [
    { id: '1', name: 'quarterly-report-2026-final-version.pdf', type: 'application/pdf', size: 1_482_000 },
    { id: '2', name: 'team.png', type: 'image/png', size: 318_000 },
    { id: '3', name: 'export.csv', type: 'text/csv', size: 12_400 }
];

function ChipsDemo() {
    const uploads = useFileUploads({ upload: fakeUpload, concurrency: 2 });
    return (
        <div className="grid w-full max-w-xl gap-6">
            <ul className="flex flex-wrap justify-end gap-2" aria-label="Attached files">
                {SENT_FILES.map(file => (
                    <FileChip
                        key={file.id}
                        render={<li />}
                        name={file.name}
                        type={file.type}
                        size={file.size}
                        actions={
                            <Button variant="ghost" size="icon-xs" aria-label={`Open ${file.name}`}>
                                <DownloadIcon />
                            </Button>
                        }
                    />
                ))}
            </ul>

            <div className="flex flex-col gap-2 rounded-2xl border bg-card p-2">
                <ul className="flex flex-wrap gap-2 empty:hidden" aria-label="Files of the message">
                    {uploads.items.map(item => (
                        <FileChip
                            key={item.id}
                            render={<li />}
                            name={item.file.name}
                            type={item.file.type}
                            size={item.file.size}
                            status={item.status}
                            progress={item.progress}
                            preview={<FilePreview file={item.file} className="size-8 rounded-md [&_svg]:size-4" />}
                            actions={
                                <>
                                    {(item.status === 'error' || item.status === 'canceled') && (
                                        <Button variant="ghost" size="icon-xs" aria-label={`Retry ${item.file.name}`} onClick={() => uploads.retry(item.id)}>
                                            <RotateCwIcon />
                                        </Button>
                                    )}
                                    <Button variant="ghost" size="icon-xs" aria-label={`Remove ${item.file.name}`} onClick={() => uploads.remove(item.id)}>
                                        <XIcon />
                                    </Button>
                                </>
                            }
                        />
                    ))}
                </ul>
                <Button
                    variant="ghost"
                    size="icon"
                    className="rounded-full"
                    aria-label="Attach files"
                    render={<label />}
                    nativeButton={false}
                >
                    <PaperclipIcon />
                    <input
                        type="file"
                        multiple
                        className="sr-only"
                        onChange={event => {
                            uploads.add(event.currentTarget.files ?? []);
                            event.currentTarget.value = '';
                        }}
                    />
                </Button>
            </div>
        </div>
    );
}

export const Chips = meta.story({
    name: 'Chips, in a message',
    render: () => <ChipsDemo />
});
