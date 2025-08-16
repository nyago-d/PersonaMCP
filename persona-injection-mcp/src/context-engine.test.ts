import { ContextEngine } from './context-engine';
import { Persona } from './types';

// Test personas for comparison
const testPersonas: Persona[] = [
  {
    id: 'scientist',
    name: '科学者',
    domain: 'science',
    description: '仮説検証と実証的思考を重視する研究者',
    cognitive_patterns: {
      'decision_making': 'データと証拠に基づく判断',
      'problem_solving': '仮説形成と実験による検証'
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
      'risk_tolerance': '高リスク高リターンを好む'
    },
    biases: ['楽観主義バイアス', 'スケーラビリティ重視'],
    expertise_areas: ['ビジネスモデル設計', '市場分析', '資金調達'],
    thinking_prompts: {
      prefix: 'シリコンバレーの起業家として、スケーラビリティと市場機会を重視して考えてください。',
      suffix: 'この解決策はどのようにスケールし、どのような市場機会を生み出すかも考慮してください。'
    },
    created_at: new Date(),
    is_custom: false
  }
];

describe('ContextEngine', () => {
  let contextEngine: ContextEngine;

  beforeEach(() => {
    contextEngine = new ContextEngine();
  });

  describe('generateContextInjection', () => {
    it('should generate context injection for a persona', () => {
      const persona = testPersonas[0];
      const context = contextEngine.generateContextInjection(persona, 'AI研究の問題');
      
      expect(context).toContain('科学者として考え、行動してください');
      expect(context).toContain('専門領域: science');
      expect(context).toContain('現在の問題コンテキスト: AI研究の問題');
      expect(context).toContain('科学者として、証拠に基づいて論理的に考えてください');
    });
  });

  describe('applyPersonaContext', () => {
    it('should create PersonaContext object', () => {
      const persona = testPersonas[0];
      const personaContext = contextEngine.applyPersonaContext(persona, 'テスト問題');
      
      expect(personaContext.persona).toBe(persona);
      expect(personaContext.problem_domain).toBe('テスト問題');
      expect(personaContext.context_injection).toContain('科学者として考え、行動してください');
      expect(personaContext.applied_at).toBeInstanceOf(Date);
    });
  });

  describe('generateConversationWrapper', () => {
    it('should generate prefix and suffix for conversation', () => {
      const persona = testPersonas[0];
      const wrapper = contextEngine.generateConversationWrapper(persona);
      
      expect(wrapper.prefix).toContain('科学者として考え、行動してください');
      expect(wrapper.suffix).toBe(persona.thinking_prompts.suffix);
    });
  });

  describe('comparePersonas', () => {
    it('should compare multiple personas', () => {
      const question = 'AIの倫理的な問題をどう解決すべきか？';
      const comparisons = contextEngine.comparePersonas(testPersonas, question);
      
      expect(comparisons).toHaveLength(2);
      
      // Check scientist comparison
      const scientistComparison = comparisons.find(c => c.persona.id === 'scientist');
      expect(scientistComparison).toBeDefined();
      expect(scientistComparison!.approach).toContain('科学者として');
      expect(scientistComparison!.approach).toContain('science');
      expect(scientistComparison!.key_differences.length).toBeGreaterThan(0);
      
      // Check entrepreneur comparison
      const entrepreneurComparison = comparisons.find(c => c.persona.id === 'entrepreneur');
      expect(entrepreneurComparison).toBeDefined();
      expect(entrepreneurComparison!.approach).toContain('起業家として');
      expect(entrepreneurComparison!.approach).toContain('business');
      expect(entrepreneurComparison!.key_differences.length).toBeGreaterThan(0);
    });

    it('should return empty array for no personas', () => {
      const comparisons = contextEngine.comparePersonas([], 'test question');
      expect(comparisons).toEqual([]);
    });
  });

  describe('generatePersonaSwitchSummary', () => {
    it('should generate summary for initial persona application', () => {
      const summary = contextEngine.generatePersonaSwitchSummary(null, testPersonas[0]);
      expect(summary).toContain('科学者のペルソナを適用しました');
      expect(summary).toContain('science領域の視点から考察します');
    });

    it('should generate summary for persona switching', () => {
      const summary = contextEngine.generatePersonaSwitchSummary(testPersonas[0], testPersonas[1]);
      expect(summary).toContain('ペルソナを科学者から起業家に切り替えました');
      expect(summary).toContain('視点がscienceからbusinessに変更されます');
    });
  });

  describe('validatePersonaForContextGeneration', () => {
    it('should validate complete persona', () => {
      const isValid = contextEngine.validatePersonaForContextGeneration(testPersonas[0]);
      expect(isValid).toBe(true);
    });

    it('should reject incomplete persona', () => {
      const incompletePersona = {
        ...testPersonas[0],
        thinking_prompts: { prefix: '', suffix: '' }
      };
      const isValid = contextEngine.validatePersonaForContextGeneration(incompletePersona);
      expect(isValid).toBe(false);
    });
  });
});