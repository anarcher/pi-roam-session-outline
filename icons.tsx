// The icons Pi Roam's page has no export for: Google Material Symbols (Apache-2.0), at the size of the text's icons.

const icon = (path: string) =>
	function Icon() {
		return (
			<svg aria-hidden="true" fill="currentColor" height="1.25em" viewBox="0 -960 960 960" width="1.25em">
				<path d={path} />
			</svg>
		);
	};

export const OutlineIcon = icon(
	"M144-288v-72h528v72H144Zm0-156v-72h528v72H144Zm0-156v-72h528v72H144Zm635.5 312q-14.5 0-25-10.35T744-324q0-14 10.35-25T780-360q14 0 25 11t11 25.5q0 14.5-11 25T779.5-288Zm0-156q-14.5 0-25-10.35T744-480q0-14 10.35-25T780-516q14 0 25 11t11 25.5q0 14.5-11 25T779.5-444Zm0-156q-14.5 0-25-10.35T744-636q0-14 10.35-25T780-672q14 0 25 11t11 25.5q0 14.5-11 25T779.5-600Z",
);

export const BookmarkIcon = icon(
	"M240-144v-600q0-29.7 21.15-50.85Q282.3-816 312-816h336q29.7 0 50.85 21.15Q720-773.7 720-744v600l-240-96-240 96Zm72-107 168-67 168 67v-493H312v493Zm0-493h336-336Z",
);

/** The bookmark filled: something is marked here. */
export const BookmarkedIcon = icon(
	"M240-144v-600q0-29.7 21.15-50.85Q282.3-816 312-816h336q29.7 0 50.85 21.15Q720-773.7 720-744v600l-240-96-240 96Z",
);
