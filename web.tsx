// The page: the outline pane in a session's "+" menu, its command, and the bookmark button under each answer.

import { defineFacet, Translations } from "@earendil-works/pi-roam/v1";
import { type Command, Components, command, componentOf, useCommand } from "@earendil-works/pi-roam/v1/web";
import { AnswerFoot, SessionParts, type SideCommandsProps, sidePart } from "@earendil-works/pi-roam/v1/web/transcript";
import { OutlineAnswerFoot } from "./answer-foot.tsx";
import { OutlinePane } from "./contract.web.ts";
import { OutlineIcon } from "./icons.tsx";
import { messages } from "./messages.ts";
import { OutlinePaneView } from "./outline-pane.tsx";
import { outlinePlugin } from "./plugin.ts";

const OpenOutline: Command = {
	id: outlinePlugin.id("open"),
	title: messages.message("open"),
	icon: OutlineIcon,
};

export default defineFacet((_host, self) => {
	self.contribute(SessionParts, [
		sidePart({
			token: OutlinePane,
			title: messages.message("title"),
			icon: OutlineIcon,
			component: OutlinePaneView,
			commands: OutlineCommands,
			// Hidden behind another tab it keeps what it read of the conversation.
			keepMounted: true,
		}),
	]);
	command(self, OpenOutline);
	self.contribute(Components, [componentOf(AnswerFoot, OutlineAnswerFoot, { replaces: true })]);
	self.contribute(Translations, messages.translations);
});

/** Opens the pane in the view around the focus. */
function OutlineCommands({ open }: SideCommandsProps<undefined>) {
	useCommand(OpenOutline, () => open());
	return null;
}
