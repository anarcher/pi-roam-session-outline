// What a question is and how it is titled, and how bookmarks are added, removed and ordered.
import assert from "node:assert/strict";
import { it } from "node:test";
import type { SessionId } from "@earendil-works/pi-roam/v1";
import type { ConversationKey } from "@earendil-works/pi-roam/v1/harness";
import type { EntryRecord } from "@earendil-works/pi-roam/v1/web";
import { type Bookmark, bookmarksIn, toggled } from "../bookmarks.ts";
import { questionOf, TITLE_MAX, titleOf } from "../questions.ts";

it("titles a message by its own first line, without Markdown, and by its quote only when it says nothing else", () => {
	assert.equal(titleOf("\n## **Fix** the `parser` in [web.tsx](x)\nmore"), "Fix the parser in web.tsx");
	assert.equal(titleOf("> 이 이름\n\n이 이름으로 해"), "이 이름으로 해");
	assert.equal(titleOf("> only quoted"), "only quoted");
	assert.equal(titleOf("```\ncode"), "code");
	assert.equal(titleOf(" \n"), "");
	assert.equal(titleOf(`${"a".repeat(TITLE_MAX - 1)}😀`).length, TITLE_MAX - 1);
});

it("takes people's, other agents' and the main agent's inputs, and no other entry", () => {
	const input = (author: object) =>
		({
			id: 7,
			kind: "pi.harness.input",
			data: { author },
			model: [
				{
					role: "user",
					timestamp: 5,
					content: [
						{ type: "text", text: "<sender/>" },
						{ type: "text", text: "Hello" },
					],
				},
			],
		}) as unknown as EntryRecord;
	const hello = { entry: 7, title: "Hello", at: 5 };
	assert.deepEqual(questionOf(input({ kind: "person", person: "p", name: "Ted" })), hello);
	assert.deepEqual(questionOf(input({ kind: "agent", session: "s", name: "S" })), hello);
	assert.deepEqual(questionOf(input({ kind: "conversation", conversation: "1", name: "main", main: true })), hello);
	assert.equal(questionOf(input({ kind: "conversation", conversation: "2", name: "sub" })), undefined);
	assert.equal(
		questionOf(input({ kind: "subagent", conversation: "2", name: "sub", outcome: "answered" })),
		undefined,
	);
	const summary = { id: 8, kind: "pi.compaction", model: [{ role: "user", content: "Summary", timestamp: 1 }] };
	assert.equal(questionOf(summary as unknown as EntryRecord), undefined);
	assert.equal(questionOf({ ...summary, kind: "pi.user" } as unknown as EntryRecord)?.title, "Summary");
});

it("adds a bookmark once per place, removes it there, and lists a conversation's in its order", () => {
	const session = "s" as SessionId;
	const conversation = "1" as ConversationKey;
	const at = (entry: number, start?: number): Bookmark => ({
		session,
		conversation,
		entry: entry as Bookmark["entry"],
		label: "x",
		...(start === undefined ? {} : { passage: { text: "abc", start } }),
	});
	let all: readonly Bookmark[] = [];
	for (const one of [at(9), at(4, 20), at(4), at(4, 3), { ...at(1), conversation: "2" as ConversationKey }])
		all = toggled(all, one);
	assert.deepEqual(bookmarksIn(all, session, conversation), [at(4), at(4, 3), at(4, 20), at(9)]);
	all = toggled(all, { ...at(4), label: "another label" });
	assert.deepEqual(bookmarksIn(all, session, conversation), [at(4, 3), at(4, 20), at(9)]);
});
