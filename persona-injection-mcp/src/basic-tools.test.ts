import { BasicPersonaTools } from './tools';
import { PersonaManager } from './persona-manager';
import { ContextEngine } from './context-engine';
import { FileSystemPersonaStore } from './storage';
import { Persona, PersonaNotFoundError, PersonaSuggestion } from './types';

// テスト用のペルソナデータ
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
  },
  {
    id: 'artist',
    name: '芸術家',
    domain: 'creative',
    description: '創造性と美的感覚を重視する表現者',
    cognitive_patterns: {
      'decision_making': '直感と感性を重視',
      'problem_solving': '創造的で非線形なアプローチ'
    },
    biases: ['美的バイアス', '独創性重視'],
    expertise_areas: ['視覚デザイン', '創造的表現', '美学'],
    thinking_prompts: {
      prefix: '芸術家として、創造性と美的感覚を重視して考えてください。',
      suffix: '解決策の美しさや創造的な側面も考慮してください。'
    },
    created_at: new Date(),
    is_custom: true
  }
];

describe('BasicPersonaTools', () => {
  let basicTools: BasicPersonaTools;
  let mockPersonaManager: jest.Mocked<PersonaManager>;
  let contextEngine: ContextEngine;

  beforeEach(() => {
    // PersonaManagerのモックを作成
    const mockStore = {} as FileSystemPersonaStore;
    mockPersonaManager = new PersonaManager(mockStore) as jest.Mocked<PersonaManager>;
    
    // PersonaManagerのメソッドをモック
    mockPersonaManager.getPersonas = jest.fn().mockResolvedValue(testPersonas);
    mockPersonaManager.getPersona = jest.fn().mockImplementation(async (id: string) => {
      const persona = testPersonas.find(p => p.id === id);
      if (!persona) {
        throw new PersonaNotFoundError(id);
      }
      return persona;
    });
    mockPersonaManager.searchPersonasByDomain = jest.fn().mockImplementation(async (domain: string) => {
      return testPersonas.filter(p => p.domain.includes(domain));
    });
    mockPersonaManager.suggestPersonas = jest.fn().mockImplementation(async (request) => {
      // 簡単な提案ロジック
      const suggestions: PersonaSuggestion[] = testPersonas.map((persona, index) => ({
        persona,
        confidence: 0.8 - (index * 0.1),
        reasoning: `${persona.domain}領域の専門知識が問題に適合`
      }));
      return suggestions.slice(0, request.max_suggestions || 5);
    });

    contextEngine = new ContextEngine();
    basicTools = new BasicPersonaTools(mockPersonaManager, contextEngine);
  });

  describe('listPersonas', () => {
    it('全てのペルソナを一覧表示できる', async () => {
      const result = await basicTools.listPersonas();

      expect(result.personas).toHaveLength(3);
      expect(result.total_count).toBe(3);
      expect(result.filtered_by_domain).toBeUndefined();

      // 各ペルソナの基本情報が含まれているかチェック
      const scientistPersona = result.personas.find(p => p.id === 'scientist');
      expect(scientistPersona).toBeDefined();
      expect(scientistPersona!.name).toBe('科学者');
      expect(scientistPersona!.domain).toBe('science');
      expect(scientistPersona!.is_custom).toBe(false);
    });

    it('ドメインでフィルタリングできる', async () => {
      const result = await basicTools.listPersonas({ domain: 'science' });

      expect(result.personas).toHaveLength(1);
      expect(result.total_count).toBe(1);
      expect(result.filtered_by_domain).toBe('science');
      expect(result.personas[0].id).toBe('scientist');
    });

    it('存在しないドメインでフィルタリングした場合は空の結果を返す', async () => {
      mockPersonaManager.searchPersonasByDomain.mockResolvedValue([]);
      
      const result = await basicTools.listPersonas({ domain: 'nonexistent' });

      expect(result.personas).toHaveLength(0);
      expect(result.total_count).toBe(0);
      expect(result.filtered_by_domain).toBe('nonexistent');
    });
  });

  describe('getPersonaDetails', () => {
    it('ペルソナの詳細情報を取得できる', async () => {
      const result = await basicTools.getPersonaDetails({ persona_id: 'scientist' });

      expect(result.persona.id).toBe('scientist');
      expect(result.persona.name).toBe('科学者');
      expect(result.context_preview).toContain('科学者として');
      expect(result.usage_suggestions.length).toBeGreaterThan(0);
      expect(result.usage_suggestions[0]).toContain('science領域の問題解決に最適');
    });

    it('存在しないペルソナIDでエラーを投げる', async () => {
      await expect(basicTools.getPersonaDetails({ persona_id: 'nonexistent' }))
        .rejects.toThrow(PersonaNotFoundError);
    });

    it('空のペルソナIDでエラーを投げる', async () => {
      await expect(basicTools.getPersonaDetails({ persona_id: '' }))
        .rejects.toThrow('ペルソナIDが必要です');
    });

    it('使用提案が適切に生成される', async () => {
      const result = await basicTools.getPersonaDetails({ persona_id: 'entrepreneur' });

      expect(result.usage_suggestions).toContain('business領域の問題解決に最適');
      expect(result.usage_suggestions.some(s => s.includes('ビジネスモデル設計'))).toBe(true);
      expect(result.usage_suggestions.some(s => s.includes('戦略立案'))).toBe(true);
    });
  });

  describe('applyPersona', () => {
    it('ペルソナを適用できる', async () => {
      const result = await basicTools.applyPersona({ 
        persona_id: 'scientist',
        context: 'AI研究について考えたい'
      });

      expect(result.applied_context.persona.id).toBe('scientist');
      expect(result.applied_context.problem_domain).toBe('AI研究について考えたい');
      expect(result.context_injection).toContain('科学者として');
      expect(result.context_injection).toContain('AI研究について考えたい');
      expect(result.persona_summary).toContain('科学者（science領域）を適用しました');
      expect(result.usage_tips.length).toBeGreaterThan(0);
    });

    it('コンテキストなしでもペルソナを適用できる', async () => {
      const result = await basicTools.applyPersona({ persona_id: 'artist' });

      expect(result.applied_context.persona.id).toBe('artist');
      expect(result.applied_context.problem_domain).toBeUndefined();
      expect(result.context_injection).toContain('芸術家として');
      expect(result.persona_summary).toContain('芸術家（creative領域）を適用しました');
    });

    it('存在しないペルソナIDでエラーを投げる', async () => {
      await expect(basicTools.applyPersona({ persona_id: 'nonexistent' }))
        .rejects.toThrow(PersonaNotFoundError);
    });

    it('空のペルソナIDでエラーを投げる', async () => {
      await expect(basicTools.applyPersona({ persona_id: '' }))
        .rejects.toThrow('ペルソナIDが必要です');
    });

    it('使用のヒントが適切に生成される', async () => {
      const result = await basicTools.applyPersona({ persona_id: 'scientist' });

      expect(result.usage_tips.some(tip => tip.includes('確証バイアス'))).toBe(true);
      expect(result.usage_tips.some(tip => tip.includes('science'))).toBe(true);
      expect(result.usage_tips.some(tip => tip.includes('起業家ペルソナとの組み合わせ'))).toBe(true);
    });
  });



  describe('プライベートメソッドの動作確認', () => {
    it('ドメイン別の使用提案が正しく生成される', async () => {
      // business ドメイン
      const businessResult = await basicTools.getPersonaDetails({ persona_id: 'entrepreneur' });
      expect(businessResult.usage_suggestions.some(s => s.includes('戦略立案'))).toBe(true);

      // science ドメイン
      const scienceResult = await basicTools.getPersonaDetails({ persona_id: 'scientist' });
      expect(scienceResult.usage_suggestions.some(s => s.includes('研究計画'))).toBe(true);

      // creative ドメイン
      const creativeResult = await basicTools.getPersonaDetails({ persona_id: 'artist' });
      expect(creativeResult.usage_suggestions.some(s => s.includes('アイデア発想'))).toBe(true);
    });

    it('ペルソナサマリーが適切に生成される', async () => {
      const result = await basicTools.applyPersona({ persona_id: 'scientist' });
      
      expect(result.persona_summary).toContain('科学者（science領域）を適用しました');
      expect(result.persona_summary).toContain('仮説検証と実証的思考を重視する研究者');
      expect(result.persona_summary).toContain('主な思考パターン:');
      expect(result.persona_summary).toContain('専門領域:');
    });
  });
});