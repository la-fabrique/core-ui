import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';

export type FileRejectionReason = 'type' | 'size' | 'count' | 'directory';

export type FileRejection = { file: File; reason: FileRejectionReason };

export type FileRules = {
    /** Same syntax as the `accept` attribute: extensions (`.pdf`), MIME types (`application/pdf`) and wildcards (`image/*`). */
    accept?: string;
    /** Bytes. */
    maxSize?: number;
    /** Files still allowed: the files beyond it are rejected with `count`. */
    maxFiles?: number;
};

// The type a browser reports comes from the operating system: empty for a Markdown or HEIC file, `application/vnd.ms-excel`
// for a CSV on Windows with Excel. The file picker filters by extension, so the extension is trusted as much as the type.
const TYPE_BY_EXTENSION: Record<string, string | undefined> = {
    avif: 'image/avif',
    csv: 'text/csv',
    doc: 'application/msword',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    gif: 'image/gif',
    heic: 'image/heic',
    heif: 'image/heif',
    htm: 'text/html',
    html: 'text/html',
    jpeg: 'image/jpeg',
    jpg: 'image/jpeg',
    json: 'application/json',
    m4a: 'audio/mp4',
    md: 'text/markdown',
    mov: 'video/quicktime',
    mp3: 'audio/mpeg',
    mp4: 'video/mp4',
    ogg: 'audio/ogg',
    pdf: 'application/pdf',
    png: 'image/png',
    ppt: 'application/vnd.ms-powerpoint',
    pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    svg: 'image/svg+xml',
    txt: 'text/plain',
    wav: 'audio/wav',
    webm: 'video/webm',
    webp: 'image/webp',
    xls: 'application/vnd.ms-excel',
    xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    xml: 'application/xml',
    yaml: 'application/yaml',
    yml: 'application/yaml',
    zip: 'application/zip'
};

/** Whether a file satisfies an `accept` list; dropped files bypass the browser's own check, so it has to be repeated. */
export function matchesAccept(file: File, accept?: string) {
    const rules = (accept ?? '')
        .split(',')
        .map(rule => rule.trim().toLowerCase())
        .filter(Boolean);
    if (rules.length === 0 || rules.some(rule => rule === '*' || rule === '*/*')) return true;
    const name = file.name.toLowerCase();
    const extension = name.includes('.') ? name.slice(name.lastIndexOf('.') + 1) : '';
    const types = [file.type.toLowerCase(), TYPE_BY_EXTENSION[extension] ?? ''];
    return rules.some(rule => {
        if (rule.startsWith('.')) return name.endsWith(rule);
        if (rule.endsWith('/*')) return types.some(type => type.startsWith(rule.slice(0, -1)));
        return types.includes(rule);
    });
}

/** Splits the chosen files between those to upload and those to explain to the user, before anything is sent. */
export function validateFiles(files: Iterable<File>, { accept, maxSize, maxFiles = Infinity }: FileRules) {
    const accepted: File[] = [];
    const rejected: FileRejection[] = [];
    for (const file of files) {
        if (!matchesAccept(file, accept)) rejected.push({ file, reason: 'type' });
        else if (maxSize !== undefined && file.size > maxSize) rejected.push({ file, reason: 'size' });
        else if (accepted.length >= maxFiles) rejected.push({ file, reason: 'count' });
        else accepted.push(file);
    }
    return { accepted, rejected };
}

const SIZE_UNITS = ['byte', 'kilobyte', 'megabyte', 'gigabyte', 'terabyte'] as const;

/**
 * File size in the reader's language: `1.5 MB`, `1,5 Mo`. Decimal units by default, like the operating systems show them;
 * `base: 1024` for an app that states its limits in binary units (`20 * 1024 * 1024` bytes shown as `20 MB`).
 */
export function formatFileSize(bytes: number, locale?: Intl.LocalesArgument, { base = 1000 }: { base?: 1000 | 1024 } = {}) {
    // log10 and log2 are exact on powers of 10 and 2, where a ratio of natural logs can fall just short of the integer.
    const magnitude = base === 1024 ? Math.log2(bytes) / 10 : Math.log10(bytes) / 3;
    const exponent = bytes > 0 ? Math.min(Math.floor(magnitude), SIZE_UNITS.length - 1) : 0;
    return new Intl.NumberFormat(locale, {
        style: 'unit',
        unit: SIZE_UNITS[exponent],
        // `short` spells bytes out in English (“999 byte”); `narrow` gives “999B”, “999 o”.
        unitDisplay: exponent === 0 ? 'narrow' : 'short',
        maximumFractionDigits: exponent === 0 ? 0 : 1
    }).format(bytes / base ** exponent);
}

