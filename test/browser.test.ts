// The outline in a real page: a server of its own, a session with a long conversation, headless Chromium. Runs only
// with PI_ROAM_BROWSER_TESTS=1 and CHROMIUM_BIN.
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import {
	BACKGROUND_CONTEXT as context,
	idOf,
	sessionOf,
	ThingsList,
	until,
	uuidv7,
	withTicks,
} from "@earendil-works/pi-roam/v1";
import { Project } from "@earendil-works/pi-roam/v1/coding";
import { makeWorkspace, Things } from "@earendil-works/pi-roam/v1/server";
import { AgentConversation, AgentKind, SessionWorkspace } from "@earendil-works/pi-roam/v1/sessions";
import {
	DESKTOP,
	ids,
	type OpenedPage,
	openPage,
	owner,
	PHONE,
	TEST_MODEL_PROVIDER,
	testModelProvider,
	within,
} from "@earendil-works/pi-roam/v1/testing";
import type { ConversationView } from "@earendil-works/pi-roam/v1/web";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
/** Few enough that the test model's context is not compacted, more than the transcript opens with. */
const TURNS = 50;
/** More entries than the conversation's live window holds: the first ones come by pages. */
const LONG = 300;
const skip =
	process.env.PI_ROAM_BROWSER_TESTS === "1" && process.env.CHROMIUM_BIN !== undefined ? false : "no browser asked for";

/** Answer `n`: long enough that its middle is far from its start. */
const answer = (n: number) =>
	[
		`## Answer ${n}`,
		...Array.from({ length: 30 }, (_, line) => `Paragraph ${line} of answer ${n}. ${"Some words. ".repeat(12)}`),
	].join("\n\n");

const row = (n: number) => `[data-outline-pane] li:nth-child(${n})`;
const pane = `document.querySelector("[data-outline-pane]")`;

