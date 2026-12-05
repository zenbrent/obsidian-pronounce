// Parsing of the inline trigger (`~word~`, `~word:lang~`). Kept free of Obsidian
// and CodeMirror imports so it can be unit-tested with plain Node.

export interface TriggerMatch {
	full: string;
	word: string;
	lang?: string;
	/** `~!word~`: show only the speaker button, not the word itself. */
	hideWord: boolean;
	start: number;
	end: number;
}

function escapeRegex(char: string): string {
	return char.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Builds a regex matching `~word~` or `~word:lang~` (lang may also be
 * separated with `|`). A `!` right after the opening delimiter (`~!word~`)
 * marks a button-only trigger; it only counts when a word follows it, so a
 * lone `~!~` still speaks "!". A negative lookbehind/lookahead around the delimiter
 * guards against Obsidian's native `~~strikethrough~~` when the delimiter is
 * `~`, and more generally against a doubled-up delimiter of any kind.
 */
export function buildTriggerRegex(triggerChar: string): RegExp {
	const t = escapeRegex(triggerChar);
	// Any char but the delimiter, a lang separator, or a newline.
	const wordChar = `(?:(?!${t})[^:|\\n])`;
	return new RegExp(
		`(?<!${t})${t}(!(?=${wordChar}))?(${wordChar}+?)(?:[:|]([A-Za-z]{2}(?:-[A-Za-z]{2})?))?${t}(?!${t})`,
		"gu"
	);
}

export function findTriggerMatches(text: string, triggerChar: string): TriggerMatch[] {
	if (!triggerChar) return [];
	const regex = buildTriggerRegex(triggerChar);
	const matches: TriggerMatch[] = [];
	let m: RegExpExecArray | null;
	while ((m = regex.exec(text)) !== null) {
		matches.push({
			full: m[0],
			word: m[2],
			lang: m[3]?.toLowerCase(),
			hideWord: m[1] !== undefined,
			start: m.index,
			end: m.index + m[0].length,
		});
		// Avoid an infinite loop on zero-length matches.
		if (m.index === regex.lastIndex) regex.lastIndex++;
	}
	return matches;
}
