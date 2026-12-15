import { mergeProps } from '@base-ui/react/merge-props';
import { useRender } from '@base-ui/react/use-render';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from 'cn';
import { CircleAlertIcon, CircleCheckIcon, CloudUploadIcon, FileArchiveIcon, FileAudioIcon, FileIcon, FileImageIcon, FileTextIcon, FileVideoIcon } from 'lucide-react';
import { type ComponentProps, type DragEvent, type ReactNode, useEffect, useId, useState } from 'react';
import { type FileRejection, type FileRules, formatFileSize, type UploadStatus, validateFiles } from './upload/file-upload.ts';

const dropzoneVariants = cva(
    'group/dropzone relative flex cursor-pointer rounded-xl border-2 border-dashed border-border bg-card text-sm text-card-foreground transition-colors outline-none has-focus-visible:border-ring has-focus-visible:ring-3 has-focus-visible:ring-ring/50 not-data-disabled:hover:border-ring/60 not-data-disabled:hover:bg-muted/50 data-dragging:border-primary data-dragging:bg-primary/5 data-dragging:*:pointer-events-none data-disabled:cursor-not-allowed data-disabled:opacity-50',
    {
        variants: {
            layout: {
                stacked: 'flex-col items-center justify-center gap-2 px-4 py-8 text-center sm:py-10',
                inline: 'items-center gap-3 px-3 py-3 text-left'
            }
        },
        defaultVariants: { layout: 'stacked' }
    }
);

type FileDropzoneProps = Omit<ComponentProps<'label'>, 'onDrop' | 'onDragEnter' | 'onDragOver' | 'onDragLeave' | 'onChange'> &
    FileRules &
    VariantProps<typeof dropzoneVariants> & {
        multiple?: boolean;
        disabled?: boolean;
        /** Opens the camera straight away on mobile, for an `image/*` or `video/*` dropzone. */
        capture?: 'user' | 'environment';
        /** Accessible description of the field: accepted types, maximum size… */
        'aria-describedby'?: string;
        onFilesAccepted: (files: File[]) => void;
        /** Rejected files with the rule they break, for the web-app to explain in its own words. */
        onFilesRejected?: (rejections: FileRejection[]) => void;
    };

function hasFiles(event: DragEvent) {
    return event.dataTransfer.types.includes('Files');
}

/** Area to choose files by click, tap, keyboard or drag and drop; the files are checked against `accept`, `maxSize` and `maxFiles`. */
export function FileDropzone({
    accept,
    maxSize,
    maxFiles,
    multiple = false,
    disabled = false,
    capture,
    layout,
    onFilesAccepted,
    onFilesRejected,
    'aria-describedby': describedBy,
    className,
    children,
    ...props
}: FileDropzoneProps) {
    const [dragging, setDragging] = useState(false);

    function handleFiles(files: Iterable<File>, directories: File[] = []) {
        const { accepted, rejected } = validateFiles(files, { accept, maxSize, maxFiles: multiple ? maxFiles : Math.min(maxFiles ?? 1, 1) });
        if (accepted.length > 0) onFilesAccepted(accepted);
        if (directories.length + rejected.length > 0) {
            onFilesRejected?.([...directories.map((file): FileRejection => ({ file, reason: 'directory' })), ...rejected]);
        }
    }

    // A dropped folder comes as a file with no type and no content, which would pass the rules and fail once sent.
    function handleDrop(items: DataTransferItemList) {
        const files: File[] = [];
        const directories: File[] = [];
        for (const item of items) {
            const file = item.kind === 'file' ? item.getAsFile() : null;
            if (file) (item.webkitGetAsEntry()?.isDirectory ? directories : files).push(file);
        }
        handleFiles(files, directories);
    }

    // Without preventDefault, a file dropped on a disabled zone makes the browser leave the page to open it.
    function handleDragOver(event: DragEvent<HTMLLabelElement>) {
        if (!hasFiles(event)) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = disabled ? 'none' : 'copy';
    }

    return (
        <label
            data-slot="file-dropzone"
            data-dragging={dragging || undefined}
            data-disabled={disabled || undefined}
            className={cn(dropzoneVariants({ layout }), className)}
            onDragEnter={event => {
                handleDragOver(event);
                if (!disabled && hasFiles(event)) setDragging(true);
            }}
            onDragOver={handleDragOver}
            onDragLeave={event => {
                // dragleave also fires when the pointer moves onto a child of the zone.
                if (event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget)) return;
                setDragging(false);
            }}
            onDrop={event => {
                if (!hasFiles(event)) return;
                event.preventDefault();
                setDragging(false);
                if (!disabled) handleDrop(event.dataTransfer.items);
            }}
            {...props}
        >
            <input
                type="file"
                data-slot="file-dropzone-input"
                className="sr-only"
                accept={accept}
                multiple={multiple}
                disabled={disabled}
                capture={capture}
                aria-describedby={describedBy}
                onChange={event => {
                    handleFiles(event.currentTarget.files ?? []);
                    // Otherwise choosing the same file again, after removing it, fires no change.
                    event.currentTarget.value = '';
                }}
            />
            {children}
        </label>
    );
}

