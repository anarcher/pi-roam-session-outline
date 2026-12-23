// The person's bookmarks, over all sessions: one preference, so they follow the person to every browser. A bookmark
// names a committed entry, and in it a passage when text was selected. Its label is kept with it, so it shows before
// its entry is loaded.

import { arr, int, obj, opt, type Preference, SessionId, type Static, str } from "@earendil-works/pi-roam/v1";
import { ConversationKey } from "@earendil-works/pi-roam/v1/harness";
import type { EntryRecord } from "@earendil-works/pi-roam/v1/web";
import { outlinePlugin } from "./plugin.ts";

/** The longest label and passage kept. */
export const LABEL_MAX = 200;
export const PASSAGE_MAX = 400;

/** How many bookmarks a person keeps at most: every change writes them all. */
export const BOOKMARKS_MAX = 1000;

/** A passage of an entry: its text without white space, and where that starts in the entry's (see `passage.ts`). */
const Passage = obj({ text: str({ min: 1, max: PASSAGE_MAX }), start: int({ min: 0 }) });
export type Passage = Static<typeof Passage>;

const Bookmark = obj({
	session: SessionId,
	conversation: ConversationKey,
	entry: int<EntryRecord["id"]>({ min: 1 }),
	label: str({ max: LABEL_MAX }),
	passage: opt(Passage),
});
export type Bookmark = Static<typeof Bookmark>;

/** The person's bookmarks, in the order they were made. */
export const Bookmarks: Preference<Bookmark[]> = outlinePlugin.preference("bookmarks", {
	version: 1,
	schema: arr(Bookmark, { max: BOOKMARKS_MAX }),
	default: [],
});

/** Whether `a` and `b` mark the same place. */
export function samePlace(a: Bookmark, b: Bookmark): boolean {
	return (
		a.entry === b.entry &&
		a.conversation === b.conversation &&
		a.session === b.session &&
		a.passage?.start === b.passage?.start &&
		a.passage?.text === b.passage?.text
	);
}

/** `all` without the bookmark at `one`'s place, or with `one` added where there is none. */
export function toggled(all: readonly Bookmark[], one: Bookmark): Bookmark[] {
	const rest = all.filter((each) => !samePlace(each, one));
	return rest.length < all.length ? rest : [...all, one];
}

/** The bookmarks of one conversation, in the order they stand in it. */
export function bookmarksIn(
	all: readonly Bookmark[],
	session: SessionId,
	conversation: ConversationKey,
): readonly Bookmark[] {
	return all
		.filter((each) => each.session === session && each.conversation === conversation)
		.sort((a, b) => a.entry - b.entry || (a.passage?.start ?? -1) - (b.passage?.start ?? -1));
}
