// A passage of an answer, by its text: read from the selection, and found again to scroll to it. The text is compared
// without white space, since a selection's line breaks aren't in the DOM's text. The transcript has no call for a place
// inside a message, so this reads its marks (`data-transcript`, `data-scroll-anchor`, …). Where a mark is missing, a
// bookmark still goes to its message: that link is the transcript's own.

import type { SessionId } from "@earendil-works/pi-roam/v1";
import type { ConversationKey } from "@earendil-works/pi-roam/v1/harness";
import type { EntryRecord } from "@earendil-works/pi-roam/v1/web";
import { type Bookmark, LABEL_MAX, PASSAGE_MAX, type Passage } from "./bookmarks.ts";
import { cut } from "./text.ts";

/** The committed message an element of a transcript is in. */
export type Place = {
	readonly session: SessionId;
	readonly conversation: ConversationKey;
	readonly entry: EntryRecord["id"];
};

/** Where `element` is, or `undefined` outside a session's transcript or in a message not committed yet. */
export function placeOf(element: Element): Place | undefined {
	const session = element.closest<HTMLElement>("[data-coding-session], [data-transcript-session]")?.dataset;
	const conversation = element.closest<HTMLElement>("[data-transcript]")?.dataset.transcript;
	const anchor = element.closest<HTMLElement>("[data-scroll-anchor]")?.dataset.scrollAnchor;
	const entry = Number(/^entry:([1-9]\d*)$/.exec(anchor ?? "")?.[1]);
	const id = session?.codingSession ?? session?.transcriptSession;
	if (id === undefined || conversation === undefined || !Number.isSafeInteger(entry)) return undefined;
	// The transcript wrote these marks from the ids themselves.
	return {
		session: id as SessionId,
		conversation: conversation as ConversationKey,
		entry: entry as EntryRecord["id"],
	};
}

/** The text of the answer `element` is in. */
const bodyOf = (element: Element): Element | null | undefined =>
	element.closest("[data-transcript-answer]")?.querySelector("[data-transcript-markdown]");

/** What is selected in the answer `element` is in: the passage and its words as a label; `undefined` for nothing. */
export function selectedPassage(element: Element): { readonly passage: Passage; readonly label: string } | undefined {
	const body = bodyOf(element);
	const selection = element.ownerDocument.getSelection();
	if (!body || selection === null || selection.rangeCount === 0 || selection.isCollapsed) return undefined;
	const range = selection.getRangeAt(0);
	if (!body.contains(range.commonAncestorContainer)) return undefined;
	const passage = passageOf(body, range);
	const label = cut(selection.toString().replace(/\s+/g, " ").trim(), LABEL_MAX);
	return passage === undefined ? undefined : { passage, label };
}

/** The characters of `body`'s text that aren't white space, each with where it is. */
function charactersOf(body: Element): { readonly text: string; readonly at: readonly (readonly [Text, number])[] } {
	let text = "";
	const at: [Text, number][] = [];
	const nodes = body.ownerDocument.createTreeWalker(body, 4 /* NodeFilter.SHOW_TEXT */);
	for (let node = nodes.nextNode() as Text | null; node !== null; node = nodes.nextNode() as Text | null) {
		for (let offset = 0; offset < node.data.length; offset++) {
			const character = node.data[offset]!;
			if (/\s/.test(character)) continue;
			text += character;
			at.push([node, offset]);
		}
	}
	return { text, at };
}

/** The passage `range` covers in `body`, its text cut to `PASSAGE_MAX`; `undefined` for white space alone. */
export function passageOf(body: Element, range: Range): Passage | undefined {
	const { text, at } = charactersOf(body);
	// A character is in the range from its start (-1: before the range, 1: after it; a range's end is not in it).
	const start = at.findIndex(([node, offset]) => range.comparePoint(node, offset) === 0);
	if (start === -1) return undefined;
	let end = start;
	while (end < at.length && end - start < PASSAGE_MAX) {
		const [node, offset] = at[end]!;
		if (range.comparePoint(node, offset + 1) !== 0) break;
		end++;
	}
	const words = cut(text.slice(start, end), PASSAGE_MAX);
	return words === "" ? undefined : { text: words, start };
}

