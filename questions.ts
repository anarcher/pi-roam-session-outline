// What the outline lists: the messages sent to a conversation's agent, each by its first line.

import { type InputAuthor, inputAuthor, saidParts } from "@earendil-works/pi-roam/v1/harness";
import type { EntryRecord } from "@earendil-works/pi-roam/v1/web";
import { cut } from "./text.ts";

/** One question: its committed entry, its first line ("": it has no text) and when it was sent (0: not known). */
export type Question = { readonly entry: EntryRecord["id"]; readonly title: string; readonly at: number };

/** The longest title kept: what a row shows is cut to two lines anyway. */
export const TITLE_MAX = 200;

/** The question `entry` is, or `undefined` for any other entry (an answer, a tool's result, a subagent's report). */
export function questionOf(entry: EntryRecord): Question | undefined {
	const message = entry.model?.[0];
	if (message?.role !== "user") return undefined;
	const author = inputAuthor(entry);
	// A compaction's summary is a user message too: only Durable's own kind counts without an author.
	if (author === undefined ? entry.kind !== "pi.user" : !asks(author)) return undefined;
	const parts = typeof message.content === "string" ? [{ type: "text", text: message.content }] : message.content;
	const said = author === undefined ? parts : saidParts<unknown>(parts, entry);
	return { entry: entry.id, title: titleOf(textOf(said)), at: message.timestamp ?? 0 };
}

/** Whether `author`'s input asks the agent: a person's, another session's agent's, the main agent's to a subagent. */
function asks(author: InputAuthor): boolean {
	return (
		author.kind === "person" || author.kind === "agent" || (author.kind === "conversation" && author.main === true)
	);
}

/** The text of a message's content parts. */
function textOf(parts: readonly unknown[]): string {
	return parts
		.map((part) => {
			const { type, text } = part as { readonly type?: unknown; readonly text?: unknown };
			return type === "text" && typeof text === "string" ? text : "";
		})
		.join("\n");
}

/**
 * Markdown `text`'s first line as plain words: the first of its own words, before what it quotes (`>`), whose first
 * line is used only when it says nothing else.
 */
export function titleOf(text: string): string {
	let quoted = "";
	for (const line of text.split("\n")) {
		if (/^\s*(```|~~~)/.test(line)) continue;
		const quote = /^\s{0,3}>/.test(line);
		const words = plain(quote ? line.replace(/^\s{0,3}(>\s?)+/, "") : line);
		if (words === "") continue;
		if (!quote) return words;
		if (quoted === "") quoted = words;
	}
	return quoted;
}

/** `line` without its Markdown markers, cut to `TITLE_MAX`. */
function plain(line: string): string {
	const words = line
		.replace(/^\s*(#{1,6}\s+|[-*+]\s+)/, "")
		.replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
		.replace(/\*\*|__|~~|`/g, "")
		.replace(/\s+/g, " ")
		.trim();
	return cut(words, TITLE_MAX);
}
