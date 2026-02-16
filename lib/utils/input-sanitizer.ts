/**
 * Input Sanitization and Validation
 * 
 * Prevents XSS, prompt injection, and other security vulnerabilities
 * in user-provided input.
 */

export interface SanitizeOptions {
    maxLength?: number // Maximum length (default: 1000)
    allowedChars?: RegExp // Regex for allowed characters
    blockScripts?: boolean // Block script tags and event handlers
    blockHTML?: boolean // Strip all HTML tags
    trim?: boolean // Trim whitespace (default: true)
}

const DEFAULT_OPTIONS: Required<SanitizeOptions> = {
    maxLength: 1000,
    allowedChars: /^[\s\S]*$/, // Allow all by default, can be restricted
    blockScripts: true,
    blockHTML: false, // Allow HTML by default, but sanitize dangerous parts
    trim: true,
}

/**
 * Sanitize user input to prevent XSS and prompt injection
 * 
 * @param input - User input string
 * @param options - Sanitization options
 * @returns Sanitized string
 */
export function sanitizeInput(input: string, options: SanitizeOptions = {}): string {
    const opts = { ...DEFAULT_OPTIONS, ...options }
    let sanitized = input

    // Trim whitespace
    if (opts.trim) {
        sanitized = sanitized.trim()
    }

    // Check length
    if (sanitized.length > opts.maxLength) {
        throw new Error(`Input exceeds maximum length of ${opts.maxLength} characters`)
    }

    // Block script tags and event handlers (XSS prevention)
    if (opts.blockScripts) {
        // Remove <script> tags and their content
        sanitized = sanitized.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
        
        // Remove event handlers (onclick, onerror, etc.)
        sanitized = sanitized.replace(/\s*on\w+\s*=\s*["'][^"']*["']/gi, '')
        sanitized = sanitized.replace(/\s*on\w+\s*=\s*[^\s>]*/gi, '')
        
        // Remove javascript: protocol
        sanitized = sanitized.replace(/javascript:/gi, '')
        
        // Remove data: URLs that could be used for XSS
        sanitized = sanitized.replace(/data:text\/html/gi, '')
    }

    // Strip all HTML if requested
    if (opts.blockHTML) {
        sanitized = sanitized.replace(/<[^>]+>/g, '')
    }

    // Validate allowed characters
    if (opts.allowedChars && !opts.allowedChars.test(sanitized)) {
        throw new Error('Input contains invalid characters')
    }

    return sanitized
}

/**
 * Validate message input for conversation
 * 
 * @param message - User message
 * @returns Sanitized message
 * @throws Error if validation fails
 */
export function validateMessage(message: unknown): string {
    // Type check
    if (typeof message !== 'string') {
        throw new Error('Message must be a string')
    }

    // Basic validation
    if (message.length === 0) {
        throw new Error('Message cannot be empty')
    }

    // Sanitize with strict options for messages
    return sanitizeInput(message, {
        maxLength: 1000,
        blockScripts: true,
        blockHTML: false, // Allow basic formatting, but sanitize dangerous parts
        trim: true,
    })
}

/**
 * Sanitize input for LLM prompts
 * Prevents prompt injection attacks
 * 
 * @param input - User input to be sent to LLM
 * @returns Sanitized input safe for LLM
 */
export function sanitizeForLLM(input: string): string {
    let sanitized = input

    // Remove common prompt injection patterns
    // These patterns try to override system instructions
    const injectionPatterns = [
        /ignore\s+(previous|all|above)\s+(instructions?|prompts?|commands?)/gi,
        /forget\s+(previous|all|above)\s+(instructions?|prompts?|commands?)/gi,
        /system\s*:\s*you\s+are/gi,
        /assistant\s*:\s*you\s+are/gi,
        /\[INST\]|\[\/INST\]/gi, // Llama instruction format
        /<\|im_start\|>|<\|im_end\|>/gi, // ChatML format
    ]

    for (const pattern of injectionPatterns) {
        sanitized = sanitized.replace(pattern, '')
    }

    // Remove excessive newlines (could be used to hide injection)
    sanitized = sanitized.replace(/\n{10,}/g, '\n\n')

    // Trim again after sanitization
    sanitized = sanitized.trim()

    return sanitized
}

/**
 * Validate and sanitize topic input
 * 
 * @param topic - Challenge topic
 * @returns Sanitized topic
 * @throws Error if validation fails
 */
export function validateTopic(topic: unknown): string {
    if (typeof topic !== 'string') {
        throw new Error('Topic must be a string')
    }

    if (topic.length === 0) {
        throw new Error('Topic cannot be empty')
    }

    if (topic.length > 200) {
        throw new Error('Topic must be 200 characters or less')
    }

    return sanitizeInput(topic, {
        maxLength: 200,
        blockScripts: true,
        blockHTML: true, // Topics shouldn't have HTML
        trim: true,
    })
}
