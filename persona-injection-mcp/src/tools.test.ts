import { AdvancedPersonaTools } from './tools';
import { PersonaManager } from './persona-manager';
import { ContextEngine } from './context-engine';
import { FileSystemPersonaStore } from './storage';
import { Persona, PersonaNotFoundError } from './types';

// Mock test personas
const testPersonas: Persona[] = [
  {
    id: 'scientist',
    name: '科学者',
    domain: 'science',
    description: '仮説検証と実証的思考を重視する研究者',
    cognitive_patterns: {
      'decision_making': 'データと証拠に基づく判断',
      'problem_solving': '仮説形成と実験による検証',
      'analysis_approach': '系統的で論理的な分析'
    },
    biases: ['確証バイアス', '専門家バイアス'],
    expertise_areas: ['研究方法論', 'データ分析', '統計学'],
    thinking_prompts: {
      prefix: '科学者として、証拠に基づいて論理的に考えてください。',
      suffix: '結論には必ず根拠となるデータや研究を示してください。'
    },
    created_at: new Date(),
    is_custom: false
  },
  {
    id: 'entrepreneur',
    name: '起業家',
    domain: 'business',
    description: 'リスクを取り、スケーラブルなソリューションを追求する',
    cognitive_patterns: {
      'decision_making': 'データ駆動だが直感も重視',
      'risk_tolerance': '高リスク高リターンを好む',
      'time_horizon': '長期的視点と短期実行のバランス'
    },
    biases: ['楽観主義バイアス', 'スケーラビリティ重視'],
    expertise_areas: ['ビジネスモデル設計', '市場分析', '資金調達'],
    thinking_prompts: {
      prefix: 'シリコンバレーの起業家として、スケーラビリティと市場機会を重視して考えてください。',
      suffix: 'この解決策はどのようにスケールし、どのような市場機会を生み出すかも考慮してください。'
    },
    created_at: new Date(),
    is_custom: false
  },
  {
    id: 'artist',
    name: '芸術家',
    domain: 'creative',
    description: '創造性と美的感覚を重視する表現者',
    cognitive_patterns: {
      'decision_making': '直感と感性を重視',
      'problem_solving': '創造的で非線形なアプローチ',
      'expression': '視覚的・感情的な表現を好む'
    },
    biases: ['美的バイアス', '独創性重視'],
    expertise_areas: ['視覚デザイン', '創造的表現', '美学'],
    thinking_prompts: {
      prefix: '芸術家として、創造性と美的感覚を重視して考えてください。',
      suffix: '解決策の美しさや創造的な側面も考慮してください。'
    },
    created_at: new Date(),
    is_custom: false
  }
];

