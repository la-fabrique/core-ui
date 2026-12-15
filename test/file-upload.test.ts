import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { formatFileSize, matchesAccept, validateFiles } from '../src/upload/file-upload.ts';

const file = (name: string, type = '', size = 1) => new File([new Uint8Array(size)], name, { type });

// Intl separates the number and the unit with a no-break space in some languages.
const plain = (text: string) => text.replace(/[  ]/g, ' ');

describe('matchesAccept', () => {
    test('accepts everything without rules', () => {
        assert.equal(matchesAccept(file('a.exe')), true);
        assert.equal(matchesAccept(file('a.exe'), ' , '), true);
    });

    test('matches extensions without regard to case', () => {
        assert.equal(matchesAccept(file('REPORT.PDF'), '.pdf'), true);
        assert.equal(matchesAccept(file('report.pdf.exe'), '.pdf'), false);
    });

    test('trusts the extension when the browser reports no type', () => {
        assert.equal(matchesAccept(file('notes.md'), 'text/markdown'), true);
        assert.equal(matchesAccept(file('photo.heic'), 'image/*'), true);
    });

    test('matches MIME types and wildcards', () => {
        assert.equal(matchesAccept(file('scan', 'image/png'), 'image/*'), true);
        assert.equal(matchesAccept(file('scan', 'image/png'), 'application/pdf, image/png'), true);
        assert.equal(matchesAccept(file('clip.mp4', 'video/mp4'), 'image/*'), false);
    });

    test('accepts everything with a catch-all rule', () => {
        assert.equal(matchesAccept(file('report.pdf', 'application/pdf'), '*/*'), true);
        assert.equal(matchesAccept(file('notes'), 'image/png, *'), true);
    });
});

describe('validateFiles', () => {
    test('rejects by type, then size, then count', () => {
        const files = [file('a.png', 'image/png', 5), file('b.pdf', 'application/pdf'), file('c.png', 'image/png', 50), file('d.png', 'image/png'), file('e.png', 'image/png')];
        const { accepted, rejected } = validateFiles(files, { accept: 'image/*', maxSize: 10, maxFiles: 2 });
        assert.deepEqual(
            accepted.map(item => item.name),
            ['a.png', 'd.png']
        );
        assert.deepEqual(
            rejected.map(({ file: item, reason }) => [item.name, reason]),
            [
                ['b.pdf', 'type'],
                ['c.png', 'size'],
                ['e.png', 'count']
            ]
        );
    });
});

describe('formatFileSize', () => {
    test('uses decimal units by default', () => {
        assert.equal(plain(formatFileSize(0, 'en')), '0B');
        assert.equal(plain(formatFileSize(999, 'en')), '999B');
        assert.equal(plain(formatFileSize(1000, 'en')), '1 kB');
        assert.equal(plain(formatFileSize(1_500_000, 'en')), '1.5 MB');
    });

    test('uses binary units on request', () => {
        assert.equal(plain(formatFileSize(20 * 1024 * 1024, 'en', { base: 1024 })), '20 MB');
        assert.equal(plain(formatFileSize(1024, 'en', { base: 1024 })), '1 kB');
    });

    test('speaks the reader language', () => {
        assert.equal(plain(formatFileSize(1_500_000, 'fr')), '1,5 Mo');
    });

    test('stops at the largest unit', () => {
        assert.equal(plain(formatFileSize(5e15, 'en')), '5,000 TB');
    });
});
