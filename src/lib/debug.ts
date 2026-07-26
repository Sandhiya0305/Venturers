/**
 * Debug utility for development logging
 * Logs errors only in development mode
 */
export function debugLog(label: string, data: any) {
    if (process.env.NODE_ENV === "development") {
        console.log(`[${label}]`, data);
    }
}

export function debugError(label: string, error: any) {
    if (process.env.NODE_ENV === "development") {
        console.error(`[${label}]`, error);
    }
}