/** Where `passage` is in `body` now: of the places with its text, the one nearest to where it was. */
export function rangeOf(body: Element, passage: Passage): Range | undefined {
	const { text, at } = charactersOf(body);
	let best = -1;
	for (let found = text.indexOf(passage.text); found !== -1; found = text.indexOf(passage.text, found + 1))
		if (best === -1 || Math.abs(found - passage.start) < Math.abs(best - passage.start)) best = found;
	if (best === -1) return undefined;
	const [first, from] = at[best]!;
	const [last, to] = at[best + passage.text.length - 1]!;
	const range = body.ownerDocument.createRange();
	range.setStart(first, from);
	range.setEnd(last, to + 1);
	return range;
}

/** The highlight's name, which `outline.module.css` styles. */
const HIGHLIGHT = "anarcher-session-outline";
/** How long a passage stays highlighted, and how long its message may take to load. */
const SHOWN_MS = 2500;
const WAIT_MS = 10_000;
/** The transcript marks the row it goes to; past this, a row found without the mark is taken as placed. */
const UNMARKED_MS = 1500;
/** Frames the row stands still before the scroll to the passage: the transcript has let go of it. */
const STILL_FRAMES = 6;

/** Ends the scroll under way, if any: one at a time on the page. */
let end = (): void => {};

/**
 * After a press on `bookmark`'s link: once the transcript has gone to its message, scrolls on to its passage and
 * highlights it. Goes on with the pane gone (a phone shows one at a time); the reader's own scroll ends it.
 */
export function goToPassage({ session, conversation, entry, passage }: Bookmark): void {
	end();
	if (passage === undefined) return;
	const started = performance.now();
	let frame = 0;
	let timer: ReturnType<typeof setTimeout> | undefined;
	let last: number | undefined;
	let still = 0;
	const stop = () => {
		cancelAnimationFrame(frame);
		clearTimeout(timer);
		removeEventListener("wheel", stop);
		removeEventListener("touchmove", stop);
		if (typeof CSS !== "undefined" && "highlights" in CSS) CSS.highlights.delete(HIGHLIGHT);
	};
	const step = () => {
		const waited = performance.now() - started;
		if (waited > WAIT_MS) return stop();
		frame = requestAnimationFrame(step);
		const row = [
			...document.querySelectorAll<HTMLElement>(
				`[data-coding-session="${CSS.escape(session)}"] [data-transcript="${CSS.escape(conversation)}"] [data-scroll-anchor="entry:${entry}"]`,
			),
		].find((each) => each.getClientRects().length > 0);
		const scroller = row?.closest<HTMLElement>("[data-transcript-scroller]");
		if (!row || !scroller) return;
		const top = row.getBoundingClientRect().top;
		still = top === last ? still + 1 : 0;
		last = top;
		if (still < STILL_FRAMES || (row.dataset.revealEntry !== String(entry) && waited < UNMARKED_MS)) return;
		cancelAnimationFrame(frame);
		const body = row.querySelector("[data-transcript-markdown]");
		const range = body === null ? undefined : rangeOf(body, passage);
		if (range === undefined) return stop();
		const view = scroller.getBoundingClientRect();
		scroller.scrollBy({ top: range.getBoundingClientRect().top - view.top - view.height / 4, behavior: "instant" });
		if ("highlights" in CSS) CSS.highlights.set(HIGHLIGHT, new Highlight(range));
		timer = setTimeout(stop, SHOWN_MS);
	};
	addEventListener("wheel", stop, { passive: true });
	addEventListener("touchmove", stop, { passive: true });
	end = stop;
	frame = requestAnimationFrame(step);
}
