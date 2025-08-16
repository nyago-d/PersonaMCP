import { BasicPersonaTools } from './tools';
import { PersonaManager } from './persona-manager';
import { ContextEngine } from './context-engine';
import { FileSystemPersonaStore } from './storage';
import { Persona } from './types';

/**
 * 基本ペルソナ操作ツールの統合テスト
 * 実際のワークフローをテストして、要件が満たされているかを確認
 */

// 実際のペルソナデータ（デフォルトペルソナセットの一部）
const integrationTestPersonas: Persona[] = [
  {
    id: 'scientist_researcher',
    name: '科学研究者',
    domain: 'science',
    description: '仮説検証と実証的思考を重視し、データに基づいた論理的な分析を行う研究者',
    cognitive_patterns: {
      'decision_making': 'データと証拠に基づく客観的判断',
      'problem_solving': '仮説形成→実験設計→検証→結論のサイクル',
      'analysis_approach': '系統的で再現可能な分析手法',
      'risk_assessment': '統計的有意性と信頼区間を重視'
    },
    biases: ['確証バイアス', '専門家バイアス', '統計的有意性への過度な依存'],
    expertise_areas: ['研究方法論', 'データ分析', '統計学', '実験設計', '論文執筆'],
    thinking_prompts: {
      prefix: '科学研究者として、証拠に基づいて論理的かつ客観的に考えてください。仮説を立て、それを検証する方法を考え、データの解釈は慎重に行ってください。',
      suffix: '結論には必ず根拠となるデータ、研究、または理論的背景を示し、限界や不確実性についても言及してください。'
    },
    created_at: new Date(),
    is_custom: false
  },
  {
    id: 'silicon_valley_entrepreneur',
    name: 'シリコンバレー起業家',
    domain: 'business',
    description: '高いリスク許容度を持ち、スケーラブルで破壊的なイノベーションを追求する起業家',
    cognitive_patterns: {
      'decision_making': 'データ駆動だが直感と速度も重視',
      'risk_tolerance': '高リスク高リターンを積極的に追求',
      'time_horizon': '長期ビジョンと短期実行のバランス',
      'problem_solving': 'MVP思考、反復改善、ピボット戦略'
    },
    biases: ['楽観主義バイアス', 'スケーラビリティ重視', '技術ソリューション偏重'],
    expertise_areas: ['ビジネスモデル設計', '市場分析', '資金調達', 'チーム構築', 'プロダクト開発'],
    thinking_prompts: {
      prefix: 'シリコンバレーの起業家として考えてください。スケーラビリティ、市場機会、競合優位性を常に意識し、大胆で革新的なアプローチを取ってください。',
      suffix: 'この解決策はどのようにスケールし、どのような市場機会を生み出し、どのように収益化できるかも考慮してください。'
    },
    created_at: new Date(),
    is_custom: false
  },
  {
    id: 'creative_artist',
    name: '創造的芸術家',
    domain: 'creative',
    description: '美的感覚と創造性を重視し、従来の枠にとらわれない表現と発想を追求する芸術家',
    cognitive_patterns: {
      'decision_making': '直感と感性を重視、美的価値を優先',
      'problem_solving': '非線形で創造的なアプローチ',
      'expression': '視覚的・感情的・象徴的な表現を好む',
      'inspiration_source': '自然、人間の感情、文化的背景から着想'
    },
    biases: ['美的バイアス', '独創性重視', '感情的判断の優先'],
    expertise_areas: ['視覚デザイン', '創造的表現', '美学', 'コンセプト開発', '文化的洞察'],
    thinking_prompts: {
      prefix: '創造的な芸術家として、美しさ、独創性、感情的な響きを重視して考えてください。従来の枠にとらわれず、新しい視点や表現方法を探求してください。',
      suffix: '解決策の美しさ、創造的な側面、人々の感情に与える影響も考慮してください。'
    },
    created_at: new Date(),
    is_custom: false
  }
];

class MockPersonaManager extends PersonaManager {
  private personas: Map<string, Persona> = new Map();

  constructor() {
    super({} as any);
    integrationTestPersonas.forEach(persona => {
      this.personas.set(persona.id, persona);
    });
  }

  async getPersonas(domain?: string): Promise<Persona[]> {
    const allPersonas = Array.from(this.personas.values());
    if (!domain) return allPersonas;
    return allPersonas.filter(p => p.domain.includes(domain));
  }

  async getPersona(personaId: string): Promise<Persona> {
    const persona = this.personas.get(personaId);
    if (!persona) {
      throw new Error(`Persona with ID '${personaId}' not found`);
    }
    return persona;
  }

  async searchPersonasByDomain(domain: string): Promise<Persona[]> {
    return Array.from(this.personas.values()).filter(p =>
      p.domain.toLowerCase().includes(domain.toLowerCase())
    );
  }

