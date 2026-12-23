// Declares the bookmarks, so the server keeps them.

import { defineFacet } from "@earendil-works/pi-roam/v1";
import { Preferences } from "@earendil-works/pi-roam/v1/server/preferences";
import { Bookmarks } from "./bookmarks.ts";

export default defineFacet((_host, self) => {
	self.contribute(Preferences, [Bookmarks]);
});
