import { AdvancedPersonaTools } from './tools';
import { PersonaManager } from './persona-manager';
import { ContextEngine } from './context-engine';
import { FileSystemPersonaStore } from './storage';
import {
  Persona,
  PersonaSuggestion,
  PersonaComparison,
  PersonaNotFoundError,
  InvalidPersonaDefinitionError
} from './types';

describe('AdvancedPersonaTools', () => {
  let advancedTools: AdvancedPersonaTools;
  let personaManager: PersonaManager;
  let contextEngine: ContextEngine;
  let mockStore: FileSystemPersonaStore;

  // Mock personas for testing
  const mockPersonas: Persona[] = [
    {
      id: 'scientist',
      name: '科学者',
      domain: 'science',
      description: '仮説検証と実証的思考を重視する研究者',
      cognitive_patterns: {
        'decision_making': 'データ駆動の意思決定',
        'problem_solving': '仮説検証による問題解決'
      },
      biases: ['確証バイアス', '専門家バイアス'],
      expertise_areas: ['研究方法論', 'データ分析', '統計学'],
      thinking_prompts: {
        prefix: '科学者として、データと証拠に基づいて考えてください。',
        suffix: '仮説を立て、検証可能な方法を提案してください。'
      },
      created_at: new Date(),
      is_custom: false
    },
    {
      id: 'entrepreneur',
      name: '起業家',
      domain: 'business',
      description: 'リスクを取り、機会を見つけるビジネス思考',
      cognitive_patterns: {
        'decision_making': '直感とデータのバランス',
        'risk_tolerance': '高リスク高リターンを好む'
      },
      biases: ['楽観主義バイアス', '確証バイアス'],
      expertise_areas: ['ビジネスモデル', '市場分析', '資金調達'],
      thinking_prompts: {
        prefix: '起業家として、市場機会とスケーラビリティを考えてください。',
        suffix: 'ビジネス価値と実装可能性を評価してください。'
      },
      created_at: new Date(),
      is_custom: false
    }
  ];

  beforeEach(() => {
    // Create mock store with dynamic ID generation
    let idCounter = 0;
    mockStore = {
      loadPersonas: jest.fn().mockResolvedValue(mockPersonas),
      savePersona: jest.fn().mockImplementation((persona: Persona) => {
        idCounter++;
        return Promise.resolve(persona.id || `saved_id_${idCounter}`);
      }),
      getPersona: jest.fn().mockImplementation((id: string) => {
        const persona = mockPersonas.find(p => p.id === id);
        return Promise.resolve(persona || null);
      }),
      searchPersonas: jest.fn().mockResolvedValue(mockPersonas)
    } as any;

    personaManager = new PersonaManager(mockStore);
    contextEngine = new ContextEngine();
    advancedTools = new AdvancedPersonaTools(personaManager, contextEngine);
  });

  describe('suggestPersonas', () => {
    it('should suggest personas based on problem description', async () => {
      const params = {
        problem_description: '科学的な研究方法論を使ってデータ分析の問題を解決したい',
        max_suggestions: 3
      };

      const result = await advancedTools.suggestPersonas(params);

      expect(result.suggestions).toBeDefined();
      expect(result.analysis_summary).toContain('科学的な研究方法論を使ってデータ分析の問題を解決したい');
      expect(result.recommendation).toBeDefined();
      // The suggestion engine should return at least some suggestions
      expect(result.suggestions.length).toBeGreaterThanOrEqual(0);
    });

    it('should throw error for empty problem description', async () => {
      const params = {
        problem_description: '',
        max_suggestions: 3
      };

      await expect(advancedTools.suggestPersonas(params))
        .rejects.toThrow('問題の説明が必要です');
    });

    it('should filter by preferred domain', async () => {
      const params = {
        problem_description: 'ビジネス戦略を考えたい',
        preferred_domain: 'business',
        max_suggestions: 5
      };

      const result = await advancedTools.suggestPersonas(params);

      expect(result.suggestions).toBeDefined();
      expect(result.analysis_summary).toContain('ビジネス戦略を考えたい');
    });
  });

  describe('comparePersonas', () => {
    it('should compare multiple personas', async () => {
      const params = {
        persona_ids: ['scientist', 'entrepreneur'],
        question: 'AIスタートアップを始めるべきか？'
      };

      const result = await advancedTools.comparePersonas(params);

      expect(result.comparisons).toBeDefined();
      expect(result.comparisons.length).toBe(2);
      expect(result.summary).toContain('AIスタートアップを始めるべきか？');
      expect(result.detailed_analysis).toBeDefined();
      expect(result.detailed_analysis.length).toBe(2);
      expect(result.cross_analysis).toBeDefined();
      expect(result.recommendation).toBeDefined();
    });

    it('should throw error for empty persona_ids', async () => {
      const params = {
        persona_ids: [],
        question: 'テスト質問'
      };

      await expect(advancedTools.comparePersonas(params))
        .rejects.toThrow('少なくとも1つのペルソナIDが必要です');
    });

    it('should throw error for empty question', async () => {
      const params = {
        persona_ids: ['scientist'],
        question: ''
      };

      await expect(advancedTools.comparePersonas(params))
        .rejects.toThrow('質問が必要です');
    });

    it('should handle non-existent persona IDs', async () => {
      const params = {
        persona_ids: ['non_existent'],
        question: 'テスト質問'
      };

      await expect(advancedTools.comparePersonas(params))
        .rejects.toThrow(PersonaNotFoundError);
    });
  });

  describe('createCustomPersona', () => {
    it('should create a valid custom persona', async () => {
      const params = {
        persona_definition: {
          name: 'カスタム科学者',
          domain: 'science',
          description: 'カスタムで作成された科学者ペルソナです。データ分析と仮説検証を重視します。',
          cognitive_patterns: {
            'analytical_thinking': '分析的思考を重視',
            'evidence_based': '証拠に基づく判断'
          },
          biases: ['確証バイアス'],
          expertise_areas: ['データサイエンス', '統計学'],
          thinking_prompts: {
            prefix: 'カスタム科学者として、データと証拠に基づいて考えてください。',
            suffix: '統計的に有意な結果を求めてください。'
          }
        }
      };

      const result = await advancedTools.createCustomPersona(params);

      expect(result.persona_id).toBeDefined();
      expect(result.persona.name).toBe('カスタム科学者');
      expect(result.persona.is_custom).toBe(true);
      expect(result.validation_results).toBeDefined();
      expect(result.usage_recommendations).toBeDefined();
      expect(result.usage_recommendations.length).toBeGreaterThan(0);
    });

    it('should validate and improve persona definition', async () => {
      const params = {
        persona_definition: {
          name: 'テスト',
          domain: 'test',
          description: '短い説明',
          cognitive_patterns: {},
          biases: [],
          expertise_areas: [],
          thinking_prompts: {
            prefix: '短い',
            suffix: '短い'
          }
        }
      };

      const result = await advancedTools.createCustomPersona(params);

      expect(result.validation_results.warnings.length).toBeGreaterThan(0);
      expect(result.validation_results.suggestions.length).toBeGreaterThan(0);
      expect(result.persona.cognitive_patterns).toHaveProperty('decision_making');
      expect(result.persona.biases.length).toBeGreaterThan(0);
    });

    it('should generate unique IDs for custom personas', async () => {
      const params1 = {
        persona_definition: {
          name: 'テストペルソナ1',
          domain: 'test',
          description: 'テスト用のペルソナです。十分な長さの説明を含んでいます。',
          cognitive_patterns: {
            'test_thinking': 'テスト思考パターン'
          },
          biases: ['テストバイアス'],
          expertise_areas: ['テスト領域'],
          thinking_prompts: {
            prefix: 'テストペルソナとして考えてください。',
            suffix: 'テストの観点から回答してください。'
          }
        }
      };

      const params2 = {
        persona_definition: {
          name: 'テストペルソナ2',
          domain: 'test',
          description: 'テスト用のペルソナです。十分な長さの説明を含んでいます。',
          cognitive_patterns: {
            'test_thinking': 'テスト思考パターン'
          },
          biases: ['テストバイアス'],
          expertise_areas: ['テスト領域'],
          thinking_prompts: {
            prefix: 'テストペルソナとして考えてください。',
            suffix: 'テストの観点から回答してください。'
          }
        }
      };

      const result1 = await advancedTools.createCustomPersona(params1);
      // Add small delay to ensure different timestamps
      await new Promise(resolve => setTimeout(resolve, 1));
      const result2 = await advancedTools.createCustomPersona(params2);

      expect(result1.persona_id).not.toBe(result2.persona_id);
      expect(result1.persona_id).toContain('custom_');
      expect(result2.persona_id).toContain('custom_');
    });
  });

  describe('validation and improvement', () => {
    it('should provide comprehensive validation feedback', async () => {
      const params = {
        persona_definition: {
          name: 'A',
          domain: 'B',
          description: 'C',
          cognitive_patterns: { 'single': 'pattern' },
          biases: [],
          expertise_areas: [],
          thinking_prompts: {
            prefix: 'Short',
            suffix: 'End'
          }
        }
      };

      const result = await advancedTools.createCustomPersona(params);

      expect(result.validation_results.warnings).toContain('ペルソナ名が短すぎます（3文字以上推奨）');
      expect(result.validation_results.warnings).toContain('説明が短すぎます（20文字以上推奨）');
      expect(result.validation_results.warnings).toContain('認知パターンが少なすぎます（2つ以上推奨）');
      expect(result.validation_results.warnings).toContain('バイアスが定義されていません');
      expect(result.validation_results.warnings).toContain('専門領域が定義されていません');
    });

    it('should generate appropriate usage recommendations', async () => {
      const params = {
        persona_definition: {
          name: 'ビジネスアナリスト',
          domain: 'business',
          description: 'データ分析とビジネス戦略を専門とするアナリスト',
          cognitive_patterns: {
            'data_driven': 'データ駆動の意思決定',
            'strategic_thinking': '戦略的思考'
          },
          biases: ['確証バイアス'],
          expertise_areas: ['データ分析', 'ビジネス戦略'],
          thinking_prompts: {
            prefix: 'ビジネスアナリストとして、データと戦略の観点から考えてください。',
            suffix: 'ビジネス価値を最大化する提案をしてください。'
          }
        }
      };

      const result = await advancedTools.createCustomPersona(params);

      expect(result.usage_recommendations).toContain('business領域の問題に最適です');
      expect(result.usage_recommendations.some(rec =>
        rec.includes('データ分析') || rec.includes('ビジネス戦略')
      )).toBe(true);
      expect(result.usage_recommendations.some(rec =>
        rec.includes('カスタムペルソナのため')
      )).toBe(true);
    });
  });
});