/**
 * Structured Logger for Challenge Generation Process
 * 
 * Provides detailed logging for troubleshooting and analysis.
 */

export enum LogLevel {
  DEBUG = 'DEBUG',
  INFO = 'INFO',
  WARN = 'WARN',
  ERROR = 'ERROR',
}

export enum LogCategory {
  CONVERSATION = 'CONVERSATION',
  RESEARCH = 'RESEARCH',
  LLM = 'LLM',
  GENERATION = 'GENERATION',
  DATABASE = 'DATABASE',
  API = 'API',
  SCORING = 'SCORING',
  VALIDATION = 'VALIDATION',
  REALTIME = 'REALTIME',
  GAMEPLAY = 'GAMEPLAY',
}

export interface LogEntry {
  timestamp: string
  level: LogLevel
  category: LogCategory
  sessionId?: string
  step: string
  message: string
  data?: Record<string, unknown>
  duration?: number // milliseconds
  error?: {
    message: string
    stack?: string
    code?: string
  }
}

class ChallengeLogger {
  private logs: LogEntry[] = []
  private maxLogs = 1000 // Keep last 1000 logs in memory

  /**
   * Log an entry
   */
  private log(
    level: LogLevel,
    category: LogCategory,
    step: string,
    message: string,
    options?: {
      sessionId?: string
      data?: Record<string, unknown>
      duration?: number
      error?: Error
    }
  ): void {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      category,
      step,
      message,
      sessionId: options?.sessionId,
      data: options?.data,
      duration: options?.duration,
      error: options?.error
        ? {
            message: options.error.message,
            stack: options.error.stack,
            code: (options.error as any).code,
          }
        : undefined,
    }

    // Add to in-memory logs
    this.logs.push(entry)
    if (this.logs.length > this.maxLogs) {
      this.logs.shift() // Remove oldest log
    }

    // Console output with formatting
    const prefix = `[${entry.timestamp}] [${level}] [${category}] [${step}]`
    const sessionPrefix = entry.sessionId ? `[${entry.sessionId.substring(0, 12)}...]` : ''
    
    const logMessage = `${prefix} ${sessionPrefix} ${message}`
    
    if (entry.duration) {
      console.log(`${logMessage} (${entry.duration}ms)`)
    } else {
      console.log(logMessage)
    }

    if (entry.data && Object.keys(entry.data).length > 0) {
      console.log('  Data:', JSON.stringify(entry.data, null, 2))
    }

    if (entry.error) {
      console.error('  Error:', entry.error.message)
      if (entry.error.stack && level === LogLevel.ERROR) {
        console.error('  Stack:', entry.error.stack)
      }
    }
  }

  /**
   * Debug log
   */
  debug(
    category: LogCategory,
    step: string,
    message: string,
    options?: {
      sessionId?: string
      data?: Record<string, unknown>
    }
  ): void {
    this.log(LogLevel.DEBUG, category, step, message, options)
  }

  /**
   * Info log
   */
  info(
    category: LogCategory,
    step: string,
    message: string,
    options?: {
      sessionId?: string
      data?: Record<string, unknown>
      duration?: number
    }
  ): void {
    this.log(LogLevel.INFO, category, step, message, options)
  }

  /**
   * Warning log
   */
  warn(
    category: LogCategory,
    step: string,
    message: string,
    options?: {
      sessionId?: string
      data?: Record<string, unknown>
      error?: Error
    }
  ): void {
    this.log(LogLevel.WARN, category, step, message, options)
  }

  /**
   * Error log
   */
  error(
    category: LogCategory,
    step: string,
    message: string,
    options?: {
      sessionId?: string
      data?: Record<string, unknown>
      error?: Error
      duration?: number
    }
  ): void {
    this.log(LogLevel.ERROR, category, step, message, options)
  }

  /**
   * Get logs for a specific session
   */
  getSessionLogs(sessionId: string): LogEntry[] {
    return this.logs.filter((log) => log.sessionId === sessionId)
  }

  /**
   * Get logs by category
   */
  getCategoryLogs(category: LogCategory): LogEntry[] {
    return this.logs.filter((log) => log.category === category)
  }

  /**
   * Get logs by level
   */
  getLevelLogs(level: LogLevel): LogEntry[] {
    return this.logs.filter((log) => log.level === level)
  }

  /**
   * Get all logs
   */
  getAllLogs(): LogEntry[] {
    return [...this.logs]
  }

  /**
   * Get recent logs (last N entries)
   */
  getRecentLogs(count: number = 50): LogEntry[] {
    return this.logs.slice(-count)
  }

  /**
   * Clear all logs
   */
  clear(): void {
    this.logs = []
  }

  /**
   * Export logs as JSON
   */
  exportLogs(sessionId?: string): string {
    const logsToExport = sessionId ? this.getSessionLogs(sessionId) : this.logs
    return JSON.stringify(logsToExport, null, 2)
  }

  /**
   * Get summary statistics
   */
  getSummary(sessionId?: string): {
    total: number
    byLevel: Record<LogLevel, number>
    byCategory: Record<LogCategory, number>
    errors: LogEntry[]
    warnings: LogEntry[]
    averageDuration?: number
  } {
    const logs = sessionId ? this.getSessionLogs(sessionId) : this.logs

    const byLevel: Record<LogLevel, number> = {
      [LogLevel.DEBUG]: 0,
      [LogLevel.INFO]: 0,
      [LogLevel.WARN]: 0,
      [LogLevel.ERROR]: 0,
    }

    const byCategory: Record<LogCategory, number> = {
      [LogCategory.CONVERSATION]: 0,
      [LogCategory.RESEARCH]: 0,
      [LogCategory.LLM]: 0,
      [LogCategory.GENERATION]: 0,
      [LogCategory.DATABASE]: 0,
      [LogCategory.API]: 0,
      [LogCategory.SCORING]: 0,
      [LogCategory.VALIDATION]: 0,
      [LogCategory.REALTIME]: 0,
      [LogCategory.GAMEPLAY]: 0,
    }

    const errors: LogEntry[] = []
    const warnings: LogEntry[] = []
    let totalDuration = 0
    let durationCount = 0

    logs.forEach((log) => {
      byLevel[log.level]++
      byCategory[log.category]++

      if (log.level === LogLevel.ERROR) {
        errors.push(log)
      } else if (log.level === LogLevel.WARN) {
        warnings.push(log)
      }

      if (log.duration) {
        totalDuration += log.duration
        durationCount++
      }
    })

    return {
      total: logs.length,
      byLevel,
      byCategory,
      errors,
      warnings,
      averageDuration: durationCount > 0 ? totalDuration / durationCount : undefined,
    }
  }
}

// Singleton instance
export const logger = new ChallengeLogger()

/**
 * Helper to measure execution time
 */
export function measureTime<T>(
  category: LogCategory,
  step: string,
  fn: () => Promise<T>,
  options?: { sessionId?: string; data?: Record<string, unknown> }
): Promise<T> {
  const startTime = Date.now()
  return fn()
    .then((result) => {
      const duration = Date.now() - startTime
      logger.info(category, step, 'Completed successfully', {
        ...options,
        duration,
      })
      return result
    })
    .catch((error) => {
      const duration = Date.now() - startTime
      logger.error(category, step, 'Failed', {
        ...options,
        duration,
        error: error instanceof Error ? error : new Error(String(error)),
      })
      throw error
    })
}