  async suggestPersonas(request: any): Promise<any[]> {
    const allPersonas = Array.from(this.personas.values());

    // 簡単な提案ロジック：問題の説明にキーワードが含まれているかチェック
    const suggestions = allPersonas.map(persona => {
      let confidence = 0.5; // ベース信頼度

      // ドメインマッチング
      if (request.problem_description.toLowerCase().includes(persona.domain)) {
        confidence += 0.3;
      }

      // キーワードマッチング（より柔軟に）
      const keywords = ['データ', 'サイエンス', '研究', 'science', 'data'];
      if (persona.domain === 'science') {
        keywords.forEach(keyword => {
          if (request.problem_description.toLowerCase().includes(keyword)) {
            confidence += 0.1;
          }
        });
      }

      // 専門領域マッチング
      persona.expertise_areas.forEach(area => {
        if (request.problem_description.toLowerCase().includes(area.toLowerCase())) {
          confidence += 0.1;
        }
      });

      return {
        persona,
        confidence: Math.min(confidence, 1.0),
        reasoning: `${persona.domain}領域の専門知識と${persona.expertise_areas[0]}の経験が問題解決に適合`
      };
    });

    // 信頼度でソートして上位を返す
    suggestions.sort((a, b) => b.confidence - a.confidence);
    return suggestions.slice(0, request.max_suggestions || 5);
  }
}

