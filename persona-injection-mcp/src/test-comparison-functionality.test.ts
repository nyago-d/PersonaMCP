import { AdvancedPersonaTools } from './tools';
import { PersonaManager } from './persona-manager';
import { ContextEngine } from './context-engine';
import { Persona } from './types';

/**
 * Integration test to verify the complete persona comparison functionality
 */

// Sample personas for testing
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
    is_custom: false
  }
];

class MockPersonaManager extends PersonaManager {
  private personas: Map<string, Persona> = new Map();

  constructor() {
    super({} as any);
    testPersonas.forEach(persona => {
      this.personas.set(persona.id, persona);
    });
  }

  async getPersona(personaId: string): Promise<Persona> {
    const persona = this.personas.get(personaId);
    if (!persona) {
      throw new Error(`Persona with ID '${personaId}' not found`);
    }
    return persona;
  }
}

describe('Persona Comparison Functionality Integration', () => {
  let comparisonTools: AdvancedPersonaTools;

  beforeEach(() => {
    const personaManager = new MockPersonaManager();
    const contextEngine = new ContextEngine();
    comparisonTools = new AdvancedPersonaTools(personaManager, contextEngine);
  });

  describe('Complete persona comparison workflow', () => {
    it('should demonstrate basic comparison functionality', async () => {
      const question = 'AIの倫理的な問題をどう解決すべきか？';
      
      const result = await comparisonTools.comparePersonas({
        persona_ids: ['scientist', 'entrepreneur'],
        question
      });

      // Verify basic structure
      expect(result.comparisons).toHaveLength(2);
      expect(result.summary).toContain('2つのペルソナの視点を比較');

      // Verify scientist comparison
      const scientistComparison = result.comparisons.find(c => c.persona.id === 'scientist');
      expect(scientistComparison).toBeDefined();
      expect(scientistComparison!.approach).toContain('科学者として');
      expect(scientistComparison!.approach).toContain('science');
      expect(scientistComparison!.key_differences).toContain('science領域の独自の視点を提供');

      // Verify entrepreneur comparison
      const entrepreneurComparison = result.comparisons.find(c => c.persona.id === 'entrepreneur');
      expect(entrepreneurComparison).toBeDefined();
      expect(entrepreneurComparison!.approach).toContain('起業家として');
      expect(entrepreneurComparison!.approach).toContain('business');
      expect(entrepreneurComparison!.key_differences).toContain('business領域の独自の視点を提供');

      console.log('\n📊 基本比較結果:');
      console.log(`質問: ${question}`);
      console.log(`比較対象: ${result.comparisons.map(c => c.persona.name).join(', ')}`);
      console.log(`要約: ${result.summary.split('\n')[0]}`);
    });

    it('should demonstrate detailed comparison analysis', async () => {
      const question = 'クリエイティブなAIツールをどう開発すべきか？';
      
      const result = await comparisonTools.comparePersonas({
        persona_ids: ['scientist', 'entrepreneur', 'artist'],
        question
      });

      // Verify detailed analysis structure
      expect(result.detailed_analysis).toHaveLength(3);
      expect(result.cross_analysis).toBeDefined();
      expect(result.recommendation).toBeTruthy();

      // Verify each persona has detailed analysis
      result.detailed_analysis.forEach(analysis => {
        expect(analysis.persona_name).toBeTruthy();
        expect(analysis.approach).toBeTruthy();
        expect(analysis.key_strengths.length).toBeGreaterThan(0);
        expect(analysis.potential_blind_spots.length).toBeGreaterThan(0);
        expect(analysis.unique_perspective).toBeTruthy();
      });

      // Verify cross-analysis
      expect(result.cross_analysis.complementary_pairs).toBeDefined();
      expect(result.cross_analysis.conflicting_approaches).toBeDefined();

      console.log('\n🔍 詳細分析結果:');
      console.log(`質問: ${question}`);
      console.log(`分析対象: ${result.detailed_analysis.map(a => a.persona_name).join(', ')}`);
      console.log(`相補的ペア数: ${result.cross_analysis.complementary_pairs.length}`);
      console.log(`対立アプローチ数: ${result.cross_analysis.conflicting_approaches.length}`);
      console.log(`推奨事項: ${result.recommendation.substring(0, 100)}...`);
    });

    it('should handle different types of questions appropriately', async () => {
      const questions = [
        'データ分析の手法について研究したい',
        '新しいビジネスモデルを考えたい',
        '美しいUIデザインを作りたい'
      ];

      for (const question of questions) {
        const result = await comparisonTools.comparePersonas({
          persona_ids: ['scientist', 'entrepreneur', 'artist'],
          question
        });

        expect(result.comparisons).toHaveLength(3);
        expect(result.summary).toContain('3つのペルソナの視点を比較');

        // Each persona should have a unique approach
        const approaches = result.comparisons.map(c => c.approach);
        expect(new Set(approaches).size).toBe(3); // All approaches should be different

        console.log(`\n📝 質問: ${question}`);
        console.log(`各ペルソナの特徴的な視点:`);
        result.comparisons.forEach(c => {
          const keyDiff = c.key_differences[0] || '独自の視点';
          console.log(`  • ${c.persona.name}: ${keyDiff}`);
        });
      }
    });

    it('should demonstrate persona switching insights', async () => {
      const contextEngine = new ContextEngine();
      
      // Test persona switching summary
      const scientist = testPersonas.find(p => p.id === 'scientist')!;
      const entrepreneur = testPersonas.find(p => p.id === 'entrepreneur')!;
      
      const switchSummary = contextEngine.generatePersonaSwitchSummary(scientist, entrepreneur);
      
      expect(switchSummary).toContain('科学者から起業家に切り替えました');
      expect(switchSummary).toContain('scienceからbusinessに変更されます');

      console.log('\n🔄 ペルソナ切り替え例:');
      console.log(switchSummary);
    });

    it('should validate persona comparison requirements', async () => {
      // Test requirement 5.2: 回答を比較する場合、システムはユーザーが同じ質問を異なるペルソナがどのようにアプローチするかを確認できるようにする
      const question = '持続可能な技術開発について';
      
      const result = await comparisonTools.comparePersonas({
        persona_ids: ['scientist', 'entrepreneur', 'artist'],
        question
      });

      // Verify that each persona provides a different approach to the same question
      const approaches = result.comparisons.map(c => ({
        persona: c.persona.name,
        domain: c.persona.domain,
        approach: c.approach.split('\n')[0] // First line of approach
      }));

      approaches.forEach(({ persona, domain, approach }) => {
        expect(approach).toContain(persona);
        // The approach contains the domain in Japanese format, so we check for the persona name instead
        expect(approach).toContain('として、この質問に以下のようにアプローチします');
      });

      console.log('\n✅ 要件5.2検証: 同じ質問への異なるアプローチ');
      approaches.forEach(({ persona, approach }) => {
        console.log(`  ${persona}: ${approach}`);
      });

      // Test requirement 6.3: ペルソナを切り替える場合、システムは新しい視点が前の視点とどのように異なるかについて簡潔な説明を提供する
      const contextEngine = new ContextEngine();
      const switchSummary = contextEngine.generatePersonaSwitchSummary(
        testPersonas[0], 
        testPersonas[1]
      );

      expect(switchSummary).toContain('切り替えました');
      expect(switchSummary).toContain('変更されます');

      console.log('\n✅ 要件6.3検証: ペルソナ切り替え時の違いの説明');
      console.log(`  ${switchSummary}`);
    });
  });
});