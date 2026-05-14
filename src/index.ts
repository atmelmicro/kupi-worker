const upstreamOrigin = "https://otto-api.kupi.cz";

function buildUpstreamHeaders(request: Request): Headers {
	const headers = new Headers(request.headers);

	headers.set("Accept", "application/json");
	headers.set(
		"Authorization",
		"Basic YXBpOnluNTBLaTA2bFo5SDAwbHIzSkJD",
	);
	headers.set("Cookie", "SRV_ID=kupi-www3");
	headers.set("Priority", "u=3, i");
	headers.set("Accept-Language", "cs-CZ,cs;q=0.9");
	headers.set("Accept-Encoding", "gzip, deflate, br");
	headers.set("User-Device-Id", "3916c692-8c35-41dd-b782-5b30d993b3a9");
	headers.set("User-Agent", "iOS");
	headers.set("User-Lang", "cs");
	headers.set("X-Appversion", "3.0.12");
	headers.set("Connection", "keep-alive");

	return headers;
}

export default {
	async fetch(request): Promise<Response> {
		const incomingUrl = new URL(request.url);
		const upstreamUrl = new URL(incomingUrl.pathname + incomingUrl.search, upstreamOrigin);
		const headers = buildUpstreamHeaders(request);
		const body = request.method === "GET" || request.method === "HEAD" ? undefined : request.body;

		const upstreamRequest = new Request(upstreamUrl, {
			method: request.method,
			headers,
			body,
			redirect: "manual",
		});

		return fetch(upstreamRequest);
	},
} satisfies ExportedHandler<Env>;
