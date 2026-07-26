"use client";

import { useEffect } from "react";

/**
 * Global error handler component that suppresses API details in console
 * Prevents leaking Supabase URLs and other sensitive information
 */
export function ErrorHandler() {
  useEffect(() => {
    // Suppress API URL exposure in console
    if (typeof window !== "undefined") {
      // Store original console methods
      const originalError = console.error;
      const originalWarn = console.warn;

      // Regex pattern to detect API URLs
      const apiUrlPattern =
        /https?:\/\/[a-zA-Z0-9\-\.]+\.(supabase\.co|amazonaws\.com|cloudflare\.com)[^\s]*/g;

      const sanitize = (value: any): any => {
        if (typeof value === "string") {
          return value.replace(apiUrlPattern, "[API_URL_HIDDEN]");
        }
        if (typeof value === "object" && value !== null) {
          if (value.message && typeof value.message === "string") {
            return {
              ...value,
              message: value.message.replace(apiUrlPattern, "[API_URL_HIDDEN]"),
            };
          }
        }
        return value;
      };

      // Intercept console.error - only suppress API URLs, not our debug logs
      console.error = function (...args: any[]) {
        // Check if this contains API URLs
        const hasApiUrl = args.some((arg) =>
          typeof arg === "string" ? apiUrlPattern.test(arg) : false
        );

        if (hasApiUrl) {
          // Sanitize but still log in development
          if (process.env.NODE_ENV === "development") {
            const sanitized = args.map(sanitize);
            originalError.apply(console, sanitized);
          }
        } else {
          // No API URL, log normally (this includes our [Auth Error] messages)
          originalError.apply(console, args);
        }
      };

      // Intercept console.warn
      console.warn = function (...args: any[]) {
        // Check if this contains API URLs
        const hasApiUrl = args.some((arg) =>
          typeof arg === "string" ? apiUrlPattern.test(arg) : false
        );

        if (hasApiUrl) {
          // Sanitize but only in development
          if (process.env.NODE_ENV === "development") {
            const sanitized = args.map(sanitize);
            originalWarn.apply(console, sanitized);
          }
        } else {
          // No API URL, warn normally
          originalWarn.apply(console, args);
        }
      };

      return () => {
        // Restore original console methods on cleanup (shouldn't happen in practice)
        console.error = originalError;
        console.warn = originalWarn;
      };
    }
  }, []);

  return null;
}
