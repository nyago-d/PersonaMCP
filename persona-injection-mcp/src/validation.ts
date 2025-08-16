/**
 * 入力検証とセキュリティ機能
 * Input validation and security features for the Persona Injection MCP Server
 */

import { Persona } from './types';
import { ValidationError, SecurityViolationError } from './errors';

/**
 * バリデーションルール
 */
export interface ValidationRule<T = any> {
  name: string;
  validate: (value: T, context?: ValidationContext) => ValidationResult;
  message?: string;
}

/**
 * バリデーション結果
 */
export interface ValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
}

/**
 * バリデーションコンテキスト
 */
export interface ValidationContext {
  field?: string;
  parent?: any;
  path?: string[];
  options?: Record<string, any>;
}

/**
 * セキュリティ設定
 */
export interface SecurityConfig {
  maxStringLength: number;
  maxArrayLength: number;
  maxObjectDepth: number;
  allowedDomains: string[];
  blockedPatterns: RegExp[];
  rateLimits: {
    maxRequestsPerMinute: number;
    maxRequestsPerHour: number;
  };
}

/**
 * デフォルトセキュリティ設定
 */
const DEFAULT_SECURITY_CONFIG: SecurityConfig = {
  maxStringLength: 10000,
  maxArrayLength: 100,
  maxObjectDepth: 10,
  allowedDomains: [
    'science', 'business', 'creative', 'technology', 'education',
    'healthcare', 'finance', 'legal', 'philosophy', 'design'
  ],
  blockedPatterns: [
    /script\s*>/i,
    /<\s*iframe/i,
    /javascript:/i,
    /data:text\/html/i,
    /vbscript:/i,
    /on\w+\s*=/i,
    /eval\s*\(/i,
    /function\s*\(/i,
    /setTimeout\s*\(/i,
    /setInterval\s*\(/i
  ],
  rateLimits: {
    maxRequestsPerMinute: 60,
    maxRequestsPerHour: 1000
  }
};

/**
 * 基本バリデーションルール
 */
export class ValidationRules {
  /**
   * 必須フィールドのバリデーション
   */
  static required<T>(message?: string): ValidationRule<T> {
    return {
      name: 'required',
      message: message || 'このフィールドは必須です',
      validate: (value: T): ValidationResult => {
        const isValid = value !== null && value !== undefined && value !== '';
        return {
          isValid,
          errors: isValid ? [] : [message || 'このフィールドは必須です'],
          warnings: []
        };
      }
    };
  }

  /**
   * 文字列長のバリデーション
   */
  static stringLength(min?: number, max?: number, message?: string): ValidationRule<string> {
    return {
      name: 'stringLength',
      message: message || `文字列長は${min || 0}文字以上${max || '無制限'}文字以下である必要があります`,
      validate: (value: string): ValidationResult => {
        if (typeof value !== 'string') {
          return {
            isValid: false,
            errors: ['文字列である必要があります'],
            warnings: []
          };
        }

        const length = value.length;
        const errors: string[] = [];

        if (min !== undefined && length < min) {
          errors.push(`文字列長は${min}文字以上である必要があります（現在: ${length}文字）`);
        }

        if (max !== undefined && length > max) {
          errors.push(`文字列長は${max}文字以下である必要があります（現在: ${length}文字）`);
        }

        return {
          isValid: errors.length === 0,
          errors,
          warnings: []
        };
      }
    };
  }

  /**
   * 配列長のバリデーション
   */
  static arrayLength<T>(min?: number, max?: number, message?: string): ValidationRule<T[]> {
    return {
      name: 'arrayLength',
      message: message || `配列長は${min || 0}個以上${max || '無制限'}個以下である必要があります`,
      validate: (value: T[]): ValidationResult => {
        if (!Array.isArray(value)) {
          return {
            isValid: false,
            errors: ['配列である必要があります'],
            warnings: []
          };
        }

        const length = value.length;
        const errors: string[] = [];

        if (min !== undefined && length < min) {
          errors.push(`配列長は${min}個以上である必要があります（現在: ${length}個）`);
        }

        if (max !== undefined && length > max) {
          errors.push(`配列長は${max}個以下である必要があります（現在: ${length}個）`);
        }

        return {
          isValid: errors.length === 0,
          errors,
          warnings: []
        };
      }
    };
  }

  /**
   * パターンマッチングのバリデーション
   */
  static pattern(regex: RegExp, message?: string): ValidationRule<string> {
    return {
      name: 'pattern',
      message: message || 'パターンにマッチしません',
      validate: (value: string): ValidationResult => {
        if (typeof value !== 'string') {
          return {
            isValid: false,
            errors: ['文字列である必要があります'],
            warnings: []
          };
        }

        const isValid = regex.test(value);
        return {
          isValid,
          errors: isValid ? [] : [message || 'パターンにマッチしません'],
          warnings: []
        };
      }
    };
  }

  /**
   * 許可された値のバリデーション
   */
  static allowedValues<T>(allowedValues: T[], message?: string): ValidationRule<T> {
    return {
      name: 'allowedValues',
      message: message || `許可された値: ${allowedValues.join(', ')}`,
      validate: (value: T): ValidationResult => {
        const isValid = allowedValues.includes(value);
        return {
          isValid,
          errors: isValid ? [] : [message || `許可された値: ${allowedValues.join(', ')}`],
          warnings: []
        };
      }
    };
  }

  /**
   * オブジェクトの深度チェック
   */
  static objectDepth(maxDepth: number, message?: string): ValidationRule<any> {
    return {
      name: 'objectDepth',
      message: message || `オブジェクトの深度は${maxDepth}以下である必要があります`,
      validate: (value: any): ValidationResult => {
        const getDepth = (obj: any, currentDepth = 0): number => {
          if (currentDepth > maxDepth) return currentDepth;
          if (obj === null || typeof obj !== 'object') return currentDepth;
          
          let maxChildDepth = currentDepth;
          for (const key in obj) {
            if (obj.hasOwnProperty(key)) {
              const childDepth = getDepth(obj[key], currentDepth + 1);
              maxChildDepth = Math.max(maxChildDepth, childDepth);
            }
          }
          return maxChildDepth;
        };

        const depth = getDepth(value);
        const isValid = depth <= maxDepth;

        return {
          isValid,
          errors: isValid ? [] : [message || `オブジェクトの深度は${maxDepth}以下である必要があります（現在: ${depth}）`],
          warnings: []
        };
      }
    };
  }
}

/**
 * セキュリティバリデーター
 */
export class SecurityValidator {
  private config: SecurityConfig;

  constructor(config: Partial<SecurityConfig> = {}) {
    this.config = { ...DEFAULT_SECURITY_CONFIG, ...config };
  }

  /**
   * 悪意のあるコンテンツのチェック
   */
  checkMaliciousContent(input: string): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    // ブロックされたパターンのチェック
    for (const pattern of this.config.blockedPatterns) {
      if (pattern.test(input)) {
        errors.push(`セキュリティ違反: 禁止されたパターンが検出されました`);
        break;
      }
    }

    // 異常に長い文字列のチェック
    if (input.length > this.config.maxStringLength) {
      errors.push(`文字列が長すぎます（最大: ${this.config.maxStringLength}文字）`);
    }

    // 疑わしいエンコーディングのチェック
    if (this.containsSuspiciousEncoding(input)) {
      warnings.push('疑わしいエンコーディングが検出されました');
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings
    };
  }

  /**
   * ドメインの妥当性チェック
   */
  validateDomain(domain: string): ValidationResult {
    const normalizedDomain = domain.toLowerCase().trim();
    const isAllowed = this.config.allowedDomains.some(allowed => 
      normalizedDomain === allowed || normalizedDomain.includes(allowed)
    );

    return {
      isValid: isAllowed,
      errors: isAllowed ? [] : [`許可されていないドメインです: ${domain}`],
      warnings: []
    };
  }

  /**
   * 疑わしいエンコーディングの検出
   */
  private containsSuspiciousEncoding(input: string): boolean {
    // Base64エンコーディングの検出
    const base64Pattern = /^[A-Za-z0-9+/]*={0,2}$/;
    if (input.length > 100 && base64Pattern.test(input)) {
      return true;
    }

    // URLエンコーディングの過度な使用
    const urlEncodedCount = (input.match(/%[0-9A-Fa-f]{2}/g) || []).length;
    if (urlEncodedCount > input.length * 0.3) {
      return true;
    }

    // Unicode エスケープシーケンス
    const unicodeEscapeCount = (input.match(/\\u[0-9A-Fa-f]{4}/g) || []).length;
    if (unicodeEscapeCount > 10) {
      return true;
    }

    return false;
  }
}

/**
 * ペルソナバリデーター
 */
export class PersonaValidator {
  private securityValidator: SecurityValidator;

  constructor(securityConfig?: Partial<SecurityConfig>) {
    this.securityValidator = new SecurityValidator(securityConfig);
  }

  /**
   * ペルソナ定義の包括的バリデーション
   */
  validatePersona(persona: Partial<Persona>): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    // 基本フィールドのバリデーション
    const basicValidation = this.validateBasicFields(persona);
    errors.push(...basicValidation.errors);
    warnings.push(...basicValidation.warnings);

    // セキュリティチェック
    const securityValidation = this.validateSecurity(persona);
    errors.push(...securityValidation.errors);
    warnings.push(...securityValidation.warnings);

    // 構造的整合性のチェック
    const structuralValidation = this.validateStructuralIntegrity(persona);
    errors.push(...structuralValidation.errors);
    warnings.push(...structuralValidation.warnings);

    return {
      isValid: errors.length === 0,
      errors,
      warnings
    };
  }

  /**
   * 基本フィールドのバリデーション
   */
  private validateBasicFields(persona: Partial<Persona>): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    // 必須フィールドのチェック
    const requiredFields = ['name', 'domain', 'description', 'cognitive_patterns', 'biases', 'expertise_areas', 'thinking_prompts'];
    for (const field of requiredFields) {
      if (!persona[field as keyof Persona]) {
        errors.push(`必須フィールドが不足しています: ${field}`);
      }
    }

    // 名前のバリデーション
    if (persona.name) {
      const nameValidation = ValidationRules.stringLength(1, 100).validate(persona.name);
      errors.push(...nameValidation.errors);
    }

    // 説明のバリデーション
    if (persona.description) {
      const descValidation = ValidationRules.stringLength(10, 1000).validate(persona.description);
      errors.push(...descValidation.errors);
      
      if (persona.description.length < 20) {
        warnings.push('説明が短すぎます（20文字以上推奨）');
      }
    }

    // ドメインのバリデーション
    if (persona.domain) {
      const domainValidation = this.securityValidator.validateDomain(persona.domain);
      errors.push(...domainValidation.errors);
      warnings.push(...domainValidation.warnings);
    }

    // 認知パターンのバリデーション
    if (persona.cognitive_patterns) {
      const patternCount = Object.keys(persona.cognitive_patterns).length;
      if (patternCount < 1) {
        errors.push('少なくとも1つの認知パターンが必要です');
      } else if (patternCount > 10) {
        warnings.push('認知パターンが多すぎます（10個以下推奨）');
      }

      // 各パターンの値をチェック
      for (const [key, value] of Object.entries(persona.cognitive_patterns)) {
        if (typeof value !== 'string' || value.length < 5) {
          errors.push(`認知パターン「${key}」の説明が短すぎます`);
        }
      }
    }

    // バイアスのバリデーション
    if (persona.biases) {
      const biasValidation = ValidationRules.arrayLength(0, 10).validate(persona.biases);
      errors.push(...biasValidation.errors);
      
      if (persona.biases.length === 0) {
        warnings.push('バイアスが定義されていません（1つ以上推奨）');
      }
    }

    // 専門領域のバリデーション
    if (persona.expertise_areas) {
      const expertiseValidation = ValidationRules.arrayLength(1, 15).validate(persona.expertise_areas);
      errors.push(...expertiseValidation.errors);
    }

    // 思考プロンプトのバリデーション
    if (persona.thinking_prompts) {
      if (!persona.thinking_prompts.prefix || persona.thinking_prompts.prefix.length < 10) {
        errors.push('思考プロンプトのプレフィックスが短すぎます（10文字以上必要）');
      }
      
      if (!persona.thinking_prompts.suffix || persona.thinking_prompts.suffix.length < 5) {
        errors.push('思考プロンプトのサフィックスが短すぎます（5文字以上必要）');
      }
    }

    return { isValid: errors.length === 0, errors, warnings };
  }

  /**
   * セキュリティバリデーション
   */
  private validateSecurity(persona: Partial<Persona>): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    // 文字列フィールドのセキュリティチェック
    const stringFields = ['name', 'description', 'domain'];
    for (const field of stringFields) {
      const value = persona[field as keyof Persona] as string;
      if (value) {
        const securityCheck = this.securityValidator.checkMaliciousContent(value);
        if (!securityCheck.isValid) {
          errors.push(`${field}フィールドでセキュリティ違反: ${securityCheck.errors.join(', ')}`);
        }
        warnings.push(...securityCheck.warnings);
      }
    }

    // 認知パターンのセキュリティチェック
    if (persona.cognitive_patterns) {
      for (const [key, value] of Object.entries(persona.cognitive_patterns)) {
        const keyCheck = this.securityValidator.checkMaliciousContent(key);
        const valueCheck = this.securityValidator.checkMaliciousContent(value);
        
        if (!keyCheck.isValid) {
          errors.push(`認知パターンキー「${key}」でセキュリティ違反`);
        }
        if (!valueCheck.isValid) {
          errors.push(`認知パターン値「${key}」でセキュリティ違反`);
        }
      }
    }

    // 配列フィールドのセキュリティチェック
    const arrayFields = ['biases', 'expertise_areas'];
    for (const field of arrayFields) {
      const array = persona[field as keyof Persona] as string[];
      if (array) {
        for (const item of array) {
          const securityCheck = this.securityValidator.checkMaliciousContent(item);
          if (!securityCheck.isValid) {
            errors.push(`${field}の項目「${item}」でセキュリティ違反`);
          }
        }
      }
    }

    // 思考プロンプトのセキュリティチェック
    if (persona.thinking_prompts) {
      const prefixCheck = this.securityValidator.checkMaliciousContent(persona.thinking_prompts.prefix);
      const suffixCheck = this.securityValidator.checkMaliciousContent(persona.thinking_prompts.suffix);
      
      if (!prefixCheck.isValid) {
        errors.push('思考プロンプトのプレフィックスでセキュリティ違反');
      }
      if (!suffixCheck.isValid) {
        errors.push('思考プロンプトのサフィックスでセキュリティ違反');
      }
    }

    return { isValid: errors.length === 0, errors, warnings };
  }

  /**
   * 構造的整合性のバリデーション
   */
  private validateStructuralIntegrity(persona: Partial<Persona>): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    // ドメインと専門領域の整合性チェック
    if (persona.domain && persona.expertise_areas) {
      const domainWords = persona.domain.toLowerCase().split(/\s+/);
      const hasRelatedExpertise = persona.expertise_areas.some(area => 
        domainWords.some(word => area.toLowerCase().includes(word))
      );
      
      if (!hasRelatedExpertise) {
        warnings.push('ドメインと専門領域の関連性が低い可能性があります');
      }
    }

    // 認知パターンとバイアスの整合性チェック
    if (persona.cognitive_patterns && persona.biases) {
      const hasDecisionMaking = 'decision_making' in persona.cognitive_patterns;
      const hasDecisionBias = persona.biases.some(bias => 
        bias.toLowerCase().includes('決定') || bias.toLowerCase().includes('判断')
      );
      
      if (hasDecisionMaking && !hasDecisionBias) {
        warnings.push('意思決定パターンがあるが、関連するバイアスが定義されていません');
      }
    }

    // 思考プロンプトとドメインの整合性チェック
    if (persona.thinking_prompts && persona.domain) {
      const prefixLower = persona.thinking_prompts.prefix.toLowerCase();
      const domainLower = persona.domain.toLowerCase();
      
      if (!prefixLower.includes(domainLower) && !this.containsRelatedTerms(prefixLower, domainLower)) {
        warnings.push('思考プロンプトとドメインの関連性が低い可能性があります');
      }
    }

    return { isValid: errors.length === 0, errors, warnings };
  }

  /**
   * 関連用語の包含チェック
   */
  private containsRelatedTerms(text: string, domain: string): boolean {
    const relatedTerms: Record<string, string[]> = {
      'science': ['科学', '研究', '実験', '分析', '検証'],
      'business': ['ビジネス', '事業', '経営', '市場', '戦略'],
      'creative': ['創造', 'クリエイティブ', '芸術', 'デザイン', '表現'],
      'technology': ['技術', 'テクノロジー', 'システム', '開発', 'エンジニア']
    };

    const terms = relatedTerms[domain] || [];
    return terms.some(term => text.includes(term));
  }
}

