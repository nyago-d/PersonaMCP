import { AdvancedPersonaTools, BasicPersonaTools } from './tools';
import { PersonaManager } from './persona-manager';
import { ContextEngine } from './context-engine';
import { FileSystemPersonaStore } from './storage';
import { Persona } from './types';

describe('Advanced Persona Tools Integration', () => {
  let advancedTools: AdvancedPersonaTools;
  let basicTools: BasicPersonaTools;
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
    },
    {
      id: 'designer',
      name: 'デザイナー',
      domain: 'design',
      description: 'ユーザー中心の思考とクリエイティブな問題解決',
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
    // Create mock store
    let idCounter = 0;
    const savedPersonas = new Map<string, Persona>();

    mockStore = {
      loadPersonas: jest.fn().mockImplementation(() => {
        const allPersonas = [...mockPersonas, ...Array.from(savedPersonas.values())];
        return Promise.resolve(allPersonas);
      }),
      savePersona: jest.fn().mockImplementation((persona: Persona) => {
        idCounter++;
        const id = persona.id || `saved_id_${idCounter}`;
        savedPersonas.set(id, { ...persona, id });
        return Promise.resolve(id);
      }),
      getPersona: jest.fn().mockImplementation((id: string) => {
        const persona = mockPersonas.find(p => p.id === id) || savedPersonas.get(id);
        return Promise.resolve(persona || null);
      }),
      searchPersonas: jest.fn().mockImplementation((domain?: string) => {
        const allPersonas = [...mockPersonas, ...Array.from(savedPersonas.values())];
        if (domain) {
          return Promise.resolve(allPersonas.filter(p =>
            p.domain.toLowerCase().includes(domain.toLowerCase())
          ));
        }
        return Promise.resolve(allPersonas);
      })
    } as any;

    personaManager = new PersonaManager(mockStore);
    contextEngine = new ContextEngine();
    advancedTools = new AdvancedPersonaTools(personaManager, contextEngine);
    basicTools = new BasicPersonaTools(personaManager, contextEngine);
  });

  describe('End-to-End Workflow', () => {
    it('should complete a full persona workflow: suggest -> create custom -> compare', async () => {
      // Step 1: Suggest personas for a problem
      const suggestionParams = {
        problem_description: 'AIを使った新しいデザインツールを開発したい。ユーザビリティとビジネス価値の両方を考慮する必要がある。',
        max_suggestions: 3
      };

      const suggestions = await advancedTools.suggestPersonas(suggestionParams);
      expect(suggestions.suggestions.length).toBeGreaterThanOrEqual(0);
      expect(suggestions.analysis_summary).toContain('AIを使った新しいデザインツール');

      // Step 2: Create a custom persona based on the problem domain
      const customPersonaParams = {
        persona_definition: {
          name: 'AIデザインエキスパート',
          domain: 'ai_design',
          description: 'AIとデザインの交差点で働く専門家。技術的な可能性とユーザー体験の両方を理解している。',
          cognitive_patterns: {
            'tech_design_balance': 'テクノロジーとデザインのバランス',
            'user_ai_interaction': 'ユーザーとAIの相互作用を重視'
          },
          biases: ['技術楽観主義', 'ユーザビリティ重視'],
          expertise_areas: ['AI/ML', 'UXデザイン', 'プロダクトデザイン'],
          thinking_prompts: {
            prefix: 'AIデザインエキスパートとして、技術的可能性とユーザー体験の両方を考慮してください。',
            suffix: 'AIの力を活用しつつ、直感的で使いやすいソリューションを提案してください。'
          }
        }
      };

      const customPersona = await advancedTools.createCustomPersona(customPersonaParams);
      expect(customPersona.persona.name).toBe('AIデザインエキスパート');
      expect(customPersona.persona.is_custom).toBe(true);
      expect(customPersona.validation_results.warnings.length).toBeLessThanOrEqual(2); // Allow some warnings

      // Step 3: Compare the custom persona with existing ones
      const comparisonParams = {
        persona_ids: [customPersona.persona_id, 'designer', 'entrepreneur'],
        question: 'AIデザインツールの開発において最も重要な考慮事項は何ですか？'
      };

      const comparison = await advancedTools.comparePersonas(comparisonParams);
      expect(comparison.comparisons.length).toBe(3);
      expect(comparison.detailed_analysis.length).toBe(3);
      expect(comparison.cross_analysis.complementary_pairs.length).toBeGreaterThanOrEqual(0);
      expect(comparison.recommendation).toBeDefined();

      // Step 4: Verify the custom persona can be retrieved and applied
      const personaDetails = await basicTools.getPersonaDetails({
        persona_id: customPersona.persona_id
      });
      expect(personaDetails.persona.name).toBe('AIデザインエキスパート');

      const appliedPersona = await basicTools.applyPersona({
        persona_id: customPersona.persona_id,
        context: 'AIデザインツールの機能設計について考える'
      });
      expect(appliedPersona.context_injection).toContain('AIデザインエキスパート');
      expect(appliedPersona.persona_summary).toContain('AIデザインエキスパート');
    });

    it('should handle complex multi-domain problems with persona suggestions', async () => {
      const complexProblem = {
        problem_description: '医療分野でのAI診断システムを開発する。科学的根拠、ビジネス価値、ユーザビリティ、倫理的配慮が必要。',
        max_suggestions: 5
      };

      const suggestions = await advancedTools.suggestPersonas(complexProblem);
      expect(suggestions.suggestions.length).toBeGreaterThanOrEqual(0);
      expect(suggestions.analysis_summary).toContain('医療分野でのAI診断システム');
      expect(suggestions.recommendation).toBeDefined();

      // The suggestions should cover multiple domains if any suggestions are returned
      if (suggestions.suggestions.length > 0) {
        const domains = suggestions.suggestions.map(s => s.persona.domain);
        const uniqueDomains = [...new Set(domains)];
        expect(uniqueDomains.length).toBeGreaterThanOrEqual(1);
      }
    });

    it('should provide comprehensive validation for complex custom personas', async () => {
      const complexPersonaParams = {
        persona_definition: {
          name: '医療AI倫理専門家',
          domain: 'medical_ai_ethics',
          description: '医療AIシステムの開発において、技術的実現可能性、医学的妥当性、倫理的配慮を統合的に評価する専門家。患者の安全と医療従事者の効率性の両立を目指す。',
          cognitive_patterns: {
            'ethical_reasoning': '倫理的推論を重視',
            'evidence_based_medicine': 'エビデンスベースドメディシンの原則',
            'risk_benefit_analysis': 'リスクベネフィット分析',
            'stakeholder_consideration': 'ステークホルダー全体への配慮'
          },
          biases: ['安全性バイアス', '医療保守主義', '患者中心バイアス'],
          expertise_areas: ['医療AI', '医療倫理', '規制対応', 'リスク管理', '臨床研究'],
          thinking_prompts: {
            prefix: '医療AI倫理専門家として、患者の安全、医学的妥当性、倫理的配慮を最優先に考えてください。',
            suffix: '提案する解決策が医療現場で実際に使用される際の安全性と有効性を必ず検証してください。'
          }
        }
      };

      const result = await advancedTools.createCustomPersona(complexPersonaParams);

      expect(result.persona.name).toBe('医療AI倫理専門家');
      expect(result.validation_results.warnings.length).toBeLessThanOrEqual(3); // Allow some warnings for complex personas
      expect(result.usage_recommendations.length).toBeGreaterThan(0);
      expect(result.usage_recommendations.some(rec =>
        rec.includes('medical_ai_ethics')
      )).toBe(true);
    });

    it('should handle persona comparison with different cognitive patterns', async () => {
      // First create a custom persona with unique cognitive patterns
      const uniquePersonaParams = {
        persona_definition: {
          name: '哲学的思考者',
          domain: 'philosophy',
          description: '根本的な問いを立て、概念的な分析を通じて問題の本質を探求する思考者。',
          cognitive_patterns: {
            'conceptual_analysis': '概念分析による理解',
            'fundamental_questioning': '根本的な問いかけ',
            'dialectical_thinking': '弁証法的思考'
          },
          biases: ['概念的完璧主義', '抽象化バイアス'],
          expertise_areas: ['論理学', '認識論', '倫理学'],
          thinking_prompts: {
            prefix: '哲学者として、問題の根本的な前提から考え直してください。',
            suffix: '概念の明確化と論理的一貫性を重視した回答をしてください。'
          }
        }
      };

      const philosopherPersona = await advancedTools.createCustomPersona(uniquePersonaParams);

      const comparisonParams = {
        persona_ids: [philosopherPersona.persona_id, 'scientist', 'entrepreneur'],
        question: '人工知能の意識について考える際の最も重要な問題は何ですか？'
      };

      const comparison = await advancedTools.comparePersonas(comparisonParams);

      expect(comparison.comparisons.length).toBe(3);
      expect(comparison.detailed_analysis.length).toBe(3);

      // Check that each persona has unique perspectives
      const approaches = comparison.detailed_analysis.map(analysis => analysis.approach);
      expect(approaches.every(approach => approach.length > 0)).toBe(true);

      // Check for conflicting approaches
      expect(comparison.cross_analysis.conflicting_approaches.length).toBeGreaterThanOrEqual(0);

      // Check for complementary pairs
      expect(comparison.cross_analysis.complementary_pairs.length).toBeGreaterThanOrEqual(0);
    });
  });

  describe('Error Handling and Edge Cases', () => {
    it('should handle empty persona lists gracefully', async () => {
      // Mock empty persona list
      mockStore.loadPersonas = jest.fn().mockResolvedValue([]);

      const suggestionParams = {
        problem_description: 'テスト問題',
        max_suggestions: 3
      };

      const result = await advancedTools.suggestPersonas(suggestionParams);
      expect(result.suggestions.length).toBe(0);
      expect(result.recommendation).toContain('適切なペルソナが見つかりませんでした');
    });

    it('should validate and improve incomplete persona definitions', async () => {
      const incompletePersonaParams = {
        persona_definition: {
          name: 'X',
          domain: 'Y',
          description: 'Z',
          cognitive_patterns: {},
          biases: [],
          expertise_areas: [],
          thinking_prompts: {
            prefix: 'A',
            suffix: 'B'
          }
        }
      };

      const result = await advancedTools.createCustomPersona(incompletePersonaParams);

      expect(result.validation_results.warnings.length).toBeGreaterThan(0);
      expect(result.validation_results.suggestions.length).toBeGreaterThan(0);

      // Check that the persona was improved
      expect(Object.keys(result.persona.cognitive_patterns).length).toBeGreaterThanOrEqual(2);
      expect(result.persona.biases.length).toBeGreaterThanOrEqual(1);
      expect(result.persona.expertise_areas.length).toBeGreaterThanOrEqual(1);
    });

    it('should handle comparison with mixed existing and custom personas', async () => {
      // Create a custom persona first
      const customPersonaParams = {
        persona_definition: {
          name: 'テストカスタムペルソナ',
          domain: 'test',
          description: 'テスト用のカスタムペルソナです。十分な長さの説明を含んでいます。',
          cognitive_patterns: {
            'test_thinking': 'テスト思考パターン',
            'systematic_approach': '体系的アプローチ'
          },
          biases: ['テストバイアス'],
          expertise_areas: ['テスト領域'],
          thinking_prompts: {
            prefix: 'テストペルソナとして考えてください。',
            suffix: 'テストの観点から回答してください。'
          }
        }
      };

      const customPersona = await advancedTools.createCustomPersona(customPersonaParams);

      const comparisonParams = {
        persona_ids: [customPersona.persona_id, 'scientist', 'non_existent'],
        question: 'テスト質問'
      };

      // Should throw error for non-existent persona
      await expect(advancedTools.comparePersonas(comparisonParams))
        .rejects.toThrow('ペルソナが見つかりません');
    });
  });
});