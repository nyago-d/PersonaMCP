/**
 * 国際化対応エラーシステム
 * Internationalized error system for the Persona Injection MCP Server
 */

/**
 * サポートされる言語
 */
export type SupportedLanguage = 'ja' | 'en';

/**
 * エラーメッセージの多言語対応
 */
interface ErrorMessages {
  ja: string;
  en: string;
}

/**
 * エラーコードとメッセージのマッピング
 */
const ERROR_MESSAGES: Record<string, ErrorMessages> = {
  PERSONA_NOT_FOUND: {
    ja: 'ペルソナ「{personaId}」が見つかりません',
    en: 'Persona with ID \'{personaId}\' not found'
  },
  INVALID_PERSONA_DEFINITION: {
    ja: '無効なペルソナ定義: {details}',
    en: 'Invalid persona definition: {details}'
  },
  STORAGE_ERROR: {
    ja: 'ストレージエラー: {details}',
    en: 'Storage error: {details}'
  },
  MCP_PROTOCOL_ERROR: {
    ja: 'MCPプロトコルエラー: {details}',
    en: 'MCP protocol error: {details}'
  },
  SESSION_NOT_FOUND: {
    ja: 'セッション「{sessionId}」が見つかりません',
    en: 'Session with ID \'{sessionId}\' not found'
  },
  INVALID_SESSION_STATE: {
    ja: '無効なセッション状態: {details}',
    en: 'Invalid session state: {details}'
  },
  VALIDATION_ERROR: {
    ja: '検証エラー: {details}',
    en: 'Validation error: {details}'
  },
  SECURITY_VIOLATION: {
    ja: 'セキュリティ違反: {details}',
    en: 'Security violation: {details}'
  },
  RATE_LIMIT_EXCEEDED: {
    ja: 'レート制限を超過しました: {details}',
    en: 'Rate limit exceeded: {details}'
  },
  CONTEXT_ENGINE_ERROR: {
    ja: 'コンテキストエンジンエラー: {details}',
    en: 'Context engine error: {details}'
  },
  SUGGESTION_ENGINE_ERROR: {
    ja: '提案エンジンエラー: {details}',
    en: 'Suggestion engine error: {details}'
  },
  PERSONA_COMPARISON_ERROR: {
    ja: 'ペルソナ比較エラー: {details}',
    en: 'Persona comparison error: {details}'
  }
};

/**
 * 現在の言語設定（環境変数またはデフォルト）
 */
let currentLanguage: SupportedLanguage = (process.env.PERSONA_LANG as SupportedLanguage) || 'ja';

/**
 * 言語設定を変更
 */
export function setLanguage(language: SupportedLanguage): void {
  currentLanguage = language;
}

/**
 * 現在の言語設定を取得
 */
export function getCurrentLanguage(): SupportedLanguage {
  return currentLanguage;
}

/**
 * エラーメッセージをフォーマット
 */
function formatErrorMessage(
  errorCode: string, 
  params: Record<string, string> = {},
  language: SupportedLanguage = currentLanguage
): string {
  const messages = ERROR_MESSAGES[errorCode];
  if (!messages) {
    return `Unknown error code: ${errorCode}`;
  }

  let message = messages[language] || messages.en;
  
  // パラメータを置換
  Object.entries(params).forEach(([key, value]) => {
    message = message.replace(new RegExp(`\\{${key}\\}`, 'g'), value);
  });

  return message;
}

/**
 * ベースエラークラス
 */
export abstract class PersonaError extends Error {
  public readonly errorCode: string;
  public readonly timestamp: Date;
  public readonly language: SupportedLanguage;
  public readonly details?: Record<string, any>;

  constructor(
    errorCode: string,
    params: Record<string, string> = {},
    details?: Record<string, any>,
    language: SupportedLanguage = currentLanguage
  ) {
    const message = formatErrorMessage(errorCode, params, language);
    super(message);
    
    this.errorCode = errorCode;
    this.timestamp = new Date();
    this.language = language;
    this.details = details;
    this.name = this.constructor.name;

    // スタックトレースを正しく設定
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, this.constructor);
    }
  }

  /**
   * エラーを別の言語で取得
   */
  getMessageInLanguage(language: SupportedLanguage): string {
    const params = this.extractParamsFromMessage();
    return formatErrorMessage(this.errorCode, params, language);
  }

  /**
   * エラーの詳細情報を取得
   */
  getErrorInfo(): {
    code: string;
    message: string;
    timestamp: Date;
    language: SupportedLanguage;
    details?: Record<string, any>;
  } {
    return {
      code: this.errorCode,
      message: this.message,
      timestamp: this.timestamp,
      language: this.language,
      details: this.details
    };
  }

  /**
   * メッセージからパラメータを抽出（簡易実装）
   */
  private extractParamsFromMessage(): Record<string, string> {
    // PersonaNotFoundErrorの場合の特別処理
    if (this.errorCode === 'PERSONA_NOT_FOUND') {
      const match = this.message.match(/ペルソナ「(.+?)」が見つかりません|Persona with ID '(.+?)' not found/);
      if (match) {
        return { personaId: match[1] || match[2] };
      }
    }
    
    // その他のエラーの場合の汎用処理
    const params: Record<string, string> = {};
    const detailsMatch = this.message.match(/: (.+)$/);
    if (detailsMatch) {
      params.details = detailsMatch[1];
    }
    
    return params;
  }
}

