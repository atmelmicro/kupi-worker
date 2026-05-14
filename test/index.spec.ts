import {
	env,
	createExecutionContext,
	waitOnExecutionContext,
	SELF,
} from "cloudflare:test";
import { afterEach, describe, expect, it, vi } from "vitest";
import worker from "../src/index";

// For now, you'll need to do something like this to get a correctly-typed
// `Request` to pass to `worker.fetch()`.
const IncomingRequest = Request<unknown, IncomingRequestCfProperties>;

describe("proxy worker", () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("forwards the request to the upstream origin", async () => {
		const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(async () => {
			return new Response("ok", {
				status: 201,
				headers: {
					"content-type": "text/plain",
				},
			});
		});
		const request = new IncomingRequest("http://example.com/catalog/items?limit=10", {
			method: "POST",
			headers: {
				"content-type": "application/json",
				"x-custom-header": "keep-me",
			},
			body: JSON.stringify({ search: "coffee" }),
		});

		const response = await worker.fetch(request);

		expect(fetchSpy).toHaveBeenCalledTimes(1);
		const forwardedRequest = fetchSpy.mock.calls[0][0] as Request;
		expect(forwardedRequest.url).toBe("https://otto-api.kupi.cz/catalog/items?limit=10");
		expect(forwardedRequest.method).toBe("POST");
		expect(await forwardedRequest.clone().text()).toBe('{"search":"coffee"}');
		expect(forwardedRequest.headers.get("Accept")).toBe("application/json");
		expect(forwardedRequest.headers.get("Authorization")).toBe(
			"Basic YXBpOnluNTBLaTA2bFo5SDAwbHIzSkJD",
		);
		expect(forwardedRequest.headers.get("Cookie")).toBe("SRV_ID=kupi-www3");
		expect(forwardedRequest.headers.get("Priority")).toBe("u=3, i");
		expect(forwardedRequest.headers.get("Accept-Language")).toBe("cs-CZ,cs;q=0.9");
		expect(forwardedRequest.headers.get("Accept-Encoding")).toBe("gzip, deflate, br");
		expect(forwardedRequest.headers.get("User-Device-Id")).toBe(
			"3916c692-8c35-41dd-b782-5b30d993b3a9",
		);
		expect(forwardedRequest.headers.get("User-Agent")).toBe("iOS");
		expect(forwardedRequest.headers.get("User-Lang")).toBe("cs");
		expect(forwardedRequest.headers.get("X-Appversion")).toBe("3.0.12");
		expect(forwardedRequest.headers.get("Connection")).toBe("keep-alive");
		expect(await response.text()).toBe("ok");
		expect(response.status).toBe(201);
	});

	it("proxies through SELF in integration style", async () => {
		const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(async () => {
			return new Response("integration-ok", {
				status: 200,
			});
		});

		const response = await SELF.fetch("https://example.com/health?check=1");

		expect(fetchSpy).toHaveBeenCalledTimes(1);
		const forwardedRequest = fetchSpy.mock.calls[0][0] as Request;
		expect(forwardedRequest.url).toBe("https://otto-api.kupi.cz/health?check=1");
		expect(await response.text()).toBe("integration-ok");
	});
});
