import { getRouterParam, readBody } from "h3";

import { encryptCredentialPassword } from "~/server/utils/credentials";
import { requireReadableNoske } from "~/server/utils/noske";
import { checkNoskeCredential } from "~/server/utils/noske-credential-check";
import { requireUser } from "~/server/utils/user";
import { noskeCredentialSaveErrors } from "~/shared/noske-credential-feedback";

interface CredentialPayload {
	username: string;
	password: string;
}

function isCredentialPayload(value: unknown): value is CredentialPayload {
	return (
		typeof value === "object" &&
		value !== null &&
		"username" in value &&
		"password" in value &&
		typeof value.username === "string" &&
		typeof value.password === "string" &&
		value.username.trim().length > 0 &&
		value.password.length > 0
	);
}

export default defineEventHandler(async (event) => {
	const user = await requireUser(event);
	const instanceId = getRouterParam(event, "noskeInstanceId");
	const noske = await requireReadableNoske(instanceId, user);
	const payload = (await readBody(event)) as unknown;

	if (!isCredentialPayload(payload)) {
		throw createError({
			statusCode: 400,
			statusMessage: "invalid credential payload",
		});
	}

	if (noske.authentication !== "basic") {
		throw createError({ statusCode: 400, statusMessage: "NoSketch Basic authentication required" });
	}

	const username = payload.username.trim();
	const validation = await checkNoskeCredential(
		noske,
		`Basic ${btoa(`${username}:${payload.password}`)}`,
	);
	if (validation !== "accepted") {
		throw createError({
			statusCode: validation === "rejected" ? 401 : 502,
			statusMessage: "NoSketch credential verification failed",
			data: { code: noskeCredentialSaveErrors[validation] },
		});
	}

	const credentials = user.credentials;
	const existing = credentials.find(
		(credential) => credential.noskeinstance.toString() === noske._id.toString(),
	);
	const nextCredential = {
		noskeinstance: noske._id,
		username,
		password: encryptCredentialPassword(payload.password),
	};

	if (existing) {
		existing.username = nextCredential.username;
		existing.password = nextCredential.password;
	} else {
		credentials.push(nextCredential);
		user.credentials = credentials;
	}

	await user.save();

	return {
		noskeinstance: noske._id.toString(),
		noskeName: noske.name,
		username: nextCredential.username,
	};
});
