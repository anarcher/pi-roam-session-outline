// The texts people read.

import { outlinePlugin } from "./plugin.ts";

export const messages = outlinePlugin.messages({
	en: {
		title: "Outline",
		open: "Open the outline",
		questions: "Questions",
		bookmarks: "Bookmarks",
		bookmarksCount: (count: number) => `Bookmarks ${count}`,
		loading: "Loading…",
		loadingEarlier: "Loading earlier questions…",
		loadFailed: "Couldn't load the earlier questions.",
		retry: "Retry",
		noQuestions: "No questions yet.",
		noText: "(no text)",
		noBookmarks: "No bookmarks in this conversation.",
		bookmarksHint:
			"Press the bookmark under an answer to keep the answer. Select some of its text first to keep that passage.",
		addBookmark: "Bookmark",
		removeBookmark: "Remove bookmark",
		bookmarkAnswer: "Bookmark this answer, or the text selected in it",
		tooMany: "There are too many bookmarks. Remove some first.",
	},
	ko: {
		title: "목차",
		open: "목차 열기",
		questions: "질문",
		bookmarks: "북마크",
		bookmarksCount: (count: number) => `북마크 ${count}`,
		loading: "불러오는 중…",
		loadingEarlier: "이전 질문을 불러오는 중…",
		loadFailed: "이전 질문을 불러오지 못했습니다.",
		retry: "다시 시도",
		noQuestions: "아직 질문이 없습니다.",
		noText: "(글 없음)",
		noBookmarks: "이 대화에는 북마크가 없습니다.",
		bookmarksHint:
			"답변 아래의 북마크 버튼을 누르면 그 답변이 저장됩니다. 답변의 글을 먼저 선택하고 누르면 그 구절이 저장됩니다.",
		addBookmark: "북마크",
		removeBookmark: "북마크 지우기",
		bookmarkAnswer: "이 답변이나 선택한 글을 북마크",
		tooMany: "북마크가 너무 많습니다. 몇 개를 먼저 지워 주세요.",
	},
});