/**
 * ペルソナが見つからないエラー
 */
export class PersonaNotFoundError extends PersonaError {
  constructor(
    personaId: string, 
    details?: Record<string, any>,
    language: SupportedLanguage = currentLanguage
  ) {
    super('PERSONA_NOT_FOUND', { personaId }, details, language);
  }
}

/**
 * 無効なペルソナ定義エラー
 */
export class InvalidPersonaDefinitionError extends PersonaError {
  constructor(
    details: string,
    additionalDetails?: Record<string, any>,
    language: SupportedLanguage = currentLanguage
  ) {
    super('INVALID_PERSONA_DEFINITION', { details }, additionalDetails, language);
  }
}

/**
 * ストレージエラー
 */
export class StorageError extends PersonaError {
  constructor(
    details: string,
    additionalDetails?: Record<string, any>,
    language: SupportedLanguage = currentLanguage
  ) {
    super('STORAGE_ERROR', { details }, additionalDetails, language);
  }
}

/**
 * MCPプロトコルエラー
 */
export class MCPProtocolError extends PersonaError {
  constructor(
    details: string,
    additionalDetails?: Record<string, any>,
    language: SupportedLanguage = currentLanguage
  ) {
    super('MCP_PROTOCOL_ERROR', { details }, additionalDetails, language);
  }
}

/**
 * セッションが見つからないエラー
 */
export class SessionNotFoundError extends PersonaError {
  constructor(
    sessionId: string,
    details?: Record<string, any>,
    language: SupportedLanguage = currentLanguage
  ) {
    super('SESSION_NOT_FOUND', { sessionId }, details, language);
  }
}

/**
 * 無効なセッション状態エラー
 */
export class InvalidSessionStateError extends PersonaError {
  constructor(
    details: string,
    additionalDetails?: Record<string, any>,
    language: SupportedLanguage = currentLanguage
  ) {
    super('INVALID_SESSION_STATE', { details }, additionalDetails, language);
  }
}

/**
 * バリデーションエラー
 */
export class ValidationError extends PersonaError {
  public readonly field?: string;
  public readonly value?: any;
  public readonly constraint?: string;

  constructor(
    details: string,
    field?: string,
    value?: any,
    constraint?: string,
    language: SupportedLanguage = currentLanguage
  ) {
    super('VALIDATION_ERROR', { details }, { field, value, constraint }, language);
    this.field = field;
    this.value = value;
    this.constraint = constraint;
  }
}

/**
 * セキュリティ違反エラー
 */
export class SecurityViolationError extends PersonaError {
  public readonly violationType: string;
  public readonly severity: 'low' | 'medium' | 'high' | 'critical';

  constructor(
    details: string,
    violationType: string,
    severity: 'low' | 'medium' | 'high' | 'critical' = 'medium',
    additionalDetails?: Record<string, any>,
    language: SupportedLanguage = currentLanguage
  ) {
    super('SECURITY_VIOLATION', { details }, { violationType, severity, ...additionalDetails }, language);
    this.violationType = violationType;
    this.severity = severity;
  }
}

/**
 * レート制限超過エラー
 */
export class RateLimitExceededError extends PersonaError {
  public readonly limit: number;
  public readonly window: number;
  public readonly retryAfter?: number;

  constructor(
    limit: number,
    window: number,
    retryAfter?: number,
    language: SupportedLanguage = currentLanguage
  ) {
    const details = `制限: ${limit}回/${window}秒`;
    super('RATE_LIMIT_EXCEEDED', { details }, { limit, window, retryAfter }, language);
    this.limit = limit;
    this.window = window;
    this.retryAfter = retryAfter;
  }
}

/**
 * コンテキストエンジンエラー
 */
export class ContextEngineError extends PersonaError {
  constructor(
    details: string,
    additionalDetails?: Record<string, any>,
    language: SupportedLanguage = currentLanguage
  ) {
    super('CONTEXT_ENGINE_ERROR', { details }, additionalDetails, language);
  }
}

/**
 * 提案エンジンエラー
 */
