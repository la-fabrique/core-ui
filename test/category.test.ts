import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, test } from 'node:test';
import { CATEGORY_COUNT, categoryClasses } from '../src/category/category.ts';

const THEME = readFileSync(new URL('../src/theme.css', import.meta.url), 'utf8');

function variablesOf(selector: string) {
    const block = THEME.slice(THEME.indexOf(`\n${selector} {`));
    const body = block.slice(0, block.indexOf('\n}'));
    return new Map(Array.from(body.matchAll(/--([\w-]+): (#[0-9a-f]{6});/g), ([, name = '', value = '']) => [name, value]));
}

function luminance(hex: string) {
    const [red = 0, green = 0, blue = 0] = [1, 3, 5]
        .map((start) => Number.parseInt(hex.slice(start, start + 2), 16) / 255)
        .map((channel) => (channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4));
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function contrast(first: string, second: string) {
    const [light = 0, dark = 0] = [luminance(first), luminance(second)].toSorted((a, b) => b - a);
    return (light + 0.05) / (dark + 0.05);
}

describe('categoryClasses', () => {
    test('pairs each index with its own color', () => {
        assert.deepEqual(categoryClasses(0), { text: 'text-category-1', surface: 'bg-category-1-soft text-category-1' });
        assert.equal(new Set(Array.from({ length: CATEGORY_COUNT }, (_, index) => categoryClasses(index).surface)).size, CATEGORY_COUNT);
    });

    test('wraps past the palette instead of failing', () => {
        assert.equal(categoryClasses(CATEGORY_COUNT), categoryClasses(0));
        assert.equal(categoryClasses(-1), categoryClasses(CATEGORY_COUNT - 1));
        assert.equal(categoryClasses(1.9), categoryClasses(1));
        assert.equal(categoryClasses(Number.NaN), categoryClasses(0));
    });
});

describe('categorical palette of theme.css', () => {
    for (const selector of [':root', '.dark']) {
        test(`${selector}: every text reaches 4.5:1 on its surface, the background and a card`, () => {
            const variables = variablesOf(selector);
            for (let position = 1; position <= CATEGORY_COUNT; position++) {
                const text = variables.get(`category-${position}`);
                assert.ok(text, `--category-${position} is missing`);
                for (const surface of [`category-${position}-soft`, 'background', 'card']) {
                    const value = variables.get(surface);
                    assert.ok(value, `--${surface} is missing`);
                    assert.ok(contrast(text, value) >= 4.5, `--category-${position} on --${surface}: ${contrast(text, value).toFixed(2)}`);
                }
            }
        });
    }
});
