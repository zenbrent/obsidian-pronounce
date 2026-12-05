// Unit tests for the inline trigger parser. Run with `npm test` (Node 22.18+,
// which loads the TypeScript source directly).
import { test } from "node:test";
import { strict as assert } from "node:assert";
import { findTriggerMatches, type TriggerMatch } from "../src/trigger.ts";

type Parsed = Pick<TriggerMatch, "word" | "lang" | "hideWord">;

const parse = (text: string, char = "~"): Parsed[] =>
	findTriggerMatches(text, char).map(({ word, lang, hideWord }) => ({ word, lang, hideWord }));

test("~word~ matches with no language", () => {
	assert.deepEqual(parse("a ~mot~ b"), [{ word: "mot", lang: undefined, hideWord: false }]);
});

test("~word:lang~ and ~word|lang~ force a language, lowercased", () => {
	assert.deepEqual(parse("~bonjour:fr~"), [{ word: "bonjour", lang: "fr", hideWord: false }]);
	assert.deepEqual(parse("~sked|sv-SE~"), [{ word: "sked", lang: "sv-se", hideWord: false }]);
});

test("phrases with spaces and punctuation match", () => {
	assert.deepEqual(parse("~왜? 두려워 마:ko~"), [{ word: "왜? 두려워 마", lang: "ko", hideWord: false }]);
});

test("start and end cover the whole marker", () => {
	const [m] = findTriggerMatches("x ~mot:fr~ y", "~");
	assert.equal(m.full, "~mot:fr~");
	assert.equal("x ~mot:fr~ y".slice(m.start, m.end), "~mot:fr~");
});

test("native ~~strikethrough~~ is not a marker", () => {
	assert.deepEqual(parse("~~gone~~"), []);
});

test("several markers on one line are all found", () => {
	assert.deepEqual(
		parse("~un:fr~ et ~dos:es~").map((m) => m.word),
		["un", "dos"]
	);
});

test("a custom delimiter works, including regex-special characters", () => {
	assert.deepEqual(parse("say ^mot:fr^ now", "^"), [{ word: "mot", lang: "fr", hideWord: false }]);
	assert.deepEqual(parse("~mot~", "^"), []);
});

test("an empty delimiter matches nothing", () => {
	assert.deepEqual(parse("~mot~", ""), []);
});

test("~!word~ is a button-only marker: the ! is not part of the word", () => {
	assert.deepEqual(parse("~!mot~"), [{ word: "mot", lang: undefined, hideWord: true }]);
	assert.deepEqual(parse("~!깨어나다:ko~"), [{ word: "깨어나다", lang: "ko", hideWord: true }]);
});

test("button-only start and end still cover the whole marker", () => {
	const [m] = findTriggerMatches("x ~!mot:fr~ y", "~");
	assert.equal(m.full, "~!mot:fr~");
	assert.equal("x ~!mot:fr~ y".slice(m.start, m.end), "~!mot:fr~");
});

test("a ! later in the word is ordinary text", () => {
	assert.deepEqual(parse("~hola!:es~"), [{ word: "hola!", lang: "es", hideWord: false }]);
	assert.deepEqual(parse("~!¡hola!:es~"), [{ word: "¡hola!", lang: "es", hideWord: true }]);
});

test("a lone ! is spoken as a word, not treated as an empty button-only marker", () => {
	assert.deepEqual(parse("~!~"), [{ word: "!", lang: undefined, hideWord: false }]);
});

test("button-only and normal markers mix on one line", () => {
	assert.deepEqual(parse("~un:fr~ ~!dos:es~"), [
		{ word: "un", lang: "fr", hideWord: false },
		{ word: "dos", lang: "es", hideWord: true },
	]);
});

test("button-only works with a custom delimiter", () => {
	assert.deepEqual(parse("^!mot:fr^", "^"), [{ word: "mot", lang: "fr", hideWord: true }]);
});
