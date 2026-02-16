/**
 * Timeout Utilities
 * 
 * Helper functions to add timeouts to async operations
 */

/**
 * Add a timeout to a promise
 * 
 * @param promise - Promise to add timeout to
 * @param timeoutMs - Timeout in milliseconds
 * @param errorMessage - Custom error message (default: "Operation timed out")
 * @returns Promise that rejects if timeout is exceeded
 */
export function withTimeout<T>(
    promise: Promise<T>,
    timeoutMs: number,
    errorMessage = 'Operation timed out'
): Promise<T> {
    return Promise.race([
        promise,
        new Promise<T>((_, reject) => {
            setTimeout(() => {
                reject(new Error(`${errorMessage} (${timeoutMs}ms)`))
            }, timeoutMs)
        }),
    ])
}

/**
 * Timeout constants for different operations
 */
export const TIMEOUTS = {
    RESEARCH: 30 * 1000, // 30 seconds
    LLM_GENERATION: 60 * 1000, // 60 seconds
    EXTERNAL_API: 10 * 1000, // 10 seconds
    DATABASE: 5 * 1000, // 5 seconds
} as const