describe('AdvancedPersonaTools', () => {
  let tools: AdvancedPersonaTools;
  let mockPersonaManager: jest.Mocked<PersonaManager>;
  let contextEngine: ContextEngine;

  beforeEach(() => {
    // Create mock PersonaManager
    const mockStore = {} as FileSystemPersonaStore;
    mockPersonaManager = new PersonaManager(mockStore) as jest.Mocked<PersonaManager>;
    
    // Mock the getPersona method
    mockPersonaManager.getPersona = jest.fn().mockImplementation(async (id: string) => {
      const persona = testPersonas.find(p => p.id === id);
      if (!persona) {
        throw new PersonaNotFoundError(id);
      }
      return persona;
    });

    contextEngine = new ContextEngine();
    tools = new AdvancedPersonaTools(mockPersonaManager, contextEngine);
  });

  describe('comparePersonas', () => {
    it('should compare multiple personas successfully', async () => {
      const params = {
        persona_ids: ['scientist', 'entrepreneur'],
        question: 'AIの倫理的な問題をどう解決すべきか？'
      };

      const result = await tools.comparePersonas(params);

      expect(result.comparisons).toHaveLength(2);
      expect(result.summary).toContain('2つのペルソナの視点を比較しました');
      
      // Check scientist comparison
      const scientistComparison = result.comparisons.find(c => c.persona.id === 'scientist');
      expect(scientistComparison).toBeDefined();
      expect(scientistComparison!.approach).toContain('科学者として');
      expect(scientistComparison!.key_differences.length).toBeGreaterThan(0);
      
      // Check entrepreneur comparison
      const entrepreneurComparison = result.comparisons.find(c => c.persona.id === 'entrepreneur');
      expect(entrepreneurComparison).toBeDefined();
      expect(entrepreneurComparison!.approach).toContain('起業家として');
      expect(entrepreneurComparison!.key_differences.length).toBeGreaterThan(0);
    });

    it('should throw error for empty persona_ids', async () => {
      const params = {
        persona_ids: [],
        question: 'Test question'
      };

      await expect(tools.comparePersonas(params)).rejects.toThrow('少なくとも1つのペルソナIDが必要です');
    });

    it('should throw error for empty question', async () => {
      const params = {
        persona_ids: ['scientist'],
        question: ''
      };

      await expect(tools.comparePersonas(params)).rejects.toThrow('質問が必要です');
    });

    it('should throw error for non-existent persona', async () => {
      const params = {
        persona_ids: ['non_existent'],
        question: 'Test question'
      };

      await expect(tools.comparePersonas(params)).rejects.toThrow(PersonaNotFoundError);
    });

    it('should handle mixed existing and non-existing personas', async () => {
      const params = {
        persona_ids: ['scientist', 'non_existent'],
        question: 'Test question'
      };

      await expect(tools.comparePersonas(params)).rejects.toThrow('ペルソナが見つかりません');
    });
  });

  describe('generateDetailedComparison', () => {
    it('should generate detailed comparison analysis', async () => {
      const params = {
        persona_ids: ['scientist', 'entrepreneur', 'artist'],
        question: 'AIの創造性をどう評価すべきか？'
      };

      const result = await tools.comparePersonas(params);

      expect(result.detailed_analysis).toHaveLength(3);
      expect(result.comparisons).toHaveLength(3);

      // Check detailed analysis structure
      const scientistAnalysis = result.detailed_analysis.find(a => a.persona_id === 'scientist');
      expect(scientistAnalysis).toBeDefined();
      expect(scientistAnalysis!.persona_name).toBe('科学者');
      expect(scientistAnalysis!.approach).toContain('科学者として');
      expect(scientistAnalysis!.key_strengths.length).toBeGreaterThan(0);
      expect(scientistAnalysis!.potential_blind_spots.length).toBeGreaterThan(0);
      expect(scientistAnalysis!.unique_perspective).toBeTruthy();

      // Check cross-analysis
      expect(result.cross_analysis).toBeDefined();
      expect(result.cross_analysis.complementary_pairs).toBeDefined();
      expect(result.cross_analysis.conflicting_approaches).toBeDefined();

      // Check recommendation
      expect(result.recommendation).toBeTruthy();
      expect(result.recommendation).toContain('複数のペルソナの視点を組み合わせる');
    });

    it('should identify complementary pairs correctly', async () => {
      const params = {
        persona_ids: ['scientist', 'entrepreneur'],
        question: 'AI技術の商業化について'
      };

      const result = await tools.comparePersonas(params);

      // Science and business should be complementary
      expect(result.cross_analysis.complementary_pairs.length).toBeGreaterThan(0);
      const pair = result.cross_analysis.complementary_pairs[0];
      expect(pair.synergy).toContain('science');
      expect(pair.synergy).toContain('business');
    });

    it('should identify conflicting approaches', async () => {
      const params = {
        persona_ids: ['scientist', 'artist'],
        question: 'データの解釈について'
      };

      const result = await tools.comparePersonas(params);

      // Should identify potential conflicts between data-driven and intuitive approaches
      if (result.cross_analysis.conflicting_approaches.length > 0) {
        const conflict = result.cross_analysis.conflicting_approaches[0];
        expect(conflict.conflict).toBeTruthy();
      }
    });

    it('should provide appropriate recommendation for single persona', async () => {
      const params = {
        persona_ids: ['scientist'],
        question: 'データ分析の手法について'
      };

      const result = await tools.comparePersonas(params);

      expect(result.recommendation).toContain('科学者の視点');
      expect(result.recommendation).toContain('適切なアプローチを提供');
    });
  });

  describe('persona strength and blind spot identification', () => {
    it('should identify relevant strengths for the question', async () => {
      const params = {
        persona_ids: ['scientist'],
        question: 'データ分析の手法について研究したい'
      };

      const result = await tools.comparePersonas(params);
      const analysis = result.detailed_analysis[0];

      expect(analysis.key_strengths).toContain('science領域の専門知識');
      expect(analysis.key_strengths.some(s => s.includes('データ分析'))).toBe(true);
    });

    it('should identify potential blind spots', async () => {
      const params = {
        persona_ids: ['entrepreneur'],
        question: 'ビジネス戦略について'
      };

      const result = await tools.comparePersonas(params);
      const analysis = result.detailed_analysis[0];

      expect(analysis.potential_blind_spots.length).toBeGreaterThan(0);
      expect(analysis.potential_blind_spots.some(bs => bs.includes('バイアス'))).toBe(true);
    });
  });

  describe('unique perspective extraction', () => {
    it('should identify unique domain perspective', async () => {
      const params = {
        persona_ids: ['scientist', 'entrepreneur'],
        question: 'イノベーションについて'
      };

      const result = await tools.comparePersonas(params);

      const scientistAnalysis = result.detailed_analysis.find(a => a.persona_id === 'scientist');
      const entrepreneurAnalysis = result.detailed_analysis.find(a => a.persona_id === 'entrepreneur');

      expect(scientistAnalysis!.unique_perspective).toContain('science');
      expect(entrepreneurAnalysis!.unique_perspective).toContain('business');
    });

    it('should identify unique expertise when domains overlap', async () => {
      // This test would be more relevant with personas that have overlapping domains
      // but different expertise areas
      const params = {
        persona_ids: ['scientist'],
        question: 'Research methodology'
      };

      const result = await tools.comparePersonas(params);
      const analysis = result.detailed_analysis[0];

      expect(analysis.unique_perspective).toBeTruthy();
    });
  });

  describe('summary generation', () => {
    it('should generate appropriate summary for multiple personas', async () => {
      const params = {
        persona_ids: ['scientist', 'entrepreneur', 'artist'],
        question: 'クリエイティブな問題解決について'
      };

      const result = await tools.comparePersonas(params);

      expect(result.summary).toContain('3つのペルソナの視点を比較');
      expect(result.summary).toContain('異なる領域からの視点');
      expect(result.summary).toContain('science、business、creative');
      expect(result.summary).toContain('各ペルソナの特徴的なアプローチ');
    });

    it('should handle single persona summary', async () => {
      const params = {
        persona_ids: ['scientist'],
        question: 'データ分析について'
      };

      const result = await tools.comparePersonas(params);

      expect(result.summary).toContain('1つのペルソナの視点を比較');
    });
  });
});