/** Icon of a dropzone, in a circle that highlights while a file is dragged over; an upload icon by default. */
export function FileDropzoneIcon({ className, children, ...props }: ComponentProps<'span'>) {
    return (
        <span
            data-slot="file-dropzone-icon"
            aria-hidden
            className={cn(
                'flex size-10 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground transition-colors group-data-dragging/dropzone:bg-primary group-data-dragging/dropzone:text-primary-foreground [&_svg]:size-5',
                className
            )}
            {...props}
        >
            {children ?? <CloudUploadIcon />}
        </span>
    );
}

/** Main text of a dropzone, typically the action: “Drop files or browse”. */
export function FileDropzoneTitle({ className, ...props }: ComponentProps<'span'>) {
    return <span data-slot="file-dropzone-title" className={cn('block font-medium', className)} {...props} />;
}

/** Secondary text of a dropzone: accepted types, maximum size. */
export function FileDropzoneDescription({ className, ...props }: ComponentProps<'span'>) {
    return <span data-slot="file-dropzone-description" className={cn('block text-xs text-muted-foreground', className)} {...props} />;
}

/** List of chosen or uploaded files. */
export function FileUploadList({ className, ...props }: ComponentProps<'ul'>) {
    return <ul data-slot="file-upload-list" className={cn('grid gap-2', className)} {...props} />;
}

function iconOf(type: string) {
    if (type.startsWith('image/')) return FileImageIcon;
    if (type.startsWith('video/')) return FileVideoIcon;
    if (type.startsWith('audio/')) return FileAudioIcon;
    if (type.startsWith('text/') || type === 'application/pdf') return FileTextIcon;
    if (/zip|tar|rar|7z|compressed/.test(type)) return FileArchiveIcon;
    return FileIcon;
}

/** Thumbnail of an image file, or an icon matching the file type. */
export function FilePreview({ file, className, ...props }: { file: File } & ComponentProps<'span'>) {
    const [url, setUrl] = useState<string>();
    const isImage = file.type.startsWith('image/');
    useEffect(() => {
        if (!isImage) return;
        const objectUrl = URL.createObjectURL(file);
        setUrl(objectUrl);
        return () => {
            URL.revokeObjectURL(objectUrl);
            setUrl(undefined);
        };
    }, [file, isImage]);
    // A file named .png may not decode: fall back to the icon rather than the browser's broken image.
    const [broken, setBroken] = useState<string>();
    const Icon = iconOf(file.type);
    return (
        <span
            data-slot="file-preview"
            aria-hidden
            className={cn('flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted text-muted-foreground [&_svg]:size-5', className)}
            {...props}
        >
            {url && url !== broken ? <img src={url} alt="" className="size-full object-cover" onError={() => setBroken(url)} /> : <Icon />}
        </span>
    );
}

/** Upload progress, from 0 to 1; indeterminate while `value` is undefined. Give it an accessible name. */
export function FileProgress({ value, className, ...props }: { value?: number } & ComponentProps<'div'>) {
    const percent = value === undefined ? undefined : Math.round(Math.min(Math.max(value, 0), 1) * 100);
    return (
        <div
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
            data-slot="file-progress"
            data-indeterminate={percent === undefined || undefined}
            className={cn('h-1.5 w-full overflow-hidden rounded-full bg-muted', className)}
            {...props}
        >
            <div
                className="h-full rounded-full bg-primary transition-[width] duration-300 in-data-indeterminate:w-full in-data-indeterminate:animate-pulse in-data-indeterminate:bg-primary/40"
                style={percent === undefined ? undefined : { width: `${percent}%` }}
            />
        </div>
    );
}

const statusVariants = {
    queued: 'bg-card ring-foreground/10',
    uploading: 'bg-card ring-foreground/10',
    done: 'bg-card ring-foreground/10',
    error: 'bg-danger-soft ring-destructive/30',
    canceled: 'bg-card opacity-70 ring-foreground/10'
} satisfies Record<UploadStatus, string>;

const fileUploadItemVariants = cva('group/file flex items-center gap-3 rounded-xl p-2.5 text-sm text-card-foreground ring-1 transition-colors', {
    variants: { status: statusVariants },
    defaultVariants: { status: 'done' }
});

type FileUploadItemProps = Omit<ComponentProps<'li'>, 'children'> & {
    file: File;
    status?: UploadStatus;
    /** From 0 to 1, shown while `uploading`. */
    progress?: number;
    /** Status or error message, announced to screen readers when it changes. */
    description?: ReactNode;
    /** Buttons for the file (cancel, retry, remove), each with an accessible name. */
    actions?: ReactNode;
    /** Replaces the formatted size, for an app that words it its own way (binary units, for instance). */
    sizeLabel?: ReactNode;
    /** Language of the file size; the browser's by default. */
    locale?: Intl.LocalesArgument;
};

