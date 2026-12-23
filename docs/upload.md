# File upload: `core-ui/upload`

File validation, an upload queue and a request with progress. It displays nothing: `core-ui/FileUpload` provides the drop zone and the file list.

## Queue and send files

`useFileUploads` sends files as soon as they are added, a few at a time. Your app supplies the `upload` function; `sendFile` covers the usual case:

```tsx
import { FileDropzone, FileDropzoneTitle, FileUploadItem, FileUploadList } from 'core-ui/FileUpload';
import { Button } from 'core-ui/primitives/button';
import { SendFileError, sendFile, type UploadOptions, useFileUploads } from 'core-ui/upload';

async function uploadDocument(file: File, options: UploadOptions) {
    const response = await sendFile(file, { url: '/api/documents', ...options });
    return response.text();
}

function messageOf(error: unknown) {
    return error instanceof SendFileError && error.response.status === 413 ? 'This file is too large.' : 'The upload failed.';
}

export function Documents() {
    const uploads = useFileUploads({ upload: uploadDocument, concurrency: 2 });
    return (
        <>
            <FileDropzone multiple accept="image/*,.pdf" maxSize={10_000_000} onFilesAccepted={uploads.add}>
                <FileDropzoneTitle>Drop files here</FileDropzoneTitle>
            </FileDropzone>
            <FileUploadList>
                {uploads.items.map(item => (
                    <FileUploadItem
                        key={item.id}
                        file={item.file}
                        status={item.status}
                        progress={item.progress}
                        description={item.status === 'error' ? messageOf(item.error) : undefined}
                        actions={
                            <>
                                {item.status === 'error' && <Button onClick={() => uploads.retry(item.id)}>Retry</Button>}
                                <Button variant="ghost" onClick={() => uploads.remove(item.id)}>
                                    Remove
                                </Button>
                            </>
                        }
                    />
                ))}
            </FileUploadList>
        </>
    );
}
```

- An item's `status` is `queued`, `uploading`, `done`, `error` or `canceled`. `result` holds what `upload` resolved with, `error` what it rejected with.
- `cancel(id)` stops a file and keeps it in the list, `retry(id)` sends a failed or canceled file again, `remove(id)` stops it and takes it off the list, `clear()` does so for all of them.
- `concurrency` is 3 by default and is read once, when the component mounts.
- Leaving the screen aborts the uploads in progress. Call the hook higher in the tree to keep them running.
- With your own `upload` function, pass `signal` to the request, report `onProgress` from 0 to 1, and reject on failure.

## `sendFile`

Like `fetch` for one file, with progress. Unlike `fetch`, it rejects on an HTTP error, with a `SendFileError` whose `response` holds the status and the body.

By default it sends a `POST` form with the file in the `file` field. `fieldName`, `fields`, `headers`, `method` and `withCredentials` change that. With `fieldName: null` the file itself is the body, as a pre-signed URL expects:

```ts
import { sendFile, type UploadOptions } from 'core-ui/upload';

export function uploadToStorage(file: File, presignedUrl: string, options: UploadOptions) {
    return sendFile(file, {
        url: presignedUrl,
        method: 'PUT',
        fieldName: null,
        headers: { 'Content-Type': file.type },
        ...options,
    });
}
```

## Validate files

`FileDropzone` already validates what it receives and reports the refused files to `onFilesRejected`. For files from elsewhere, such as a paste:

```ts
import { formatFileSize, validateFiles } from 'core-ui/upload';

const MAX_SIZE = 10_000_000;

export function checkPastedFiles(event: ClipboardEvent) {
    const { accepted, rejected } = validateFiles(event.clipboardData?.files ?? [], { accept: 'image/*', maxSize: MAX_SIZE, maxFiles: 5 });
    const messages = rejected.map(({ file, reason }) =>
        reason === 'size' ? `${file.name} is larger than ${formatFileSize(MAX_SIZE, 'en')}` : `${file.name} is not accepted`
    );
    return { accepted, messages };
}
```

`reason` is `type`, `size` or `count`; `FileDropzone` adds `directory` for a dropped folder. `matchesAccept(file, accept)` checks the type alone.

These checks help the user, they don't protect the server: the API must validate the files it receives.
