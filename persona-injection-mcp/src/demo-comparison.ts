import { AdvancedPersonaTools } from './tools';
import { PersonaManager } from './persona-manager';
import { ContextEngine } from './context-engine';
import { FileSystemPersonaStore } from './storage';
import { Persona } from './types';

/**
 * Demonstration script for persona comparison functionality
 */

// Sample personas for demonstration
const samplePersonas: Persona[] = [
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
  },
  {
    id: 'philosopher',
    name: '哲学者',
    domain: 'philosophy',
    description: '本質的な問いを追求し、論理的思考を重視する',
    cognitive_patterns: {
      'decision_making': '論理的推論と倫理的考察',
      'problem_solving': '根本的な問いから始める',
      'analysis_approach': '概念的・抽象的な分析'
    },
    biases: ['理論重視バイアス', '完璧主義'],
    expertise_areas: ['論理学', '倫理学', '存在論'],
    thinking_prompts: {
      prefix: '哲学者として、本質的な問いから始めて論理的に考えてください。',
      suffix: '倫理的な側面や根本的な意味についても考慮してください。'
    },
    created_at: new Date(),
    is_custom: false
  }
];

class MockPersonaManager extends PersonaManager {
  private personas: Map<string, Persona> = new Map();

  constructor() {
    super({} as any);
    // Initialize with sample personas
    samplePersonas.forEach(persona => {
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

async function demonstratePersonaComparison() {
  console.log('='.repeat(80));
  console.log('ペルソナ比較機能のデモンストレーション');
  console.log('='.repeat(80));

  // Initialize components
  const personaManager = new MockPersonaManager();
  const contextEngine = new ContextEngine();
  const comparisonTools = new AdvancedPersonaTools(personaManager, contextEngine);

  // Demo 1: Basic comparison
  console.log('\n📊 基本的なペルソナ比較');
  console.log('-'.repeat(50));
  
  const question1 = 'AIの倫理的な問題をどう解決すべきか？';
  console.log(`質問: ${question1}`);
  console.log();

  try {
    const result1 = await comparisonTools.comparePersonas({
      persona_ids: ['scientist', 'philosopher'],
      question: question1
    });

    console.log('📋 比較結果:');
    result1.comparisons.forEach((comparison, index) => {
      console.log(`\n${index + 1}. ${comparison.persona.name} (${comparison.persona.domain})`);
      console.log(`   アプローチ: ${comparison.approach.split('\n')[0]}...`);
      console.log(`   主な違い: ${comparison.key_differences.slice(0, 2).join(', ')}`);
    });

    console.log(`\n📝 要約:\n${result1.summary}`);

  } catch (error) {
    console.error('エラー:', error);
  }

  // Demo 2: Detailed comparison
  console.log('\n\n🔍 詳細なペルソナ比較分析');
  console.log('-'.repeat(50));
  
  const question2 = 'クリエイティブなAIツールをどう開発すべきか？';
  console.log(`質問: ${question2}`);
  console.log();

  try {
    const result2 = await comparisonTools.comparePersonas({
      persona_ids: ['scientist', 'entrepreneur', 'artist'],
      question: question2
    });

    console.log('🎯 詳細分析:');
    result2.detailed_analysis.forEach((analysis, index) => {
      console.log(`\n${index + 1}. ${analysis.persona_name}`);
      console.log(`   強み: ${analysis.key_strengths.slice(0, 2).join(', ')}`);
      console.log(`   盲点: ${analysis.potential_blind_spots.slice(0, 2).join(', ')}`);
      console.log(`   独自性: ${analysis.unique_perspective}`);
    });

    console.log('\n🤝 相互分析:');
    if (result2.cross_analysis.complementary_pairs.length > 0) {
      console.log('   相補的なペア:');
      result2.cross_analysis.complementary_pairs.forEach(pair => {
        console.log(`   • ${pair.persona1} × ${pair.persona2}: ${pair.synergy}`);
      });
    }

    if (result2.cross_analysis.conflicting_approaches.length > 0) {
      console.log('   対立するアプローチ:');
      result2.cross_analysis.conflicting_approaches.forEach(conflict => {
        console.log(`   • ${conflict.persona1} vs ${conflict.persona2}: ${conflict.conflict}`);
      });
    }

    console.log(`\n💡 推奨事項:\n${result2.recommendation}`);

  } catch (error) {
    console.error('エラー:', error);
  }

  // Demo 3: Multiple domain comparison
  console.log('\n\n🌐 多領域ペルソナ比較');
  console.log('-'.repeat(50));
  
  const question3 = 'デジタル社会の未来をどう設計すべきか？';
  console.log(`質問: ${question3}`);
  console.log();

  try {
    const result3 = await comparisonTools.comparePersonas({
      persona_ids: ['scientist', 'entrepreneur', 'artist', 'philosopher'],
      question: question3
    });

    console.log('🎨 各ペルソナの特徴的なアプローチ:');
    result3.comparisons.forEach((comparison, index) => {
      console.log(`\n${index + 1}. ${comparison.persona.name}`);
      console.log(`   領域: ${comparison.persona.domain}`);
      console.log(`   特徴: ${comparison.key_differences[0] || '独自の視点を提供'}`);
    });

    console.log(`\n📊 統合的な洞察:\n${result3.summary}`);

  } catch (error) {
    console.error('エラー:', error);
  }

  console.log('\n' + '='.repeat(80));
  console.log('デモンストレーション完了');
  console.log('='.repeat(80));
}

// Run the demonstration
if (require.main === module) {
  demonstratePersonaComparison().catch(console.error);
}

export { demonstratePersonaComparison };