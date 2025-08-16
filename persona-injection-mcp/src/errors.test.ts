import {
  PersonaError,
  PersonaNotFoundError,
  InvalidPersonaDefinitionError,
  ValidationError,
  SecurityViolationError,
  RateLimitExceededError,
  ErrorHandler,
  ErrorStats,
  setLanguage,
  getCurrentLanguage,
  SupportedLanguage
} from './errors';

describe('Error System', () => {
  beforeEach(() => {
    // テスト前に言語を日本語にリセット
    setLanguage('ja');
    ErrorStats.resetStats();
  });

  describe('Language Support', () => {
    it('should set and get current language', () => {
      setLanguage('en');
      expect(getCurrentLanguage()).toBe('en');
      
      setLanguage('ja');
      expect(getCurrentLanguage()).toBe('ja');
    });

    it('should create error messages in Japanese by default', () => {
      const error = new PersonaNotFoundError('test-persona');
      expect(error.message).toContain('ペルソナ「test-persona」が見つかりません');
    });

    it('should create error messages in English when language is set', () => {
      setLanguage('en');
      const error = new PersonaNotFoundError('test-persona');
      expect(error.message).toContain('Persona with ID \'test-persona\' not found');
    });

    it('should get message in different language', () => {
      const error = new PersonaNotFoundError('test-persona');
      const englishMessage = error.getMessageInLanguage('en');
      expect(englishMessage).toContain('Persona with ID \'test-persona\' not found');
    });
  });

  describe('PersonaError Base Class', () => {
    class TestError extends PersonaError {
      constructor(details: string) {
        super('VALIDATION_ERROR', { details });
      }
    }

    it('should create error with proper properties', () => {
      const error = new TestError('test details');
      
      expect(error.errorCode).toBe('VALIDATION_ERROR');
      expect(error.timestamp).toBeInstanceOf(Date);
      expect(error.language).toBe('ja');
      expect(error.message).toContain('test details');
    });

    it('should provide error info', () => {
      const error = new TestError('test details');
      const info = error.getErrorInfo();
      
      expect(info.code).toBe('VALIDATION_ERROR');
      expect(info.message).toContain('test details');
      expect(info.timestamp).toBeInstanceOf(Date);
      expect(info.language).toBe('ja');
    });
  });

  describe('Specific Error Classes', () => {
    it('should create PersonaNotFoundError', () => {
      const error = new PersonaNotFoundError('test-id');
      
      expect(error).toBeInstanceOf(PersonaNotFoundError);
      expect(error).toBeInstanceOf(PersonaError);
      expect(error.errorCode).toBe('PERSONA_NOT_FOUND');
      expect(error.message).toContain('test-id');
    });

    it('should create InvalidPersonaDefinitionError', () => {
      const error = new InvalidPersonaDefinitionError('missing name field');
      
      expect(error).toBeInstanceOf(InvalidPersonaDefinitionError);
      expect(error.errorCode).toBe('INVALID_PERSONA_DEFINITION');
      expect(error.message).toContain('missing name field');
    });

    it('should create ValidationError with field information', () => {
      const error = new ValidationError('required field', 'name', undefined, 'required');
      
      expect(error).toBeInstanceOf(ValidationError);
      expect(error.errorCode).toBe('VALIDATION_ERROR');
      expect(error.field).toBe('name');
      expect(error.constraint).toBe('required');
    });

    it('should create SecurityViolationError with severity', () => {
      const error = new SecurityViolationError(
        'malicious input detected',
        'input_validation',
        'high'
      );
      
      expect(error).toBeInstanceOf(SecurityViolationError);
      expect(error.errorCode).toBe('SECURITY_VIOLATION');
      expect(error.violationType).toBe('input_validation');
      expect(error.severity).toBe('high');
    });

    it('should create RateLimitExceededError with limits', () => {
      const error = new RateLimitExceededError(100, 60, 30);
      
      expect(error).toBeInstanceOf(RateLimitExceededError);
      expect(error.errorCode).toBe('RATE_LIMIT_EXCEEDED');
      expect(error.limit).toBe(100);
      expect(error.window).toBe(60);
      expect(error.retryAfter).toBe(30);
    });
  });

  describe('ErrorHandler', () => {
    let consoleSpy: jest.SpyInstance;

    beforeEach(() => {
      consoleSpy = jest.spyOn(console, 'error').mockImplementation();
    });

    afterEach(() => {
      consoleSpy.mockRestore();
    });

    it('should log PersonaError with details', () => {
      const error = new PersonaNotFoundError('test-id', { context: 'test' });
      ErrorHandler.logError(error, 'test-context');
      
      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining('[PERSONA_NOT_FOUND]')
      );
      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining('Details:'),
        expect.stringContaining('context')
      );
    });

    it('should log regular Error', () => {
      const error = new Error('regular error');
      ErrorHandler.logError(error);
      
      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining('[UNKNOWN_ERROR] regular error')
      );
    });

    it('should convert PersonaError to MCP error format', () => {
      const error = new ValidationError('test validation', 'field', 'value');
      const mcpError = ErrorHandler.toMCPError(error);
      
      expect(mcpError.code).toBe('VALIDATION_ERROR');
      expect(mcpError.message).toContain('test validation');
      expect(mcpError.details).toBeDefined();
    });

    it('should convert regular Error to MCP error format', () => {
      const error = new Error('regular error');
      const mcpError = ErrorHandler.toMCPError(error);
      
      expect(mcpError.code).toBe('UNKNOWN_ERROR');
      expect(mcpError.message).toBe('regular error');
    });

    it('should determine error severity', () => {
      expect(ErrorHandler.getErrorSeverity(new PersonaNotFoundError('test'))).toBe('low');
      expect(ErrorHandler.getErrorSeverity(new ValidationError('test'))).toBe('medium');
      expect(ErrorHandler.getErrorSeverity(new SecurityViolationError('test', 'type', 'critical'))).toBe('critical');
    });

    it('should determine if error is retryable', () => {
      expect(ErrorHandler.isRetryable(new PersonaNotFoundError('test'))).toBe(false);
      expect(ErrorHandler.isRetryable(new RateLimitExceededError(10, 60))).toBe(true);
      expect(ErrorHandler.isRetryable(new ValidationError('test'))).toBe(false);
    });
  });

  describe('ErrorStats', () => {
    it('should record and track error statistics', () => {
      const error1 = new PersonaNotFoundError('test1');
      const error2 = new PersonaNotFoundError('test2');
      const error3 = new ValidationError('test');
      
      ErrorStats.recordError(error1);
      ErrorStats.recordError(error2);
      ErrorStats.recordError(error3);
      
      const stats = ErrorStats.getStats();
      
      expect(stats.errorCounts['PERSONA_NOT_FOUND']).toBe(2);
      expect(stats.errorCounts['VALIDATION_ERROR']).toBe(1);
      expect(stats.totalErrors).toBe(3);
      expect(stats.lastReset).toBeInstanceOf(Date);
      expect(stats.uptime).toBeGreaterThan(0);
    });

    it('should reset statistics', () => {
      ErrorStats.recordError(new PersonaNotFoundError('test'));
      
      let stats = ErrorStats.getStats();
      expect(stats.totalErrors).toBe(1);
      
      ErrorStats.resetStats();
      
      stats = ErrorStats.getStats();
      expect(stats.totalErrors).toBe(0);
      expect(Object.keys(stats.errorCounts)).toHaveLength(0);
    });

    it('should handle unknown errors', () => {
      const error = new Error('unknown error');
      ErrorStats.recordError(error);
      
      const stats = ErrorStats.getStats();
      expect(stats.errorCounts['UNKNOWN_ERROR']).toBe(1);
    });
  });

  describe('Error Details and Context', () => {
    it('should preserve additional details', () => {
      const details = {
        userId: 'user123',
        action: 'create_persona',
        timestamp: new Date().toISOString()
      };
      
      const error = new PersonaNotFoundError('test-id', details);
      
      expect(error.details).toEqual(details);
      expect(error.getErrorInfo().details).toEqual(details);
    });

    it('should handle errors without details', () => {
      const error = new PersonaNotFoundError('test-id');
      
      expect(error.details).toBeUndefined();
    });
  });

  describe('Error Inheritance', () => {
    it('should maintain proper inheritance chain', () => {
      const error = new PersonaNotFoundError('test');
      
      expect(error).toBeInstanceOf(PersonaNotFoundError);
      expect(error).toBeInstanceOf(PersonaError);
      expect(error).toBeInstanceOf(Error);
    });

    it('should have correct error names', () => {
      expect(new PersonaNotFoundError('test').name).toBe('PersonaNotFoundError');
      expect(new ValidationError('test').name).toBe('ValidationError');
      expect(new SecurityViolationError('test', 'type').name).toBe('SecurityViolationError');
    });
  });
});