export class SuggestionEngineError extends PersonaError {
  constructor(
    details: string,
    additionalDetails?: Record<string, any>,
    language: SupportedLanguage = currentLanguage
  ) {
    super('SUGGESTION_ENGINE_ERROR', { details }, additionalDetails, language);
  }
}

/**
 * ペルソナ比較エラー
 */
export class PersonaComparisonError extends PersonaError {
  constructor(
    details: string,
    additionalDetails?: Record<string, any>,
    language: SupportedLanguage = currentLanguage
  ) {
    super('PERSONA_COMPARISON_ERROR', { details }, additionalDetails, language);
  }
}

/**
 * エラーハンドラーユーティリティ
 */
export class ErrorHandler {
  /**
   * エラーをログに記録
   */
  static logError(error: Error, context?: string): void {
    const timestamp = new Date().toISOString();
    const contextStr = context ? ` [${context}]` : '';
    
    if (error instanceof PersonaError) {
      console.error(`${timestamp}${contextStr} [${error.errorCode}] ${error.message}`);
      if (error.details) {
        console.error(`${timestamp}${contextStr} Details:`, JSON.stringify(error.details, null, 2));
      }
    } else {
      console.error(`${timestamp}${contextStr} [UNKNOWN_ERROR] ${error.message}`);
      console.error(`${timestamp}${contextStr} Stack:`, error.stack);
    }
  }

  /**
   * エラーを安全にMCPレスポンス用に変換
   */
  static toMCPError(error: Error): {
    code: string;
    message: string;
    details?: Record<string, any>;
  } {
    if (error instanceof PersonaError) {
      return {
        code: error.errorCode,
        message: error.message,
        details: error.details
      };
    }

    return {
      code: 'UNKNOWN_ERROR',
      message: error.message || 'An unknown error occurred'
    };
  }

  /**
   * エラーの重要度を判定
   */
  static getErrorSeverity(error: Error): 'low' | 'medium' | 'high' | 'critical' {
    if (error instanceof SecurityViolationError) {
      return error.severity;
    }

    if (error instanceof PersonaError) {
      switch (error.errorCode) {
        case 'STORAGE_ERROR':
        case 'MCP_PROTOCOL_ERROR':
          return 'high';
        case 'PERSONA_NOT_FOUND':
        case 'SESSION_NOT_FOUND':
          return 'low';
        case 'INVALID_PERSONA_DEFINITION':
        case 'VALIDATION_ERROR':
          return 'medium';
        default:
          return 'medium';
      }
    }

    return 'medium';
  }

  /**
   * エラーが再試行可能かどうかを判定
   */
  static isRetryable(error: Error): boolean {
    if (error instanceof PersonaError) {
      switch (error.errorCode) {
        case 'STORAGE_ERROR':
        case 'MCP_PROTOCOL_ERROR':
        case 'RATE_LIMIT_EXCEEDED':
          return true;
        case 'PERSONA_NOT_FOUND':
        case 'INVALID_PERSONA_DEFINITION':
        case 'VALIDATION_ERROR':
        case 'SECURITY_VIOLATION':
          return false;
        default:
          return false;
      }
    }

    return false;
  }
}

/**
 * エラー統計収集
 */
export class ErrorStats {
  private static errorCounts: Map<string, number> = new Map();
  private static lastReset: Date = new Date();

  /**
   * エラーを記録
   */
  static recordError(error: Error): void {
    const errorCode = error instanceof PersonaError ? error.errorCode : 'UNKNOWN_ERROR';
    const currentCount = this.errorCounts.get(errorCode) || 0;
    this.errorCounts.set(errorCode, currentCount + 1);
  }

  /**
   * エラー統計を取得
   */
  static getStats(): {
    errorCounts: Record<string, number>;
    totalErrors: number;
    lastReset: Date;
    uptime: number;
  } {
    const errorCounts: Record<string, number> = {};
    let totalErrors = 0;

    for (const [code, count] of this.errorCounts.entries()) {
      errorCounts[code] = count;
      totalErrors += count;
    }

    return {
      errorCounts,
      totalErrors,
      lastReset: this.lastReset,
      uptime: Math.max(1, Date.now() - this.lastReset.getTime()) // 最低1msを保証
    };
  }

  /**
   * 統計をリセット
   */
  static resetStats(): void {
    this.errorCounts.clear();
    this.lastReset = new Date();
  }
}

// 既存のエラークラスとの互換性のためのエクスポート
export {
  PersonaNotFoundError as LegacyPersonaNotFoundError,
  InvalidPersonaDefinitionError as LegacyInvalidPersonaDefinitionError,
  StorageError as LegacyStorageError,
  MCPProtocolError as LegacyMCPProtocolError
};