import { describe, expect, it } from "vitest";
import { createRequestQueue } from "./requestQueue";

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe("createRequestQueue", () => {
    it("同一個佇列的請求依序執行，不會同時進行", async () => {
        const queue = createRequestQueue();
        const log: string[] = [];
        let running = 0;
        let maxRunning = 0;

        const task = (name: string, ms: number) => async () => {
            running += 1;
            maxRunning = Math.max(maxRunning, running);
            log.push(`start ${name}`);
            await delay(ms);
            log.push(`end ${name}`);
            running -= 1;
            return name;
        };

        const signal = new AbortController().signal;
        const results = await Promise.all([queue(task("a", 20), signal), queue(task("b", 5), signal), queue(task("c", 1), signal)]);

        expect(results).toEqual(["a", "b", "c"]);
        expect(maxRunning).toBe(1);
        expect(log).toEqual(["start a", "end a", "start b", "end b", "start c", "end c"]);
    });

    it("前一個失敗不影響後面的請求", async () => {
        const queue = createRequestQueue();
        const signal = new AbortController().signal;

        const failed = queue(async () => {
            throw new Error("boom");
        }, signal);
        const next = queue(async () => "ok", signal);

        await expect(failed).rejects.toThrow("boom");
        await expect(next).resolves.toBe("ok");
    });

    it("排隊中被 abort 的請求不會執行", async () => {
        const queue = createRequestQueue();
        const controller = new AbortController();
        let ran = false;

        const first = queue(() => delay(10), new AbortController().signal);
        const skipped = queue(async () => {
            ran = true;
        }, controller.signal);
        controller.abort();

        await first;
        await expect(skipped).rejects.toMatchObject({ name: "AbortError" });
        expect(ran).toBe(false);
    });

    it("不同佇列互不影響", async () => {
        const a = createRequestQueue();
        const b = createRequestQueue();
        const signal = new AbortController().signal;
        let running = 0;
        let maxRunning = 0;
        const task = async () => {
            running += 1;
            maxRunning = Math.max(maxRunning, running);
            await delay(10);
            running -= 1;
        };

        await Promise.all([a(task, signal), b(task, signal)]);
        expect(maxRunning).toBe(2);
    });
});
