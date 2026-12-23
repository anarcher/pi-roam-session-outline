// A passage read from a selection and found again in the same text, by jsdom's ranges.
import assert from "node:assert/strict";
import { it } from "node:test";
// @ts-expect-error jsdom comes without types.
import { JSDOM } from "jsdom";
import { passageOf, rangeOf } from "../passage.ts";

const { window } = new JSDOM(
	"<div id=body><p>One <b>two</b> three.</p>\n<pre>two\n  three</pre><p>Last two three.</p></div>",
);
const body = window.document.querySelector("#body")!;
const [paragraph, code, last] = body.children as unknown as [Element, Element, Element];

function selected(from: Node, start: number, to: Node, end: number) {
	const range = window.document.createRange();
	range.setStart(from, start);
	range.setEnd(to, end);
	return passageOf(body, range);
}

it("reads what a range covers, over elements and blocks, without white space", () => {
	const two = paragraph.querySelector("b")!.firstChild!;
	assert.deepEqual(selected(two, 1, paragraph.lastChild!, 6), { text: "wothree", start: 4 });
	assert.deepEqual(selected(two, 0, code.firstChild!, 3), { text: "twothree.two", start: 3 });
	// A triple press ends at the start of the next block.
	assert.deepEqual(selected(paragraph.firstChild!, 0, code, 0), { text: "Onetwothree.", start: 0 });
	assert.equal(selected(paragraph.firstChild!, 3, paragraph.firstChild!, 4), undefined);
});

it("finds the copy nearest to where it was, also after the text before it changed", () => {
	const passage = selected(last.firstChild!, 5, last.firstChild!, 14)!;
	assert.equal(passage.text, "twothree");
	const range = rangeOf(body, passage)!;
	assert.equal(range.startContainer, last.firstChild);
	assert.equal(range.toString(), "two three");
	assert.equal(rangeOf(body, { ...passage, start: passage.start + 3 })!.startContainer, last.firstChild);
	assert.equal(rangeOf(body, { ...passage, start: 0 })!.toString(), "two three");
	assert.equal(rangeOf(body, { text: "gone", start: 0 }), undefined);
});
