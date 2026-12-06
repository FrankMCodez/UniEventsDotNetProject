import { describe, it, expect, vi, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import useIdleTimeout from "./useIdleTimeout";

describe("useIdleTimeout (Mohammed - E3 sessions)", () => {
    afterEach(() => vi.useRealTimers());

    it("warns after 13 minutes and signs out after 15 minutes without activity", () => {
        vi.useFakeTimers();
        const onTimeout = vi.fn();
        const { result } = renderHook(() => useIdleTimeout({ enabled: true, onTimeout }));

        act(() => vi.advanceTimersByTime(13 * 60 * 1000 + 1000));
        expect(result.current.warning).toBe(true);
        expect(result.current.secondsLeft).toBeLessThanOrEqual(120);

        act(() => vi.advanceTimersByTime(2 * 60 * 1000));
        expect(onTimeout).toHaveBeenCalledTimes(1);
    });

    it("activity resets the timer", () => {
        vi.useFakeTimers();
        const onTimeout = vi.fn();
        const { result } = renderHook(() => useIdleTimeout({ enabled: true, onTimeout }));
        act(() => vi.advanceTimersByTime(12 * 60 * 1000));
        act(() => window.dispatchEvent(new Event("keydown")));
        act(() => vi.advanceTimersByTime(12 * 60 * 1000));
        expect(result.current.warning).toBe(false);
        expect(onTimeout).not.toHaveBeenCalled();
    });

    it("does nothing for visitors who are not signed in", () => {
        vi.useFakeTimers();
        const onTimeout = vi.fn();
        renderHook(() => useIdleTimeout({ enabled: false, onTimeout }));
        act(() => vi.advanceTimersByTime(20 * 60 * 1000));
        expect(onTimeout).not.toHaveBeenCalled();
    });
});