/** A file in a `FileUploadList`: preview, name, size, upload progress, message and actions. */
export function FileUploadItem({ file, status, progress, description, actions, sizeLabel, locale, className, ...props }: FileUploadItemProps) {
    const nameId = useId();
    return (
        <li data-slot="file-upload-item" data-status={status} className={cn(fileUploadItemVariants({ status }), className)} {...props}>
            <FilePreview file={file} />
            <div className="grid min-w-0 flex-1 gap-1">
                <div className="flex min-w-0 items-center gap-2">
                    <span id={nameId} data-slot="file-upload-item-name" className="truncate font-medium" title={file.name}>
                        {file.name}
                    </span>
                    {status === 'done' && <CircleCheckIcon aria-hidden className="size-4 shrink-0 text-success" />}
                    {status === 'error' && <CircleAlertIcon aria-hidden className="size-4 shrink-0 text-destructive" />}
                    <span data-slot="file-upload-item-size" className="ml-auto shrink-0 text-xs text-muted-foreground tabular-nums">
                        {sizeLabel ?? formatFileSize(file.size, locale)}
                    </span>
                </div>
                {status === 'uploading' && <FileProgress value={progress} aria-labelledby={nameId} />}
                <p data-slot="file-upload-item-description" aria-live="polite" className="text-xs text-muted-foreground empty:hidden group-data-[status=error]/file:text-destructive">
                    {description}
                </p>
            </div>
            {actions ? (
                <div data-slot="file-upload-item-actions" className="flex shrink-0 items-center gap-1">
                    {actions}
                </div>
            ) : null}
        </li>
    );
}

const fileChipVariants = cva(
    'group/file-chip relative inline-flex max-w-60 min-w-0 items-center gap-2 overflow-hidden rounded-xl py-1.5 pr-1.5 pl-2 text-left text-sm text-card-foreground ring-1 transition-colors',
    {
        variants: { status: statusVariants },
        defaultVariants: { status: 'done' }
    }
);

type FileChipProps = Omit<useRender.ComponentProps<'div'>, 'children'> & {
    name: string;
    /** MIME type, which picks the icon. */
    type?: string;
    /** Bytes. */
    size?: number;
    status?: UploadStatus;
    /** From 0 to 1, shown while `uploading`. */
    progress?: number;
    /** Replaces the type icon, typically `<FilePreview file={file} />` while the file is still in the browser. */
    preview?: ReactNode;
    /** Buttons for the file (remove, open, retry), each with an accessible name. */
    actions?: ReactNode;
    /** Replaces the formatted size, for an app that words it its own way (binary units, for instance). */
    sizeLabel?: ReactNode;
    /** Language of the file size; the browser's by default. */
    locale?: Intl.LocalesArgument;
};

/** A file as a compact tile, known by its name, type and size alone: an attachment being written or already sent. `render={<li />}` in a list. */
export function FileChip({ name, type = '', size, status, progress, preview, actions, sizeLabel, locale, className, render, ...props }: FileChipProps) {
    const nameId = useId();
    const Icon = iconOf(type);
    const sizeText = sizeLabel ?? (size === undefined ? null : formatFileSize(size, locale));
    return useRender({
        defaultTagName: 'div',
        render,
        props: mergeProps<'div'>(
            {
                className: cn(fileChipVariants({ status }), className),
                children: (
                    <>
                        {preview ?? (
                            <span data-slot="file-chip-icon" aria-hidden className="flex shrink-0 text-muted-foreground [&_svg]:size-4">
                                <Icon />
                            </span>
                        )}
                        <span className="grid min-w-0 flex-1">
                            <span id={nameId} data-slot="file-chip-name" className="truncate font-medium" title={name}>
                                {name}
                            </span>
                            {sizeText != null && (
                                <span data-slot="file-chip-size" className="text-xs text-muted-foreground tabular-nums">
                                    {sizeText}
                                </span>
                            )}
                        </span>
                        {status === 'done' && <CircleCheckIcon aria-hidden className="size-4 shrink-0 text-success" />}
                        {status === 'error' && <CircleAlertIcon aria-hidden className="size-4 shrink-0 text-destructive" />}
                        {actions ? (
                            <span data-slot="file-chip-actions" className="flex shrink-0 items-center">
                                {actions}
                            </span>
                        ) : null}
                        {status === 'uploading' && <FileProgress value={progress} aria-labelledby={nameId} className="absolute inset-x-0 bottom-0 h-0.5 rounded-none" />}
                    </>
                )
            },
            props
        ),
        state: { slot: 'file-chip', status }
    });
}