describe('BasicPersonaTools 統合テスト', () => {
  let basicTools: BasicPersonaTools;
  let personaManager: MockPersonaManager;
  let contextEngine: ContextEngine;

  beforeEach(() => {
    personaManager = new MockPersonaManager();
    contextEngine = new ContextEngine();
    basicTools = new BasicPersonaTools(personaManager, contextEngine);
  });

  describe('要件1の検証: 問題領域に基づくペルソナの動的注入', () => {
    it('要件1.1: 問題領域に適したペルソナを取得できる', async () => {
      const result = await basicTools.listPersonas({ domain: 'science' });

      expect(result.personas.length).toBeGreaterThan(0);

      // 科学研究者が含まれることを確認
      const sciencePersona = result.personas.find(p => p.domain === 'science');
      expect(sciencePersona).toBeDefined();
      expect(sciencePersona!.domain).toBe('science');

      console.log('\n✅ 要件1.1検証: 問題領域に基づくペルソナ取得');
      console.log(`科学領域のペルソナ: ${sciencePersona!.name}`);
      console.log(`説明: ${sciencePersona!.description}`);
    });

    it('要件1.2: ペルソナ選択時に特定の思考パターンとバイアスを注入する', async () => {
      const result = await basicTools.applyPersona({
        persona_id: 'scientist_researcher',
        context: 'AI技術の倫理的影響について分析したい'
      });

      expect(result.context_injection).toContain('科学研究者として');
      expect(result.context_injection).toContain('証拠に基づいて');
      expect(result.context_injection).toContain('AI技術の倫理的影響について分析したい');
      expect(result.applied_context.persona.cognitive_patterns).toBeDefined();
      expect(result.applied_context.persona.biases).toContain('確証バイアス');

      console.log('\n✅ 要件1.2検証: 思考パターンとバイアスの注入');
      console.log(`適用ペルソナ: ${result.applied_context.persona.name}`);
      console.log(`注入された思考パターン: ${Object.keys(result.applied_context.persona.cognitive_patterns).join(', ')}`);
      console.log(`注入されたバイアス: ${result.applied_context.persona.biases.join(', ')}`);
    });

    it('要件1.3: 複数ペルソナから選択または組み合わせが可能', async () => {
      // 複数のペルソナを取得
      const result = await basicTools.listPersonas();

      expect(result.personas.length).toBeGreaterThanOrEqual(3);

      // 異なるドメインのペルソナが含まれることを確認
      const domains = result.personas.map(p => p.domain);
      const uniqueDomains = [...new Set(domains)];
      expect(uniqueDomains.length).toBeGreaterThan(1);

      console.log('\n✅ 要件1.3検証: 複数ペルソナの選択肢提供');
      console.log(`利用可能なペルソナ数: ${result.total_count}`);
      console.log('利用可能なペルソナ:');
      result.personas.forEach((p, i) => {
        console.log(`  ${i + 1}. ${p.name} (${p.domain})`);
      });
    });
  });

  describe('要件2の検証: 多様な専門ペルソナライブラリ', () => {
    it('要件2.1: 異なる領域をカバーする複数のペルソナを提供', async () => {
      const result = await basicTools.listPersonas();

      expect(result.personas.length).toBeGreaterThanOrEqual(3);

      // 異なるドメインが含まれることを確認
      const domains = result.personas.map(p => p.domain);
      const uniqueDomains = [...new Set(domains)];
      expect(uniqueDomains).toContain('science');
      expect(uniqueDomains).toContain('business');
      expect(uniqueDomains).toContain('creative');

      console.log('\n✅ 要件2.1検証: 多様な専門領域のペルソナ');
      console.log(`総ペルソナ数: ${result.total_count}`);
      console.log(`カバーする領域: ${uniqueDomains.join(', ')}`);
    });

    it('要件2.2: 各ペルソナが特定の認知バイアスと専門知識を含む', async () => {
      const result = await basicTools.getPersonaDetails({ persona_id: 'scientist_researcher' });

      expect(result.persona.cognitive_patterns).toBeDefined();
      expect(Object.keys(result.persona.cognitive_patterns).length).toBeGreaterThan(0);
      expect(result.persona.biases.length).toBeGreaterThan(0);
      expect(result.persona.expertise_areas.length).toBeGreaterThan(0);

      console.log('\n✅ 要件2.2検証: 認知バイアスと専門知識の包含');
      console.log(`ペルソナ: ${result.persona.name}`);
      console.log(`認知パターン: ${Object.keys(result.persona.cognitive_patterns).join(', ')}`);
      console.log(`バイアス: ${result.persona.biases.join(', ')}`);
      console.log(`専門領域: ${result.persona.expertise_areas.join(', ')}`);
    });

    it('要件2.3: ペルソナの思考パターンと専門分野の明確な説明を提供', async () => {
      const result = await basicTools.getPersonaDetails({ persona_id: 'silicon_valley_entrepreneur' });

      expect(result.persona.description).toBeTruthy();
      expect(result.context_preview).toBeTruthy();
      expect(result.usage_suggestions.length).toBeGreaterThan(0);

      // 説明が具体的で理解しやすいことを確認
      expect(result.persona.description.length).toBeGreaterThan(20);
      expect(result.usage_suggestions[0]).toContain('business');

      console.log('\n✅ 要件2.3検証: 明確な説明の提供');
      console.log(`ペルソナ: ${result.persona.name}`);
      console.log(`説明: ${result.persona.description}`);
      console.log(`使用提案: ${result.usage_suggestions.slice(0, 2).join(', ')}`);
    });
  });

  describe('実際の使用シナリオテスト', () => {
    it('シナリオ1: 研究プロジェクトの計画', async () => {
      // 1. 科学領域のペルソナを取得
      const personas = await basicTools.listPersonas({ domain: 'science' });
      expect(personas.personas.length).toBeGreaterThan(0);
      const scientistPersona = personas.personas[0];

      // 2. 科学者ペルソナを適用
      const application = await basicTools.applyPersona({
        persona_id: scientistPersona.id,
        context: '機械学習アルゴリズムの性能評価手法を研究したい'
      });

      expect(application.context_injection).toContain('科学研究者として');
      expect(application.usage_tips.length).toBeGreaterThan(0);

      console.log('\n🔬 シナリオ1: 研究プロジェクトの計画');
      console.log(`使用ペルソナ: ${scientistPersona.name}`);
      console.log(`適用結果: ${application.persona_summary.split('\n')[0]}`);
    });

    it('シナリオ2: ビジネス戦略の立案', async () => {
      // 1. ビジネス領域のペルソナを取得
      const personas = await basicTools.listPersonas({ domain: 'business' });
      expect(personas.personas.length).toBeGreaterThan(0);
      const businessPersona = personas.personas[0];

      // 2. ビジネスペルソナを適用
      const application = await basicTools.applyPersona({
        persona_id: businessPersona.id,
        context: 'スタートアップの資金調達戦略を考えたい'
      });

      expect(application.context_injection).toContain('起業家として');
      expect(application.applied_context.persona.expertise_areas).toContain('資金調達');

      console.log('\n💼 シナリオ2: ビジネス戦略の立案');
      console.log(`使用ペルソナ: ${businessPersona.name}`);
      console.log(`専門領域: ${application.applied_context.persona.expertise_areas.join(', ')}`);
    });

    it('シナリオ3: 創造的な問題解決', async () => {
      // 1. 創造的領域のペルソナを取得
      const personas = await basicTools.listPersonas({ domain: 'creative' });
      expect(personas.personas.length).toBeGreaterThan(0);
      const creativePersona = personas.personas[0];

      // 2. 創造的ペルソナを適用
      const application = await basicTools.applyPersona({
        persona_id: creativePersona.id,
        context: 'ユーザーインターフェースの革新的なデザインを考えたい'
      });

      expect(application.context_injection).toContain('芸術家として');
      expect(application.applied_context.persona.cognitive_patterns.decision_making).toContain('直感');

      console.log('\n🎨 シナリオ3: 創造的な問題解決');
      console.log(`使用ペルソナ: ${creativePersona.name}`);
      console.log(`思考パターン: ${application.applied_context.persona.cognitive_patterns.decision_making}`);
    });
  });

  describe('エラーハンドリングと堅牢性', () => {
    it('存在しないペルソナIDに対する適切なエラー処理', async () => {
      await expect(basicTools.getPersonaDetails({ persona_id: 'nonexistent_persona' }))
        .rejects.toThrow();

      await expect(basicTools.applyPersona({ persona_id: 'nonexistent_persona' }))
        .rejects.toThrow();
    });

    it('不正な入力に対する適切なバリデーション', async () => {
      await expect(basicTools.getPersonaDetails({ persona_id: '' }))
        .rejects.toThrow('ペルソナIDが必要です');

      await expect(basicTools.applyPersona({ persona_id: '' }))
        .rejects.toThrow('ペルソナIDが必要です');
    });

    it('空の結果に対する適切な処理', async () => {
      const result = await basicTools.listPersonas({ domain: 'nonexistent_domain' });
      expect(result.personas).toHaveLength(0);
      expect(result.total_count).toBe(0);
    });
  });
});