describe("the outline", { skip }, () => {
	let page: OpenedPage;
	let folder: string;

	beforeEach(async () => {
		folder = await mkdtemp(join(tmpdir(), "session-outline-"));
		page = await openPage({ plugins: [ROOT, TEST_MODEL_PROVIDER], as: owner, viewport: DESKTOP }, context);
	});
	afterEach(async () => {
		await page?.close(context);
		await rm(folder, { recursive: true, force: true });
	});

	it("lists every question, goes to one, and keeps bookmarks of messages and passages", async () => {
		const { browser } = page;
		const { address } = await conversation(TURNS, answer);
		await page.open(address);
		await browser.wait(`document.querySelector("[data-transcript-answer=final]") !== null`);
		await openOutline();
		await browser.wait(`document.querySelectorAll("[data-outline-entry]").length === ${TURNS}`);
		await browser.wait(`${pane}.textContent.includes("1Question 1")`);
		// It opens at the newest question.
		await browser.wait(`(() => {
			const { bottom } = document.querySelector(${JSON.stringify(row(TURNS))}).getBoundingClientRect();
			return bottom > 0 && bottom <= innerHeight;
		})()`);
		await shot("1-questions");

		// A question far above, not loaded in the transcript.
		await browser.evaluate(`document.querySelector(${JSON.stringify(row(3))}).scrollIntoView({ block: "center" })`);
		await browser.click(`${row(3)} a`);
		await browser.wait(inView(`"Question 3"`, "[data-transcript-user]"));
		await shot("2-went");
		// Again after the reader scrolled away.
		await browser.evaluate(`document.querySelector("[data-transcript-scroller]").scrollBy(0, 5000)`);
		await browser.wait(`!${inView(`"Question 3"`, "[data-transcript-user]")}`);
		await browser.click(`${row(3)} a`);
		await browser.wait(inView(`"Question 3"`, "[data-transcript-user]"));

		// The question, by its row.
		await browser.click(`${row(3)} button`);
		await browser.wait(`document.querySelector(${JSON.stringify(`${row(3)} button`)}).ariaPressed === "true"`);

		// A passage in the middle of its answer: selected, then the button under the answer.
		await browser.evaluate(`(() => {
			const text = [...document.querySelectorAll("[data-transcript-markdown] p")]
				.find((p) => p.textContent.startsWith("Paragraph 20 of answer 3.")).firstChild;
			getSelection().setBaseAndExtent(text, 0, text, 24);
			text.parentElement.closest("[data-transcript-answer]")
				.querySelector("[data-outline-bookmark-answer]").setAttribute("data-test-here", "");
			document.querySelector("[data-test-here]").scrollIntoView({ block: "center" });
		})()`);
		await browser.click("[data-test-here]");
		await browser.wait(`document.querySelector("[data-test-here]").ariaPressed === "true"`);
		await browser.click("[data-outline-pane] [role=tab]:nth-child(2)");
		await browser.wait(`document.querySelectorAll("[data-outline-entry]").length === 2`);
		assert.equal(await browser.text(`${row(1)} a`), "Question 3");
		assert.equal(await browser.text(`${row(2)} a`), "Paragraph 20 of answer 3");

		// Kept over a reload, and gone to from the conversation's end.
		await page.open(address);
		await browser.wait(`document.querySelector("[data-outline-pane]") !== null`);
		await browser.click("[data-outline-pane] [role=tab]:nth-child(2)");
		await browser.click(`${row(2)} a`);
		await browser.wait(`CSS.highlights.has("anarcher-session-outline")`);
		await browser.wait(inView(`"Paragraph 20 of answer 3."`, "[data-transcript-markdown] p"));
		await shot("3-passage");
		// The transcript leaves it there.
		await new Promise((done) => setTimeout(done, 1000));
		assert.ok(await browser.evaluate(inView(`"Paragraph 20 of answer 3."`, "[data-transcript-markdown] p")));

		await browser.click(`${row(1)} button`);
		await browser.wait(`document.querySelectorAll("[data-outline-entry]").length === 1`);
		assert.deepEqual(browser.errors, []);
		assert.deepEqual(page.server.errors, []);
	});

	it("reads a long conversation to its start, follows a new question, and goes to the first on a phone", async () => {
		const { browser } = page;
		await browser.size(PHONE);
		const { address, ask } = await conversation(LONG, (n) => `## Answer ${n}\n\nShort.`);
		await page.open(address);
		await browser.wait(`document.querySelector("[data-transcript-answer=final]") !== null`);
		await openOutline();
		await browser.wait(`document.querySelectorAll("[data-outline-entry]").length === ${LONG}`);
		await browser.wait(`${pane}.textContent.includes("1Question 1")`);
		await shot("4-phone");
		await ask(LONG + 1);
		await browser.wait(`${pane}.textContent.includes("${LONG + 1}Question ${LONG + 1}")`);
		await browser.evaluate(`document.querySelector(${JSON.stringify(row(1))}).scrollIntoView()`);
		await browser.click(`${row(1)} a`);
		await browser.wait(inView(`"Question 1"`, "[data-transcript-user]"));
		await shot("5-phone-went");
		assert.deepEqual(browser.errors, []);
		assert.deepEqual(page.server.errors, []);
	});

	/** Whether the element of `selector` that says `text` first is in the transcript's view. */
	function inView(text: string, selector: string): string {
		return `(() => {
			const view = document.querySelector("[data-transcript-scroller]").getBoundingClientRect();
			return [...document.querySelectorAll(${JSON.stringify(selector)})].some((each) => {
				const words = each.textContent.trim();
				if (!words.startsWith(${text}) || /^\\d(?!\\d?:)/.test(words.slice(${text}.length))) return false;
				const { top } = each.getBoundingClientRect();
				return top >= view.top && top < view.bottom - 20;
			});
		})()`;
	}

	/** Opens the pane from the "+" menu of the session's area. */
	async function openOutline() {
		const { browser } = page;
		await browser.click("[data-coding-add]");
		await browser.click(`[data-coding-add-item="anarcher.session-outline.pane"]`);
	}

	async function shot(name: string) {
		const to = process.env.SHOTS;
		if (to !== undefined) await page.browser.screenshot(join(to, `${name}.png`));
	}

	/** Makes a session of `turns` questions, each answered by `say`; its address, and `ask`, which asks the next one. */
	async function conversation(
		turns: number,
		say: (n: number) => string,
	): Promise<{ readonly address: string; readonly ask: (n: number) => Promise<void> }> {
		const { server, as: who } = page;
		const by = { kind: "person", person: who.person } as const;
		const pi = await server.host.root(async (ctx) => (await ctx.get(Things, {})).pi({}, ctx), context);
		const script = Array.from({ length: turns + 1 }, (_, n) => say(n + 1));
		const provider = await testModelProvider(server, { workspace: pi, by: who, script }, context);
		const { project, session } = await server.host.root(async (ctx) => {
			const things = await ctx.get(Things, {});
			const place = { workspace: pi, name: "P", input: { folder: ids.folder(folder) }, by };
			const { workspace } = await makeWorkspace(things, Project, place, ctx);
			const input = { model: { provider, model: ids.model("faux-1"), thinking: "off" } } as const;
			const made = await makeWorkspace(things, SessionWorkspace, { workspace, name: "S", input, by }, ctx);
			return { project: workspace, session: sessionOf(made.workspace) };
		}, context);
		const client = await server.client(who, context);
		const askAll = (from: number, to: number) =>
			client.root(async (ctx) => {
				const things = await ctx.get(ThingsList, { workspace: session, kind: AgentKind.name, from: "" });
				const [found] = (await until(things.list, (list) => list.rows.length > 0, within("the agent", ctx))).rows;
				const agent = await ctx.get(AgentKind.contract, { workspace: session, thing: idOf(AgentKind, found!)! });
				const main = (await until(agent.main, (key) => key !== null, within("the main conversation", ctx)))!;
				const feed = await ctx.get(AgentConversation, { session, conversation: main });
				for (let n = from; n <= to; n++) {
					const parts = [`Question ${n}`];
					await withTicks(feed, "send")!.submit({ parts, whenBusy: "steer", requestId: uuidv7() }, ctx);
					const answered = (view: unknown) =>
						JSON.stringify((view as ConversationView | null)?.entries.at(-1)?.model ?? "").includes(
							`## Answer ${n}\\n`,
						);
					await until(withTicks(feed, "read")!.view, answered, within(`answer ${n}`, ctx));
				}
			}, context);
		await askAll(1, turns);
		return { address: `/w/${pi}/${project}/${session}?app=pi.coding.app`, ask: (n) => askAll(n, n) };
	}
});