export type UploadStatus = 'queued' | 'uploading' | 'done' | 'error' | 'canceled';

export type UploadItem<T = unknown> = {
    id: string;
    file: File;
    status: UploadStatus;
    /** From 0 to 1; undefined while the size sent is unknown. */
    progress?: number;
    /** What `upload` resolved with, once `done`. */
    result?: T;
    /** What `upload` rejected with, once in `error`. */
    error?: unknown;
};

export type UploadOptions = {
    /** Aborted when the user cancels or removes the file, or when the component unmounts. */
    signal: AbortSignal;
    /** From 0 to 1. */
    onProgress: (progress: number) => void;
};

/** Sends one file; rejects to put it in `error`. Supplied by the web-app, which owns the URL and the API. */
export type Upload<T> = (file: File, options: UploadOptions) => Promise<T>;

function createUploadQueue<T>(upload: Upload<T>, concurrency: number) {
    let items: UploadItem<T>[] = [];
    const controllers = new Map<string, AbortController>();
    const listeners = new Set<() => void>();
    // Not `crypto.randomUUID`, which only exists on HTTPS and localhost; an id only has to be unique within its queue.
    let lastId = 0;

    function set(next: UploadItem<T>[]) {
        items = next;
        for (const listener of listeners) listener();
    }

    function patch(id: string, change: Partial<UploadItem<T>>) {
        set(items.map(item => (item.id === id ? { ...item, ...change } : item)));
    }

    function settle(id: string, controller: AbortController, change: Partial<UploadItem<T>>) {
        // A cancelled or retried upload may still settle: only the latest attempt may write its outcome.
        if (controllers.get(id) !== controller) return;
        controllers.delete(id);
        patch(id, change);
        pump();
    }

    function start(item: UploadItem<T>) {
        const controller = new AbortController();
        controllers.set(item.id, controller);
        patch(item.id, { status: 'uploading', progress: undefined, error: undefined });
        const onProgress = (progress: number) => {
            if (controllers.get(item.id) === controller) patch(item.id, { progress });
        };
        // Called at once, so that it never starts with a signal already aborted; inside a promise, so that an `upload`
        // throwing synchronously fails the file instead of holding its slot forever.
        new Promise<T>(resolve => resolve(upload(item.file, { signal: controller.signal, onProgress })))
            .then(
                result => settle(item.id, controller, { status: 'done', progress: 1, result }),
                (error: unknown) => settle(item.id, controller, { status: 'error', error })
            );
    }

    function pump() {
        let free = concurrency - controllers.size;
        for (const item of items) {
            if (free <= 0) break;
            if (item.status === 'queued') {
                start(item);
                free--;
            }
        }
    }

    function stop(id: string) {
        controllers.get(id)?.abort();
        controllers.delete(id);
    }

    return {
        subscribe(listener: () => void) {
            listeners.add(listener);
            return () => listeners.delete(listener);
        },
        getSnapshot: () => items,
        add(files: Iterable<File>) {
            const added = Array.from(files, (file): UploadItem<T> => ({ id: `upload-${++lastId}`, file, status: 'queued' }));
            set([...items, ...added]);
            pump();
            return added;
        },
        cancel(id: string) {
            const item = items.find(candidate => candidate.id === id);
            if (item?.status !== 'queued' && item?.status !== 'uploading') return;
            stop(id);
            patch(id, { status: 'canceled', progress: undefined });
            pump();
        },
        retry(id: string) {
            const item = items.find(candidate => candidate.id === id);
            if (item?.status !== 'error' && item?.status !== 'canceled') return;
            patch(id, { status: 'queued', progress: undefined, error: undefined });
            pump();
        },
        remove(id: string) {
            stop(id);
            set(items.filter(item => item.id !== id));
            pump();
        },
        clear() {
            for (const id of controllers.keys()) stop(id);
            set([]);
        },
        abortAll() {
            for (const id of controllers.keys()) stop(id);
            set(items.map(item => (item.status === 'uploading' || item.status === 'queued' ? { ...item, status: 'canceled', progress: undefined } : item)));
        }
    };
}

