// The row under a finished answer with a bookmark button after Pi Roam's own Copy and Quote.

import { IconButton, Tooltip } from "@earendil-works/elanor-react";
import { useMessages, useNarrowViewport } from "@earendil-works/pi-roam/v1/web";
import type { AnswerFootProps } from "@earendil-works/pi-roam/v1/web/transcript";
import { useLayoutEffect, useRef, useState } from "react";
import { bookmarksIn } from "./bookmarks.ts";
import { BookmarkedIcon, BookmarkIcon } from "./icons.tsx";
import { messages } from "./messages.ts";
import { type Place, placeOf, selectedPassage } from "./passage.ts";
import { titleOf } from "./questions.ts";
import { useBookmarks } from "./use-bookmarks.ts";

/** `AnswerFoot` with the bookmark button. */
export function OutlineAnswerFoot(props: AnswerFootProps) {
	const { BuiltIn } = props;
	return (
		<BuiltIn
			{...props}
			quoteButton={
				<>
					{props.quoteButton}
					<BookmarkButton markdown={props.answer.markdown} />
				</>
			}
		/>
	);
}

/** A press leaves the selection (what is bookmarked) and the composer's focus as they are. */
const keepSelection = (event: { preventDefault(): void }): void => event.preventDefault();

/** Bookmarks the text selected in the answer, else the whole answer; filled while the answer has a bookmark. */
function BookmarkButton({ markdown }: { readonly markdown: string }) {
	const { t } = useMessages(messages);
	const narrow = useNarrowViewport();
	const { all, toggle, error } = useBookmarks();
	const button = useRef<HTMLButtonElement>(null);
	const [place, setPlace] = useState<Place>();
	// Which message this is, the foot isn't told: read from the transcript's marks around it, there once it is drawn.
	useLayoutEffect(() => {
		setPlace(button.current === null ? undefined : placeOf(button.current));
	}, []);
	const marked =
		place !== undefined &&
		bookmarksIn(all, place.session, place.conversation).some(({ entry }) => entry === place.entry);
	const press = () => {
		if (button.current === null || place === undefined) return;
		toggle({ ...place, ...(selectedPassage(button.current) ?? { label: titleOf(markdown) }) });
	};
	const label = error ?? t("bookmarkAnswer");
	return (
		<Tooltip.Root disabled={narrow}>
			<Tooltip.Trigger
				render={
					<IconButton
						ref={button}
						aria-label={label}
						aria-pressed={marked}
						data-outline-bookmark-answer=""
						hidden={place === undefined}
						onClick={press}
						onMouseDown={keepSelection}
						onPointerDown={keepSelection}
					>
						{marked ? <BookmarkedIcon /> : <BookmarkIcon />}
					</IconButton>
				}
			/>
			<Tooltip.Portal>
				<Tooltip.Positioner>
					<Tooltip.Popup>{label}</Tooltip.Popup>
				</Tooltip.Positioner>
			</Tooltip.Portal>
		</Tooltip.Root>
	);
}
