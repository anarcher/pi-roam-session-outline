// The person's bookmarks on the page, and the one way they change.

import { invalid } from "@earendil-works/pi-roam/v1";
import { useAction } from "@earendil-works/pi-roam/v1/web";
import { usePreference } from "@earendil-works/pi-roam/v1/web/preferences";
import { useCallback } from "react";
import { BOOKMARKS_MAX, type Bookmark, Bookmarks, toggled } from "./bookmarks.ts";
import { messages } from "./messages.ts";

/** All bookmarks, `toggle` (adds one, or removes the one at its place), and why the last change failed. */
export function useBookmarks(): {
	readonly all: readonly Bookmark[];
	readonly toggle: (one: Bookmark) => void;
	readonly error: string | undefined;
} {
	const [all, save] = usePreference(Bookmarks);
	const { run, error } = useAction();
	const toggle = useCallback(
		(one: Bookmark) => {
			void run(async (ctx) => {
				const next = toggled(all, one);
				if (next.length > BOOKMARKS_MAX)
					throw invalid("args", "session-outline: too many bookmarks", { message: messages.message("tooMany") });
				await save(next, ctx);
			});
		},
		[all, save, run],
	);
	return { all, toggle, error };
}
