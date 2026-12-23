// The outline pane's name on the page: a side entry of a session view (`useSessionSide().open(OutlinePane)`).

import { plugin } from "@earendil-works/pi-roam/v1/web";

const outlineWeb = plugin("anarcher.session-outline");

/** The outline pane, a side entry of `SessionParts` with no piece of its own in the address. */
export const OutlinePane = outlineWeb.sidePart<undefined>("pane");
