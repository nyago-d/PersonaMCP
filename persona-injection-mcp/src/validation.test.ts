import {
  ValidationRules,
  SecurityValidator,
  PersonaValidator,
  InputSanitizer,
  RateLimiter
} from './validation';
import { Persona } from './types';

describe('Validation System', () => {
  describe('ValidationRules', () => {
    describe('required', () => {
      const rule = ValidationRules.required();

      it('should pass for valid values', () => {
        expect(rule.validate('test').isValid).toBe(true);
        expect(rule.validate(123).isValid).toBe(true);
        expect(rule.validate(true).isValid).toBe(true);
      });

      it('should fail for invalid values', () => {
        expect(rule.validate(null).isValid).toBe(false);
        expect(rule.validate(undefined).isValid).toBe(false);
        expect(rule.validate('').isValid).toBe(false);
      });
    });

    describe('stringLength', () => {
      it('should validate string length correctly', () => {
        const rule = ValidationRules.stringLength(3, 10);
        
        expect(rule.validate('test').isValid).toBe(true);
        expect(rule.validate('ab').isValid).toBe(false);
        expect(rule.validate('this is too long').isValid).toBe(false);
      });

      it('should handle non-string values', () => {
        const rule = ValidationRules.stringLength(3, 10);
        expect(rule.validate(123 as any).isValid).toBe(false);
      });
    });

    describe('arrayLength', () => {
      it('should validate array length correctly', () => {
        const rule = ValidationRules.arrayLength(1, 3);
        
        expect(rule.validate(['a', 'b']).isValid).toBe(true);
        expect(rule.validate([]).isValid).toBe(false);
        expect(rule.validate(['a', 'b', 'c', 'd']).isValid).toBe(false);
      });

      it('should handle non-array values', () => {
        const rule = ValidationRules.arrayLength(1, 3);
        expect(rule.validate('not array' as any).isValid).toBe(false);
      });
    });

    describe('pattern', () => {
      it('should validate pattern matching', () => {
        const rule = ValidationRules.pattern(/^[a-z]+$/);
        
        expect(rule.validate('abc').isValid).toBe(true);
        expect(rule.validate('ABC').isValid).toBe(false);
        expect(rule.validate('abc123').isValid).toBe(false);
      });
    });

    describe('allowedValues', () => {
      it('should validate allowed values', () => {
        const rule = ValidationRules.allowedValues(['a', 'b', 'c']);
        
        expect(rule.validate('a').isValid).toBe(true);
        expect(rule.validate('d').isValid).toBe(false);
      });
    });

    describe('objectDepth', () => {
      it('should validate object depth', () => {
        const rule = ValidationRules.objectDepth(2);
        
        expect(rule.validate({ a: { b: 'value' } }).isValid).toBe(true);
        expect(rule.validate({ a: { b: { c: 'value' } } }).isValid).toBe(false);
      });
    });
  });

  describe('SecurityValidator', () => {
    let validator: SecurityValidator;

    beforeEach(() => {
      validator = new SecurityValidator();
    });

    describe('checkMaliciousContent', () => {
      it('should detect malicious script tags', () => {
        const result = validator.checkMaliciousContent('<script>alert("xss")</script>');
        expect(result.isValid).toBe(false);
        expect(result.errors[0]).toContain('セキュリティ違反');
      });

      it('should detect javascript: URLs', () => {
        const result = validator.checkMaliciousContent('javascript:alert("xss")');
        expect(result.isValid).toBe(false);
      });

      it('should detect iframe tags', () => {
        const result = validator.checkMaliciousContent('<iframe src="malicious.com"></iframe>');
        expect(result.isValid).toBe(false);
      });

      it('should allow safe content', () => {
        const result = validator.checkMaliciousContent('これは安全なテキストです');
        expect(result.isValid).toBe(true);
      });

      it('should detect overly long strings', () => {
        const longString = 'a'.repeat(20000);
        const result = validator.checkMaliciousContent(longString);
        expect(result.isValid).toBe(false);
        expect(result.errors[0]).toContain('文字列が長すぎます');
      });
    });

    describe('validateDomain', () => {
      it('should allow valid domains', () => {
        expect(validator.validateDomain('science').isValid).toBe(true);
        expect(validator.validateDomain('business').isValid).toBe(true);
        expect(validator.validateDomain('creative').isValid).toBe(true);
      });

      it('should reject invalid domains', () => {
        expect(validator.validateDomain('malicious').isValid).toBe(false);
        expect(validator.validateDomain('unknown').isValid).toBe(false);
      });

      it('should handle domain variations', () => {
        expect(validator.validateDomain('computer science').isValid).toBe(true);
        expect(validator.validateDomain('business strategy').isValid).toBe(true);
      });
    });
  });

  describe('PersonaValidator', () => {
    let validator: PersonaValidator;

    beforeEach(() => {
      validator = new PersonaValidator();
    });

    const validPersona: Partial<Persona> = {
      name: 'テスト科学者',
      domain: 'science',
      description: 'テスト用の科学者ペルソナです。データ分析と仮説検証を重視します。',
      cognitive_patterns: {
        'decision_making': 'データに基づく意思決定',
        'problem_solving': '仮説検証による問題解決'
      },
      biases: ['確証バイアス'],
      expertise_areas: ['データ分析', '統計学'],
      thinking_prompts: {
        prefix: '科学者として、データと証拠に基づいて考えてください。',
        suffix: '仮説を立てて検証してください。'
      }
    };

    it('should validate a complete valid persona', () => {
      const result = validator.validatePersona(validPersona);
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should detect missing required fields', () => {
      const incompletePersona = { name: 'テスト' };
      const result = validator.validatePersona(incompletePersona);
      
      expect(result.isValid).toBe(false);
      expect(result.errors.some(error => error.includes('必須フィールドが不足'))).toBe(true);
    });

    it('should validate name length', () => {
      const personaWithLongName = {
        ...validPersona,
        name: 'a'.repeat(150)
      };
      
      const result = validator.validatePersona(personaWithLongName);
      expect(result.isValid).toBe(false);
      expect(result.errors.some(error => error.includes('文字列長は'))).toBe(true);
    });

    it('should validate description length', () => {
      const personaWithShortDescription = {
        ...validPersona,
        description: 'short'
      };
      
      const result = validator.validatePersona(personaWithShortDescription);
      expect(result.isValid).toBe(false);
      expect(result.errors.some(error => error.includes('文字列長は'))).toBe(true);
    });

    it('should validate domain', () => {
      const personaWithInvalidDomain = {
        ...validPersona,
        domain: 'malicious_domain'
      };
      
      const result = validator.validatePersona(personaWithInvalidDomain);
      expect(result.isValid).toBe(false);
      expect(result.errors.some(error => error.includes('許可されていないドメイン'))).toBe(true);
    });

    it('should validate cognitive patterns', () => {
      const personaWithEmptyPatterns = {
        ...validPersona,
        cognitive_patterns: {}
      };
      
      const result = validator.validatePersona(personaWithEmptyPatterns);
      expect(result.isValid).toBe(false);
      expect(result.errors.some(error => error.includes('認知パターンが必要'))).toBe(true);
    });

    it('should validate thinking prompts', () => {
      const personaWithShortPrompts = {
        ...validPersona,
        thinking_prompts: {
          prefix: 'short',
          suffix: 'end'
        }
      };
      
      const result = validator.validatePersona(personaWithShortPrompts);
      expect(result.isValid).toBe(false);
      expect(result.errors.some(error => error.includes('プレフィックスが短すぎます'))).toBe(true);
    });

    it('should detect malicious content', () => {
      const maliciousPersona = {
        ...validPersona,
        name: '<script>alert("xss")</script>'
      };
      
      const result = validator.validatePersona(maliciousPersona);
      expect(result.isValid).toBe(false);
      expect(result.errors.some(error => error.includes('セキュリティ違反'))).toBe(true);
    });

    it('should provide warnings for suboptimal configurations', () => {
      const suboptimalPersona = {
        ...validPersona,
        description: 'これは短い説明です。', // 20文字未満
        biases: [] // バイアスなし
      };
      
      const result = validator.validatePersona(suboptimalPersona);
      expect(result.warnings.length).toBeGreaterThan(0);
      expect(result.warnings.some(warning => warning.includes('説明が短すぎます'))).toBe(true);
      expect(result.warnings.some(warning => warning.includes('バイアスが定義されていません'))).toBe(true);
    });
  });

  describe('InputSanitizer', () => {
    describe('sanitizeString', () => {
      it('should trim whitespace', () => {
        expect(InputSanitizer.sanitizeString('  test  ')).toBe('test');
      });

      it('should remove control characters', () => {
        expect(InputSanitizer.sanitizeString('test\x00\x08control')).toBe('testcontrol');
      });

      it('should normalize whitespace', () => {
        expect(InputSanitizer.sanitizeString('test   multiple   spaces')).toBe('test multiple spaces');
      });

      it('should limit string length', () => {
        const longString = 'a'.repeat(20000);
        const result = InputSanitizer.sanitizeString(longString);
        expect(result.length).toBe(10000);
      });

      it('should handle non-string input', () => {
        expect(InputSanitizer.sanitizeString(123 as any)).toBe('');
        expect(InputSanitizer.sanitizeString(null as any)).toBe('');
      });
    });

    describe('escapeHtml', () => {
      it('should escape HTML characters', () => {
        expect(InputSanitizer.escapeHtml('<script>alert("xss")</script>'))
          .toBe('&lt;script&gt;alert(&quot;xss&quot;)&lt;&#x2F;script&gt;');
      });

      it('should escape all dangerous characters', () => {
        expect(InputSanitizer.escapeHtml('&<>"\'/')).toBe('&amp;&lt;&gt;&quot;&#x27;&#x2F;');
      });
    });

    describe('sanitizeArray', () => {
      it('should filter and sanitize array items', () => {
        const input = ['  valid  ', 123, 'another', null, ''];
        const result = InputSanitizer.sanitizeArray(input);
        expect(result).toEqual(['valid', 'another']);
      });

      it('should limit array length', () => {
        const longArray = Array(200).fill('item');
        const result = InputSanitizer.sanitizeArray(longArray);
        expect(result.length).toBe(100);
      });

      it('should handle non-array input', () => {
        expect(InputSanitizer.sanitizeArray('not array' as any)).toEqual([]);
      });
    });

    describe('sanitizeObject', () => {
      it('should sanitize object keys and values', () => {
        const input = {
          '  key1  ': '  value1  ',
          'key2': 123,
          'key3': null
        };
        
        const result = InputSanitizer.sanitizeObject(input);
        expect(result).toEqual({
          'key1': 'value1',
          'key2': '123',
          'key3': 'null'
        });
      });

      it('should limit object properties', () => {
        const largeObject: Record<string, string> = {};
        for (let i = 0; i < 100; i++) {
          largeObject[`key${i}`] = `value${i}`;
        }
        
        const result = InputSanitizer.sanitizeObject(largeObject);
        expect(Object.keys(result).length).toBe(50);
      });

      it('should handle non-object input', () => {
        expect(InputSanitizer.sanitizeObject('not object' as any)).toEqual({});
        expect(InputSanitizer.sanitizeObject(null as any)).toEqual({});
      });
    });
  });

  describe('RateLimiter', () => {
    let rateLimiter: RateLimiter;

    beforeEach(() => {
      rateLimiter = new RateLimiter({
        maxRequestsPerMinute: 5,
        maxRequestsPerHour: 20
      }, false); // テスト時は自動クリーンアップを無効化
    });

    afterEach(() => {
      rateLimiter.destroy();
    });

    it('should allow requests within limits', () => {
      for (let i = 0; i < 5; i++) {
        const result = rateLimiter.checkRequest('client1');
        expect(result.allowed).toBe(true);
      }
    });

    it('should block requests exceeding minute limit', () => {
      // 制限まで使い切る
      for (let i = 0; i < 5; i++) {
        rateLimiter.checkRequest('client1');
      }
      
      // 次のリクエストは拒否される
      const result = rateLimiter.checkRequest('client1');
      expect(result.allowed).toBe(false);
      expect(result.retryAfter).toBeGreaterThan(0);
    });

    it('should handle multiple clients independently', () => {
      // client1の制限まで使い切る
      for (let i = 0; i < 5; i++) {
        rateLimiter.checkRequest('client1');
      }
      
      // client2はまだ使える
      const result = rateLimiter.checkRequest('client2');
      expect(result.allowed).toBe(true);
    });

    it('should provide statistics', () => {
      rateLimiter.checkRequest('client1');
      rateLimiter.checkRequest('client2');
      
      const stats = rateLimiter.getStats();
      expect(stats.totalClients).toBe(2);
      expect(stats.totalRequests).toBe(2);
      expect(stats.requestsInLastMinute).toBe(2);
      expect(stats.requestsInLastHour).toBe(2);
    });
  });
});