/**
 * 入力サニタイザー
 */
export class InputSanitizer {
  /**
   * 文字列の基本サニタイゼーション
   */
  static sanitizeString(input: string): string {
    if (typeof input !== 'string') {
      return '';
    }

    return input
      .trim()
      .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '') // 制御文字を除去
      .replace(/\s+/g, ' ') // 連続する空白を単一の空白に
      .substring(0, 10000); // 最大長制限
  }

  /**
   * HTMLエスケープ
   */
  static escapeHtml(input: string): string {
    const htmlEscapes: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#x27;',
      '/': '&#x2F;'
    };

    return input.replace(/[&<>"'/]/g, (match) => htmlEscapes[match]);
  }

  /**
   * 配列のサニタイゼーション
   */
  static sanitizeArray(input: any[]): string[] {
    if (!Array.isArray(input)) {
      return [];
    }

    return input
      .filter(item => typeof item === 'string')
      .map(item => this.sanitizeString(item))
      .filter(item => item.length > 0)
      .slice(0, 100); // 最大要素数制限
  }

  /**
   * オブジェクトのサニタイゼーション
   */
  static sanitizeObject(input: Record<string, any>): Record<string, string> {
    if (typeof input !== 'object' || input === null) {
      return {};
    }

    const sanitized: Record<string, string> = {};
    let count = 0;

    for (const [key, value] of Object.entries(input)) {
      if (count >= 50) break; // 最大プロパティ数制限
      
      const sanitizedKey = this.sanitizeString(key);
      const sanitizedValue = this.sanitizeString(String(value));
      
      if (sanitizedKey && sanitizedValue) {
        sanitized[sanitizedKey] = sanitizedValue;
        count++;
      }
    }

    return sanitized;
  }
}

