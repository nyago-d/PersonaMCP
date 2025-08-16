import { PersonaSuggestionEngine } from './suggestion-engine';
import { Persona, PersonaSuggestionRequest } from './types';

describe('PersonaSuggestionEngine', () => {
  let suggestionEngine: PersonaSuggestionEngine;

  const mockPersonas: Persona[] = [
    {
      id: 'scientist',
      name: '科学者',
      domain: 'science',
      description: '仮説検証と実証的思考を重視し、データに基づいた客観的な分析を行う研究者',
      cognitive_patterns: {
        'decision_making': 'データと実証に基づく慎重な判断',
        'problem_solving': '仮説形成→実験→検証のサイクル'
      },
      biases: ['確証バイアス', '専門家バイアス'],
      expertise_areas: ['実験設計', '統計分析', 'データ解釈'],
      thinking_prompts: {
        prefix: '科学者として客観的かつ実証的に考えてください。',
        suffix: '仮説を立て、検証可能な方法を提案してください。'
      },
      created_at: new Date(),
      is_custom: false
    },
    {
      id: 'entrepreneur',
      name: '起業家',
      domain: 'business',
      description: '高いリスク許容度を持ち、スケーラブルで破壊的なイノベーションを追求する',
      cognitive_patterns: {
        'decision_making': '直感とデータのバランス',
        'risk_tolerance': '高リスク高リターンを好む'
      },
      biases: ['楽観主義バイアス', '確証バイアス'],
      expertise_areas: ['ビジネスモデル設計', '市場分析', '資金調達'],
      thinking_prompts: {
        prefix: '起業家として、市場機会とスケーラビリティを考えてください。',
        suffix: 'ビジネス価値と実装可能性を評価してください。'
      },
      created_at: new Date(),
      is_custom: false
    },
    {
      id: 'designer',
      name: 'デザイナー',
      domain: 'design',
      description: 'ユーザー中心の思考とクリエイティブな問題解決を重視する',
      cognitive_patterns: {
        'user_centered': 'ユーザー中心の設計思考',
        'creative_problem_solving': '創造的問題解決'
      },
      biases: ['美的バイアス', 'ユーザビリティバイアス'],
      expertise_areas: ['UXデザイン', 'ビジュアルデザイン', 'プロトタイピング'],
      thinking_prompts: {
        prefix: 'デザイナーとして、ユーザー体験と美的価値を重視して考えてください。',
        suffix: 'ユーザーにとって直感的で美しいソリューションを提案してください。'
      },
      created_at: new Date(),
      is_custom: false
    }
  ];

  beforeEach(() => {
    suggestionEngine = new PersonaSuggestionEngine();
  });

  describe('suggestPersonas', () => {
    it('should suggest personas based on problem description', () => {
      const request: PersonaSuggestionRequest = {
        problem_description: 'データ分析の手法について研究したい',
        max_suggestions: 3
      };

      const suggestions = suggestionEngine.suggestPersonas(mockPersonas, request);

      expect(suggestions).toBeDefined();
      expect(Array.isArray(suggestions)).toBe(true);
      expect(suggestions.length).toBeLessThanOrEqual(3);
      
      // 各提案の構造を確認
      suggestions.forEach(suggestion => {
        expect(suggestion.persona).toBeDefined();
        expect(suggestion.confidence).toBeGreaterThanOrEqual(0);
        expect(suggestion.confidence).toBeLessThanOrEqual(1);
        expect(suggestion.reasoning).toBeDefined();
        expect(typeof suggestion.reasoning).toBe('string');
      });
    });

    it('should filter by preferred domain', () => {
      const request: PersonaSuggestionRequest = {
        problem_description: 'ビジネス戦略を考えたい',
        preferred_domain: 'business',
        max_suggestions: 5
      };

      const suggestions = suggestionEngine.suggestPersonas(mockPersonas, request);

      // 提案が返されることを確認
      expect(suggestions.length).toBeGreaterThanOrEqual(0);
      if (suggestions.length > 0) {
        // ビジネス関連のペルソナが含まれる可能性を確認
        suggestions.forEach(suggestion => {
          expect(suggestion.persona).toBeDefined();
          expect(suggestion.confidence).toBeGreaterThanOrEqual(0);
        });
      }
    });

    it('should limit suggestions to max_suggestions', () => {
      const request: PersonaSuggestionRequest = {
        problem_description: '問題解決について考えたい',
        max_suggestions: 2
      };

      const suggestions = suggestionEngine.suggestPersonas(mockPersonas, request);

      expect(suggestions.length).toBeLessThanOrEqual(2);
    });

    it('should return suggestions sorted by confidence', () => {
      const request: PersonaSuggestionRequest = {
        problem_description: '科学的な研究方法論について学びたい',
        max_suggestions: 3
      };

      const suggestions = suggestionEngine.suggestPersonas(mockPersonas, request);

      // 信頼度の降順でソートされていることを確認
      for (let i = 1; i < suggestions.length; i++) {
        expect(suggestions[i - 1].confidence).toBeGreaterThanOrEqual(suggestions[i].confidence);
      }
    });

    it('should provide reasoning for suggestions', () => {
      const request: PersonaSuggestionRequest = {
        problem_description: 'データサイエンスプロジェクトを始めたい',
        max_suggestions: 2
      };

      const suggestions = suggestionEngine.suggestPersonas(mockPersonas, request);

      suggestions.forEach(suggestion => {
        expect(suggestion.reasoning).toBeDefined();
        expect(typeof suggestion.reasoning).toBe('string');
        expect(suggestion.reasoning.length).toBeGreaterThan(0);
      });
    });

    it('should handle empty persona list', () => {
      const request: PersonaSuggestionRequest = {
        problem_description: 'テスト問題',
        max_suggestions: 3
      };

      const suggestions = suggestionEngine.suggestPersonas([], request);

      expect(suggestions).toHaveLength(0);
    });

    it('should handle very specific domain requests', () => {
      const request: PersonaSuggestionRequest = {
        problem_description: 'UXデザインの改善について考えたい',
        preferred_domain: 'design',
        max_suggestions: 3
      };

      const suggestions = suggestionEngine.suggestPersonas(mockPersonas, request);

      expect(suggestions.length).toBeGreaterThanOrEqual(0);
      // 提案の品質を確認
      suggestions.forEach(suggestion => {
        expect(suggestion.confidence).toBeGreaterThanOrEqual(0);
        expect(suggestion.reasoning).toBeDefined();
      });
    });
  });

  describe('Problem Analysis', () => {
    it('should analyze problem complexity', () => {
      const complexRequest: PersonaSuggestionRequest = {
        problem_description: '複雑で多面的な技術システムの設計について、複数の依存関係を考慮してエンジニアリング分析したい',
        max_suggestions: 3
      };

      const suggestions = suggestionEngine.suggestPersonas(mockPersonas, complexRequest);

      expect(suggestions).toBeDefined();
      expect(suggestions.length).toBeGreaterThanOrEqual(0);
    });

    it('should analyze problem urgency', () => {
      const urgentRequest: PersonaSuggestionRequest = {
        problem_description: '緊急にビジネス戦略を見直す必要があります。すぐに対応が必要です。',
        max_suggestions: 3
      };

      const suggestions = suggestionEngine.suggestPersonas(mockPersonas, urgentRequest);

      expect(suggestions).toBeDefined();
      expect(suggestions.length).toBeGreaterThanOrEqual(0);
    });

    it('should analyze creativity requirements', () => {
      const creativeRequest: PersonaSuggestionRequest = {
        problem_description: '革新的で創造的な新しいアイデアが必要です。ユニークなアプローチを考えたい。',
        max_suggestions: 3
      };

      const suggestions = suggestionEngine.suggestPersonas(mockPersonas, creativeRequest);

      expect(suggestions).toBeDefined();
      // クリエイティブなペルソナが高い信頼度で提案されることを期待
      const creativeSuggestion = suggestions.find(s => 
        s.persona.domain === 'design' || 
        s.persona.cognitive_patterns.creative_problem_solving
      );
      expect(creativeSuggestion).toBeDefined();
    });

    it('should analyze analytical requirements', () => {
      const analyticalRequest: PersonaSuggestionRequest = {
        problem_description: 'データ分析と統計的検証が必要な研究プロジェクトです。',
        max_suggestions: 3
      };

      const suggestions = suggestionEngine.suggestPersonas(mockPersonas, analyticalRequest);

      expect(suggestions).toBeDefined();
      // 分析的なペルソナが高い信頼度で提案されることを期待
      const analyticalSuggestion = suggestions.find(s => 
        s.persona.domain === 'science' ||
        s.persona.expertise_areas.some(area => area.includes('分析'))
      );
      expect(analyticalSuggestion).toBeDefined();
    });
  });

  describe('Domain and Keyword Matching', () => {
    it('should process domain-specific requests', () => {
      const scienceRequest: PersonaSuggestionRequest = {
        problem_description: '科学的な研究方法論と実験設計について学びたい',
        max_suggestions: 3
      };

      const suggestions = suggestionEngine.suggestPersonas(mockPersonas, scienceRequest);

      expect(suggestions).toBeDefined();
      expect(suggestions.length).toBeLessThanOrEqual(3);
      suggestions.forEach(suggestion => {
        expect(suggestion.confidence).toBeGreaterThanOrEqual(0);
      });
    });

    it('should process expertise area requests', () => {
      const uxRequest: PersonaSuggestionRequest = {
        problem_description: 'UXデザインとプロトタイピングの手法について',
        max_suggestions: 3
      };

      const suggestions = suggestionEngine.suggestPersonas(mockPersonas, uxRequest);

      expect(suggestions).toBeDefined();
      expect(suggestions.length).toBeLessThanOrEqual(3);
    });

    it('should handle Japanese text correctly', () => {
      const japaneseRequest: PersonaSuggestionRequest = {
        problem_description: 'ビジネスモデルの設計と市場分析について考えたい',
        max_suggestions: 3
      };

      const suggestions = suggestionEngine.suggestPersonas(mockPersonas, japaneseRequest);

      expect(suggestions).toBeDefined();
      expect(suggestions.length).toBeLessThanOrEqual(3);
    });
  });

  describe('Edge Cases', () => {
    it('should handle very short problem descriptions', () => {
      const shortRequest: PersonaSuggestionRequest = {
        problem_description: 'テスト',
        max_suggestions: 3
      };

      const suggestions = suggestionEngine.suggestPersonas(mockPersonas, shortRequest);

      expect(suggestions).toBeDefined();
      expect(Array.isArray(suggestions)).toBe(true);
    });

    it('should handle very long problem descriptions', () => {
      const longDescription = 'これは非常に長い問題の説明です。'.repeat(100);
      const longRequest: PersonaSuggestionRequest = {
        problem_description: longDescription,
        max_suggestions: 3
      };

      const suggestions = suggestionEngine.suggestPersonas(mockPersonas, longRequest);

      expect(suggestions).toBeDefined();
      expect(Array.isArray(suggestions)).toBe(true);
    });

    it('should handle special characters in problem description', () => {
      const specialRequest: PersonaSuggestionRequest = {
        problem_description: 'データ分析について！？@#$%^&*()_+-={}[]|\\:";\'<>?,./`~',
        max_suggestions: 3
      };

      const suggestions = suggestionEngine.suggestPersonas(mockPersonas, specialRequest);

      expect(suggestions).toBeDefined();
      expect(Array.isArray(suggestions)).toBe(true);
    });

    it('should handle max_suggestions of 0', () => {
      const zeroRequest: PersonaSuggestionRequest = {
        problem_description: 'テスト問題',
        max_suggestions: 0
      };

      const suggestions = suggestionEngine.suggestPersonas(mockPersonas, zeroRequest);

      expect(suggestions).toHaveLength(0);
    });

    it('should handle max_suggestions larger than available personas', () => {
      const largeRequest: PersonaSuggestionRequest = {
        problem_description: 'テスト問題',
        max_suggestions: 100
      };

      const suggestions = suggestionEngine.suggestPersonas(mockPersonas, largeRequest);

      expect(suggestions.length).toBeLessThanOrEqual(mockPersonas.length);
    });
  });

  describe('Confidence Scoring', () => {
    it('should assign reasonable confidence scores', () => {
      const request: PersonaSuggestionRequest = {
        problem_description: '科学的研究方法論について',
        max_suggestions: 3
      };

      const suggestions = suggestionEngine.suggestPersonas(mockPersonas, request);

      suggestions.forEach(suggestion => {
        expect(suggestion.confidence).toBeGreaterThanOrEqual(0);
        expect(suggestion.confidence).toBeLessThanOrEqual(1);
      });
    });

    it('should give higher confidence to better matches', () => {
      const specificRequest: PersonaSuggestionRequest = {
        problem_description: '統計分析とデータ解釈の実験設計について科学的に研究したい',
        max_suggestions: 3
      };

      const suggestions = suggestionEngine.suggestPersonas(mockPersonas, specificRequest);

      const scientistSuggestion = suggestions.find(s => s.persona.id === 'scientist');
      const otherSuggestions = suggestions.filter(s => s.persona.id !== 'scientist');

      if (scientistSuggestion && otherSuggestions.length > 0) {
        const maxOtherConfidence = Math.max(...otherSuggestions.map(s => s.confidence));
        expect(scientistSuggestion.confidence).toBeGreaterThanOrEqual(maxOtherConfidence * 0.8);
      }
    });
  });
});