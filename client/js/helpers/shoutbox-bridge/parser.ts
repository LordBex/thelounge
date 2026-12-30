import type {SharedMsg} from "../../../../shared/types/msg";
import {toRaw} from "vue";
import {matchers} from "./matchers";

/**
 * Parse message aganst `Matchers` and edit the Nick and Content based on `transform` results
 */
export function parser(originalMessage: SharedMsg) {
	const originalSender = originalMessage.from?.nick?.toLowerCase();

	if (!originalMessage.text || !originalSender) return originalMessage;

	const matcher = matchers.find((m) => {
		if (m.type === "basic") return m.matches.includes(originalSender);
		if (m.type === "advanced") return m.matches(originalSender);
	});
	if (!matcher) return originalMessage;

	const edit = matcher.transform(originalMessage);
	if (!edit || !edit.nick) return originalMessage;

	const message = structuredClone(toRaw(originalMessage));
	message.text = edit.content ?? message.text;
	message.from = {
		...message.from!,
		nick: sanitizeNick(edit.nick),
		mode: "",
		shoutbox: true,
		original_nick: originalSender,
	};

	return message;
}

/**
 * Apply the same formatting to the quoted parent of a reply, so the quote shows
 * the bridged user instead of the bridge bot
 */
export function parseReplyContext<T extends SharedMsg>(message: T): T {
	if (!message.replyToNick || !message.replyToText) return message;

	const parent = parser({
		id: message.id,
		time: message.time,
		users: [],
		from: {nick: message.replyToNick, mode: ""},
		text: message.replyToText,
	});

	return {...message, replyToNick: parent.from?.nick, replyToText: parent.text};
}

/**
 * Helper to remove invalid chars from nick string
 */
function sanitizeNick(nick: string) {
	return nick.replaceAll(/[^0-9a-z_-|]/gi, "");
}
