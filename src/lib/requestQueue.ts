export type RequestQueue = <T>(task: (signal: AbortSignal) => Promise<T>, signal: AbortSignal) => Promise<T>;

/**
 * 建立一個依序執行的請求佇列：同一個佇列中的請求一次只會跑一個，
 * 前一個完成（成功或失敗）後才開始下一個。已被 abort 的任務會直接略過。
 */
export function createRequestQueue(): RequestQueue {
    let tail: Promise<unknown> = Promise.resolve();

    return function enqueue<T>(task: (signal: AbortSignal) => Promise<T>, signal: AbortSignal): Promise<T> {
        const run = tail.then(() => {
            if (signal.aborted) throw new DOMException("Aborted", "AbortError");
            return task(signal);
        });
        tail = run.catch(() => undefined);
        return run;
    };
}