export type FileUploadsOptions<T> = {
    upload: Upload<T>;
    /** Files sent at the same time; the others wait their turn. */
    concurrency?: number;
};

/** Upload queue: files start as soon as they are added, a few at a time, and can be cancelled, retried or removed. */
export function useFileUploads<T = unknown>({ upload, concurrency = 3 }: FileUploadsOptions<T>) {
    // The queue lives as long as the component; it always calls the latest `upload`, which may be an inline function.
    const latestUpload = useRef(upload);
    useLayoutEffect(() => {
        latestUpload.current = upload;
    });
    const [queue] = useState(() => createUploadQueue<T>((file, options) => latestUpload.current(file, options), concurrency));
    useEffect(() => () => queue.abortAll(), [queue]);
    const items = useSyncExternalStore(queue.subscribe, queue.getSnapshot, queue.getSnapshot);
    return { items, add: queue.add, cancel: queue.cancel, retry: queue.retry, remove: queue.remove, clear: queue.clear };
}

export type SendFileOptions = UploadOptions & {
    url: string | URL;
    method?: 'POST' | 'PUT' | 'PATCH';
    /** Form field holding the file. Set to `null` to send the raw file as the body, for instance to a pre-signed URL. */
    fieldName?: string | null;
    /** Other form fields sent with the file. */
    fields?: Record<string, string>;
    headers?: HeadersInit;
    withCredentials?: boolean;
};

const NULL_BODY_STATUSES = new Set([204, 205, 304]);

/** What `sendFile` rejects with when the server refuses the file; `response` holds its status and its explanation. */
export class SendFileError extends Error {
    readonly response: Response;

    constructor(response: Response) {
        super(`The server answered ${response.status} to the file`);
        this.name = 'SendFileError';
        this.response = response;
    }
}

/**
 * `fetch` for one file, with upload progress, which `fetch` cannot report. Unlike `fetch`, rejects on an HTTP error, with a
 * `SendFileError`: as the `upload` of a queue, a refused file must end in `error`, not `done`.
 */
export function sendFile(file: File, { url, method = 'POST', fieldName = 'file', fields, headers, withCredentials = false, signal, onProgress }: SendFileOptions) {
    return new Promise<Response>((resolve, reject) => {
        if (signal.aborted) {
            reject(signal.reason);
            return;
        }
        const request = new XMLHttpRequest();
        request.open(method, url);
        request.withCredentials = withCredentials;
        request.responseType = 'blob';
        new Headers(headers).forEach((value, name) => request.setRequestHeader(name, value));

        const abort = () => request.abort();
        signal.addEventListener('abort', abort, { once: true });
        const done = () => signal.removeEventListener('abort', abort);

        request.upload.addEventListener('progress', event => {
            if (event.lengthComputable) onProgress(event.loaded / event.total);
        });
        request.addEventListener('load', () => {
            done();
            // Status 0 is a blocked request (CORS, mixed content) that `Response` refuses to represent.
            if (request.status === 0) {
                reject(new TypeError('Network error while sending the file'));
                return;
            }
            // `Response` and `Headers` throw on a status or a header they refuse: without the catch, the promise would never settle.
            try {
                const responseHeaders = new Headers();
                for (const line of request.getAllResponseHeaders().trim().split(/[\r\n]+/)) {
                    const separator = line.indexOf(':');
                    if (separator > 0) responseHeaders.append(line.slice(0, separator).trim(), line.slice(separator + 1).trim());
                }
                const body: Blob | null = NULL_BODY_STATUSES.has(request.status) ? null : request.response;
                const response = new Response(body, { status: request.status, statusText: request.statusText, headers: responseHeaders });
                if (response.ok) resolve(response);
                else reject(new SendFileError(response));
            } catch (error) {
                reject(error);
            }
        });
        request.addEventListener('error', () => {
            done();
            reject(new TypeError('Network error while sending the file'));
        });
        request.addEventListener('abort', () => {
            done();
            reject(signal.reason);
        });

        if (fieldName === null) {
            request.send(file);
            return;
        }
        const form = new FormData();
        for (const [name, value] of Object.entries(fields ?? {})) form.append(name, value);
        form.append(fieldName, file);
        request.send(form);
    });
}
