// The outline pane: a conversation's questions, and the person's bookmarks in it. A press on a row goes to its message
// by the transcript's own link, which loads it when it is not there yet.

import { Button, IconButton, Tabs, Text } from "@earendil-works/elanor-react";
import { formatTime, type SessionId } from "@earendil-works/pi-roam/v1";
import type { ConversationKey } from "@earendil-works/pi-roam/v1/harness";
import { ErrorLine, NotAvailable, useMessages } from "@earendil-works/pi-roam/v1/web";
import { type SidePartProps, TranscriptEntryLink } from "@earendil-works/pi-roam/v1/web/transcript";
import { type ReactNode, useLayoutEffect, useMemo, useRef, useState } from "react";
import { type Bookmark, bookmarksIn } from "./bookmarks.ts";
import { BookmarkedIcon, BookmarkIcon } from "./icons.tsx";
import { messages } from "./messages.ts";
import styles from "./outline.module.css";
import { goToPassage } from "./passage.ts";
import { useBookmarks } from "./use-bookmarks.ts";
import { type Questions, useQuestions } from "./use-questions.ts";

/** The pane, for the conversation the view is bound to. */
export function OutlinePaneView({ session, conversation }: SidePartProps<undefined>) {
	return <Outline conversation={conversation} key={`${session}/${conversation}`} session={session} />;
}

type Where = { readonly session: SessionId; readonly conversation: ConversationKey };

/** The two lists of one conversation, a tab each. */
function Outline(where: Where) {
	const { t } = useMessages(messages);
	const [tab, setTab] = useState<"questions" | "bookmarks">("questions");
	const questions = useQuestions(where.session, where.conversation);
	const { all, toggle, error } = useBookmarks();
	const marks = useMemo(
		() => bookmarksIn(all, where.session, where.conversation),
		[all, where.session, where.conversation],
	);
	return (
		<div className={styles.pane} data-outline-pane={tab}>
			<Tabs.Root className={styles.tabs} onValueChange={(next) => setTab(next as typeof tab)} value={tab}>
				<Tabs.List aria-label={t("title")}>
					<Tabs.Tab value="questions">{t("questions")}</Tabs.Tab>
					<Tabs.Tab value="bookmarks">
						{marks.length === 0 ? t("bookmarks") : t("bookmarksCount", marks.length)}
					</Tabs.Tab>
					<Tabs.Indicator />
				</Tabs.List>
			</Tabs.Root>
			<ErrorLine text={error} />
			{tab === "questions" ? (
				<QuestionList marks={marks} questions={questions} toggle={toggle} where={where} />
			) : (
				<BookmarkList marks={marks} toggle={toggle} />
			)}
		</div>
	);
}

type Toggle = (one: Bookmark) => void;

/** The questions, oldest first, opened at the newest; it stays at the end while it is there as rows come. */
function QuestionList({
	questions: state,
	marks,
	toggle,
	where,
}: {
	readonly questions: Questions;
	readonly marks: readonly Bookmark[];
	readonly toggle: Toggle;
	readonly where: Where;
}) {
	const { t } = useMessages(messages);
	const list = useRef<HTMLDivElement>(null);
	const atEnd = useRef(true);
	const count = state.kind === "ready" ? state.questions.length : 0;
	// biome-ignore lint/correctness/useExhaustiveDependencies: the end moves with the rows.
	useLayoutEffect(() => {
		const element = list.current;
		// While the page puts the list back where the reader left it, the place is theirs.
		if (element === null || !atEnd.current || element.dataset.restoring !== undefined) return;
		element.scrollTop = element.scrollHeight;
	}, [count]);
	if (state.kind === "loading") return <Text className={styles.note}>{t("loading")}</Text>;
	if (state.kind === "unavailable")
		return (
			<div className={styles.note}>
				<NotAvailable />
				{state.why === undefined ? null : <p>{state.why}</p>}
			</div>
		);
	const { questions, earlier, retry } = state;
	return (
		<div
			className={styles.list}
			onScroll={({ currentTarget: at }) => {
				atEnd.current = at.scrollHeight - at.scrollTop - at.clientHeight < 8;
			}}
			ref={list}
		>
			{earlier === "loading" ? (
				<Text className={styles.note} role="status">
					{t("loadingEarlier")}
				</Text>
			) : earlier === "failed" ? (
				<div className={styles.note} data-outline-failed="">
					{t("loadFailed")}{" "}
					<Button density="compact" hierarchy="secondary" onClick={retry}>
						{t("retry")}
					</Button>
				</div>
			) : questions.length === 0 ? (
				<Text className={styles.note}>{t("noQuestions")}</Text>
			) : null}
			<ol className={styles.rows}>
				{questions.map(({ entry, title, at }, index) => {
					const mark: Bookmark = { ...where, entry, label: title };
					const marked = marks.some((each) => each.entry === entry && each.passage === undefined);
					return (
						<Row key={entry} mark={mark} marked={marked} toggle={toggle}>
							{/* While earlier ones are still coming, a number would change under the reader. */}
							<span className={styles.number}>{earlier === "done" ? index + 1 : ""}</span>
							<span className={styles.title} title={at === 0 ? undefined : formatTime(at, SENT)}>
								{title === "" ? t("noText") : title}
							</span>
						</Row>
					);
				})}
			</ol>
		</div>
	);
}

/** When a question was sent, as its row's tooltip says it. */
const SENT: Intl.DateTimeFormatOptions = { dateStyle: "medium", timeStyle: "short" };

/** The bookmarks in the conversation, in its order. */
function BookmarkList({ marks, toggle }: { readonly marks: readonly Bookmark[]; readonly toggle: Toggle }) {
	const { t } = useMessages(messages);
	return (
		<div className={styles.list}>
			{marks.length === 0 ? (
				<div className={styles.note}>
					<p>{t("noBookmarks")}</p>
					<p>{t("bookmarksHint")}</p>
				</div>
			) : (
				<ol className={styles.rows}>
					{marks.map((mark) => (
						<Row
							key={`${mark.entry}/${mark.passage?.start ?? ""}/${mark.passage?.text ?? ""}`}
							mark={mark}
							marked
							toggle={toggle}
						>
							<span className={mark.passage === undefined ? styles.title : styles.passage}>
								{mark.label === "" ? t("noText") : mark.label}
							</span>
						</Row>
					))}
				</ol>
			)}
		</div>
	);
}

/** A row: a link to `mark`'s place, and the button that adds or removes it. */
function Row({
	mark,
	marked,
	toggle,
	children,
}: {
	readonly mark: Bookmark;
	readonly marked: boolean;
	readonly toggle: Toggle;
	readonly children: ReactNode;
}) {
	const { t } = useMessages(messages);
	return (
		<li className={styles.row} data-outline-entry={mark.entry}>
			<TranscriptEntryLink conversation={mark.conversation} entry={mark.entry} session={mark.session}>
				{(href) => (
					// Reactivate: a press on the row shown last goes there again after the reader scrolled away.
					<a
						className={styles.link}
						data-pi-roam-reactivate=""
						href={href}
						onClick={(event) => {
							const elsewhere = event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
							if (!elsewhere) goToPassage(mark);
						}}
					>
						{children}
					</a>
				)}
			</TranscriptEntryLink>
			<IconButton
				aria-label={t(marked ? "removeBookmark" : "addBookmark")}
				aria-pressed={marked}
				className={styles.mark}
				density="compact"
				hierarchy="tertiary"
				onClick={() => toggle(mark)}
			>
				{marked ? <BookmarkedIcon /> : <BookmarkIcon />}
			</IconButton>
		</li>
	);
}
