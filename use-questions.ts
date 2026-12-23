// A conversation's questions: those in its live window, and the earlier ones, read page by page until its start. Only
// the questions are kept of what is read, never the entries (tool outputs are long).

import { type SessionId, withAbortSignal } from "@earendil-works/pi-roam/v1";
import type { ConversationKey } from "@earendil-works/pi-roam/v1/harness";
import { AgentConversation } from "@earendil-works/pi-roam/v1/sessions";
import { type ConversationView, type EntryRecord, useAction, useHeld } from "@earendil-works/pi-roam/v1/web";
import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import { type Question, questionOf } from "./questions.ts";

const VIEW = ["view"] as const;
/** The most entries a page has. */
const PAGE = 100;

/** Where reading the earlier entries stands. */
export type Earlier = "loading" | "failed" | "done";

/** The questions, oldest first, or why there are none to show. */
export type Questions =
	| { readonly kind: "loading" }
	| { readonly kind: "unavailable"; readonly why: string | undefined }
	| {
			readonly kind: "ready";
			readonly questions: readonly Question[];
			readonly earlier: Earlier;
			readonly retry: () => void;
	  };

/** The questions of `conversation`, following it live. */
export function useQuestions(session: SessionId, conversation: ConversationKey): Questions {
	const hold = useHeld(AgentConversation, { session, conversation }, VIEW);
	const held = hold.kind === "ready" ? hold.held : undefined;
	const read = held?.can.read;
	// The feed sends Durable's view as `unknown()`.
	const view = held?.data.view as ConversationView | null | undefined;
	const { overlap } = useAction(held);
	const call = useEffectEvent(overlap);
	const [found, setFound] = useState<ReadonlyMap<number, Question>>(new Map());
	const [earlier, setEarlier] = useState<Earlier>("loading");
	/** Read back from this entry on: the one before the window, as the pane opened or after the window jumped. */
	const [from, setFrom] = useState<{ readonly entry: EntryRecord["id"] }>();
	const newest = useRef<number>(undefined);

	const keep = useEffectEvent((entries: readonly EntryRecord[]) => {
		const questions = entries.map(questionOf).filter((question) => question !== undefined);
		setFound((before) => {
			if (questions.every(({ entry }) => before.has(entry))) return before;
			const next = new Map(before);
			for (const question of questions) next.set(question.entry, question);
			return next;
		});
	});

	useEffect(() => {
		if (!view) return;
		keep(view.entries);
		if (view.before === undefined) setEarlier("done");
		else if (newest.current === undefined || view.before > newest.current) setFrom({ entry: view.before });
		newest.current = Math.max(newest.current ?? 0, view.entries.at(-1)?.id ?? view.before ?? 0);
	}, [view]);

	useEffect(() => {
		if (read === undefined || from === undefined) return;
		const abort = new AbortController();
		setEarlier("loading");
		const load = async () => {
			let maxEntry = from.entry;
			while (true) {
				const page = await call((ctx) =>
					read.entries({ maxEntry, order: "descending", limit: PAGE }, withAbortSignal(abort.signal, ctx)),
				);
				if (abort.signal.aborted) return;
				if (page.kind === "failed") return setEarlier("failed");
				const entries = page.value.items as readonly EntryRecord[];
				keep(entries);
				const oldest = Math.min(...entries.map(({ id }) => id));
				if (!page.value.more || entries.length === 0 || oldest <= 1) return setEarlier("done");
				maxEntry = (oldest - 1) as EntryRecord["id"];
			}
		};
		void load();
		return () => abort.abort();
	}, [read, from]);

	const questions = useMemo(() => [...found.values()].sort((a, b) => a.entry - b.entry), [found]);
	return useMemo((): Questions => {
		if (hold.kind === "unavailable") return { kind: "unavailable", why: hold.why };
		if (hold.kind === "failed") return { kind: "unavailable", why: hold.error };
		if (!view) return { kind: "loading" };
		return {
			kind: "ready",
			questions,
			earlier,
			retry: () => setFrom((before) => (before === undefined ? before : { ...before })),
		};
	}, [hold, view, questions, earlier]);
}
