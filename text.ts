// The one way a text is cut to a length.

/** `text`'s first `max` characters, never ending in half of one (an emoji's first unit). */
export function cut(text: string, max: number): string {
	return text.slice(0, max).replace(/[\uD800-\uDBFF]$/, "");
}
