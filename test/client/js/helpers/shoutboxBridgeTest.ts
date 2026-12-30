import {expect} from "chai";
import {parser, parseReplyContext} from "../../../../client/js/helpers/shoutbox-bridge/parser.js";
import type {SharedMsg} from "../../../../shared/types/msg.js";

function msg(nick: string, text: string, extra: Partial<SharedMsg> = {}): SharedMsg {
	return {id: 1, time: new Date(0), users: [], from: {nick, mode: ""}, text, ...extra};
}

describe("shoutbox-bridge parser", function () {
	it("should extract nick and content from a RocketHD message", function () {
		const result = parser(msg("GLaDOS", "🛰️alice: hello: world"));

		expect(result.from?.nick).to.equal("alice");
		expect(result.text).to.equal("hello: world");
	});

	it("should not merge the replied to nick into the sender", function () {
		const result = parser(msg("GLaDOS", "🛰️alice ↪ bob: hello: world"));

		expect(result.from?.nick).to.equal("alice");
		expect(result.text).to.equal("hello: world");
	});

	it("should leave messages from other users alone", function () {
		const original = msg("carol", "🛰️alice: hello");

		expect(parser(original)).to.equal(original);
	});
});

describe("shoutbox-bridge parseReplyContext", function () {
	it("should show the bridged user in the quote", function () {
		const result = parseReplyContext(
			msg("carol", "hey", {
				replyTo: "abc",
				replyToNick: "GLaDOS",
				replyToText: "🛰️alice ↪ bob: hello",
			})
		);

		expect(result.replyToNick).to.equal("alice");
		expect(result.replyToText).to.equal("hello");
		expect(result.from?.nick).to.equal("carol");
		expect(result.text).to.equal("hey");
	});

	it("should leave quotes of regular users alone", function () {
		const result = parseReplyContext(
			msg("carol", "hey", {replyTo: "abc", replyToNick: "dave", replyToText: "hello"})
		);

		expect(result.replyToNick).to.equal("dave");
		expect(result.replyToText).to.equal("hello");
	});
});
