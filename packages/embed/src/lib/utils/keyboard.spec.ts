import { describe, expect, it } from 'vitest';
import { isCloseSelectionShortcut } from './keyboard';

// Runs in the node project, so build plain event-shaped objects.
function keydown(init: Partial<KeyboardEvent>): KeyboardEvent {
	return {
		key: '',
		defaultPrevented: false,
		metaKey: false,
		ctrlKey: false,
		altKey: false,
		shiftKey: false,
		...init
	} as KeyboardEvent;
}

describe('isCloseSelectionShortcut', () => {
	it('matches a plain Escape', () => {
		expect(isCloseSelectionShortcut(keydown({ key: 'Escape' }))).toBe(true);
	});

	it('ignores an Escape another handler already consumed', () => {
		expect(isCloseSelectionShortcut(keydown({ key: 'Escape', defaultPrevented: true }))).toBe(
			false
		);
	});

	it('ignores Escape with modifiers and other keys', () => {
		expect(isCloseSelectionShortcut(keydown({ key: 'Escape', metaKey: true }))).toBe(false);
		expect(isCloseSelectionShortcut(keydown({ key: 'Escape', shiftKey: true }))).toBe(false);
		expect(isCloseSelectionShortcut(keydown({ key: 'Enter' }))).toBe(false);
	});
});