/**
 * レート制限管理
 */
export class RateLimiter {
  private requests: Map<string, number[]> = new Map();
  private config: SecurityConfig['rateLimits'];
  private cleanupInterval?: NodeJS.Timeout;

  constructor(config: SecurityConfig['rateLimits'] = DEFAULT_SECURITY_CONFIG.rateLimits, enableAutoCleanup = true) {
    this.config = config;
    
    // 定期的なクリーンアップ（テスト時は無効化可能）
    if (enableAutoCleanup) {
      this.cleanupInterval = setInterval(() => this.cleanup(), 60000); // 1分ごと
    }
  }

  /**
   * リクエストの許可チェック
   */
  checkRequest(clientId: string): { allowed: boolean; retryAfter?: number } {
    const now = Date.now();
    const requests = this.requests.get(clientId) || [];
    
    // 古いリクエストを除去
    const recentRequests = requests.filter(time => now - time < 3600000); // 1時間以内
    const minuteRequests = recentRequests.filter(time => now - time < 60000); // 1分以内
    
    // レート制限チェック
    if (minuteRequests.length >= this.config.maxRequestsPerMinute) {
      const oldestMinuteRequest = Math.min(...minuteRequests);
      const retryAfter = Math.ceil((oldestMinuteRequest + 60000 - now) / 1000);
      return { allowed: false, retryAfter };
    }
    
    if (recentRequests.length >= this.config.maxRequestsPerHour) {
      const oldestHourRequest = Math.min(...recentRequests);
      const retryAfter = Math.ceil((oldestHourRequest + 3600000 - now) / 1000);
      return { allowed: false, retryAfter };
    }
    
    // リクエストを記録
    recentRequests.push(now);
    this.requests.set(clientId, recentRequests);
    
    return { allowed: true };
  }

  /**
   * 古いエントリのクリーンアップ
   */
  private cleanup(): void {
    const now = Date.now();
    
    for (const [clientId, requests] of this.requests.entries()) {
      const recentRequests = requests.filter(time => now - time < 3600000);
      
      if (recentRequests.length === 0) {
        this.requests.delete(clientId);
      } else {
        this.requests.set(clientId, recentRequests);
      }
    }
  }

  /**
   * 統計情報の取得
   */
  getStats(): {
    totalClients: number;
    totalRequests: number;
    requestsInLastMinute: number;
    requestsInLastHour: number;
  } {
    const now = Date.now();
    let totalRequests = 0;
    let requestsInLastMinute = 0;
    let requestsInLastHour = 0;

    for (const requests of this.requests.values()) {
      totalRequests += requests.length;
      requestsInLastMinute += requests.filter(time => now - time < 60000).length;
      requestsInLastHour += requests.filter(time => now - time < 3600000).length;
    }

    return {
      totalClients: this.requests.size,
      totalRequests,
      requestsInLastMinute,
      requestsInLastHour
    };
  }

  /**
   * リソースのクリーンアップ
   */
  destroy(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = undefined;
    }
    this.requests.clear();
  }
}