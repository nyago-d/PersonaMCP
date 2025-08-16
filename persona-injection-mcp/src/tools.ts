import { 
  Persona, 
  PersonaContext,
  PersonaComparison,
  PersonaSuggestion,
  ListPersonasParams,
  GetPersonaDetailsParams,
  ApplyPersonaParams,
  SuggestPersonasParams,
  ComparePersonasParams,
  CreateCustomPersonaParams,
  PersonaNotFoundError,
  InvalidPersonaDefinitionError 
} from './types';
import { PersonaManager } from './persona-manager';
import { ContextEngine } from './context-engine';

/**
 * MCP Tools implementation for basic persona operations
 */
export class BasicPersonaTools {
  private personaManager: PersonaManager;
  private contextEngine: ContextEngine;

  constructor(personaManager: PersonaManager, contextEngine: ContextEngine) {
    this.personaManager = personaManager;
    this.contextEngine = contextEngine;
  }

  /**
   * 利用可能なペルソナの一覧を取得
   */
  async listPersonas(params: ListPersonasParams = {}): Promise<{
    personas: Array<{
      id: string;
      name: string;
      domain: string;
      description: string;
      is_custom: boolean;
    }>;
    total_count: number;
    filtered_by_domain?: string;
  }> {
    try {
      const { domain } = params;
      
      // ドメインフィルタがある場合は検索、ない場合は全て取得
      const personas = domain 
        ? await this.personaManager.searchPersonasByDomain(domain)
        : await this.personaManager.getPersonas();

      // 必要な情報のみを抽出してレスポンスを構築
      const personaList = personas.map(persona => ({
        id: persona.id,
        name: persona.name,
        domain: persona.domain,
        description: persona.description,
        is_custom: persona.is_custom || false
      }));

      const response: any = {
        personas: personaList,
        total_count: personaList.length
      };

      if (domain) {
        response.filtered_by_domain = domain;
      }

      return response;
    } catch (error) {
      throw new Error(`ペルソナ一覧の取得に失敗しました: ${error}`);
    }
  }

  /**
   * 特定ペルソナの詳細情報を取得
   */
  async getPersonaDetails(params: GetPersonaDetailsParams): Promise<{
    persona: Persona;
    context_preview: string;
    usage_suggestions: string[];
  }> {
    const { persona_id } = params;

    if (!persona_id || persona_id.trim() === '') {
      throw new Error('ペルソナIDが必要です');
    }

    try {
      const persona = await this.personaManager.getPersona(persona_id);
      
      // コンテキストプレビューを生成
      const contextPreview = this.contextEngine.generateContextInjection(
        persona, 
        '例：この問題について考えてください'
      );

      // 使用提案を生成
      const usageSuggestions = this.generateUsageSuggestions(persona);

      return {
        persona,
        context_preview: contextPreview,
        usage_suggestions: usageSuggestions
      };
    } catch (error) {
      if (error instanceof PersonaNotFoundError) {
        throw error;
      }
      throw new Error(`ペルソナ詳細の取得に失敗しました: ${error}`);
    }
  }

  /**
   * 指定されたペルソナを現在のコンテキストに適用
   */
  async applyPersona(params: ApplyPersonaParams): Promise<{
    applied_context: PersonaContext;
    context_injection: string;
    persona_summary: string;
    usage_tips: string[];
  }> {
    const { persona_id, context } = params;

    if (!persona_id || persona_id.trim() === '') {
      throw new Error('ペルソナIDが必要です');
    }

    try {
      const persona = await this.personaManager.getPersona(persona_id);
      
      // ペルソナコンテキストを適用
      const appliedContext = this.contextEngine.applyPersonaContext(persona, context);
      
      // コンテキスト注入文字列を生成
      const contextInjection = this.contextEngine.generateContextInjection(persona, context);
      
      // ペルソナサマリーを生成
      const personaSummary = this.generatePersonaSummary(persona);
      
      // 使用のヒントを生成
      const usageTips = this.generateUsageTips(persona);

      return {
        applied_context: appliedContext,
        context_injection: contextInjection,
        persona_summary: personaSummary,
        usage_tips: usageTips
      };
    } catch (error) {
      if (error instanceof PersonaNotFoundError) {
        throw error;
      }
      throw new Error(`ペルソナの適用に失敗しました: ${error}`);
    }
  }

  /**
   * ペルソナの使用提案を生成
   */
  private generateUsageSuggestions(persona: Persona): string[] {
    const suggestions: string[] = [];

    // ドメインベースの提案
    suggestions.push(`${persona.domain}領域の問題解決に最適`);

    // 専門領域ベースの提案
    if (persona.expertise_areas.length > 0) {
      const topExpertise = persona.expertise_areas.slice(0, 2);
      suggestions.push(`${topExpertise.join('、')}に関する質問に適用`);
    }

    // 認知パターンベースの提案
    const cognitivePatterns = Object.keys(persona.cognitive_patterns);
    if (cognitivePatterns.length > 0) {
      const pattern = cognitivePatterns[0];
      suggestions.push(`${pattern}が重要な場面で活用`);
    }

    // 具体的な使用例
    if (persona.domain === 'business') {
      suggestions.push('戦略立案、市場分析、投資判断の際に使用');
    } else if (persona.domain === 'science') {
      suggestions.push('研究計画、仮説検証、データ分析の際に使用');
    } else if (persona.domain === 'creative') {
      suggestions.push('アイデア発想、デザイン思考、創造的問題解決の際に使用');
    }

    return suggestions.slice(0, 4); // 最大4つの提案
  }

  /**
   * ペルソナサマリーを生成
   */
  private generatePersonaSummary(persona: Persona): string {
    const summaryParts: string[] = [];
    
    summaryParts.push(`${persona.name}（${persona.domain}領域）を適用しました。`);
    summaryParts.push(`特徴: ${persona.description}`);
    
    // 主要な認知パターン
    const mainPattern = Object.entries(persona.cognitive_patterns)[0];
    if (mainPattern) {
      summaryParts.push(`主な思考パターン: ${mainPattern[0]} - ${mainPattern[1]}`);
    }
    
    // 主要な専門領域
    if (persona.expertise_areas.length > 0) {
      summaryParts.push(`専門領域: ${persona.expertise_areas.slice(0, 3).join('、')}`);
    }

    return summaryParts.join('\n');
  }

  /**
   * 使用のヒントを生成
   */
  private generateUsageTips(persona: Persona): string[] {
    const tips: string[] = [];

    // バイアスに関する注意
    if (persona.biases.length > 0) {
      tips.push(`注意: ${persona.biases[0]}の影響を考慮してください`);
    }

    // 強みの活用方法
    tips.push(`${persona.name}の視点を最大限活用するため、${persona.domain}の観点から質問してください`);

    // 補完的なペルソナの提案
    if (persona.domain === 'business') {
      tips.push('技術的な詳細が必要な場合は、エンジニアペルソナとの組み合わせを検討してください');
    } else if (persona.domain === 'science') {
      tips.push('実用化を考える場合は、起業家ペルソナとの組み合わせを検討してください');
    }

    // 質問の仕方のヒント
    const thinkingPromptHint = persona.thinking_prompts.prefix.substring(0, 50) + '...';
    tips.push(`効果的な質問例: 「${thinkingPromptHint}」の形で質問してください`);

    return tips.slice(0, 4); // 最大4つのヒント
  }
}

/**
 * MCP Tools implementation for advanced persona functionality
 */
export class AdvancedPersonaTools {
  private personaManager: PersonaManager;
  private contextEngine: ContextEngine;

  constructor(personaManager: PersonaManager, contextEngine: ContextEngine) {
    this.personaManager = personaManager;
    this.contextEngine = contextEngine;
  }

  /**
   * 問題領域に基づいてペルソナを提案
   */
  async suggestPersonas(params: SuggestPersonasParams): Promise<{
    suggestions: PersonaSuggestion[];
    analysis_summary: string;
    recommendation: string;
  }> {
    const { problem_description, preferred_domain, max_suggestions } = params;

    if (!problem_description || problem_description.trim() === '') {
      throw new Error('問題の説明が必要です');
    }

    try {
      // ペルソナ提案を取得
      const suggestions = await this.personaManager.suggestPersonas({
        problem_description,
        preferred_domain,
        max_suggestions: max_suggestions || 5
      });

      // 分析サマリーを生成
      const analysisSummary = this.generateAnalysisSummary(problem_description, suggestions);
      
      // 推奨事項を生成
      const recommendation = this.generateRecommendationForSuggestions(suggestions, problem_description);

      return {
        suggestions,
        analysis_summary: analysisSummary,
        recommendation
      };
    } catch (error) {
      throw new Error(`ペルソナ提案の生成に失敗しました: ${error}`);
    }
  }

  /**
   * 複数ペルソナの視点を比較
   */
  async comparePersonas(params: ComparePersonasParams): Promise<{
    comparisons: PersonaComparison[];
    summary: string;
    detailed_analysis: {
      persona_id: string;
      persona_name: string;
      approach: string;
      key_strengths: string[];
      potential_blind_spots: string[];
      unique_perspective: string;
    }[];
    cross_analysis: {
      complementary_pairs: Array<{
        persona1: string;
        persona2: string;
        synergy: string;
      }>;
      conflicting_approaches: Array<{
        persona1: string;
        persona2: string;
        conflict: string;
      }>;
    };
    recommendation: string;
  }> {
    const { persona_ids, question } = params;

    // Validate input
    if (!persona_ids || persona_ids.length === 0) {
      throw new Error('少なくとも1つのペルソナIDが必要です');
    }

    if (!question || question.trim() === '') {
      throw new Error('質問が必要です');
    }

    // Retrieve all requested personas
    const personas: Persona[] = [];
    const notFoundIds: string[] = [];

    for (const personaId of persona_ids) {
      try {
        const persona = await this.personaManager.getPersona(personaId);
        personas.push(persona);
      } catch (error) {
        if (error instanceof PersonaNotFoundError) {
          notFoundIds.push(personaId);
        } else {
          throw error;
        }
      }
    }

    // Report any personas that weren't found
    if (notFoundIds.length > 0) {
      throw new PersonaNotFoundError(`ペルソナが見つかりません: ${notFoundIds.join(', ')}`);
    }

    // Generate comparisons using the context engine
    const comparisons = this.contextEngine.comparePersonas(personas, question);

    // Generate a summary of the comparison
    const summary = this.generateComparisonSummary(comparisons, question);

    // Generate detailed analysis for each persona
    const detailed_analysis = comparisons.map(comparison => ({
      persona_id: comparison.persona.id,
      persona_name: comparison.persona.name,
      approach: comparison.approach,
      key_strengths: this.identifyPersonaStrengths(comparison.persona, question),
      potential_blind_spots: this.identifyPersonaBlindSpots(comparison.persona, question),
      unique_perspective: this.extractUniquePerspective(comparison.persona, personas, question)
    }));

    // Generate cross-analysis
    const cross_analysis = this.generateCrossAnalysis(personas, question);

    // Generate recommendation
    const recommendation = this.generateRecommendation(personas, question, detailed_analysis);

    return {
      comparisons,
      summary,
      detailed_analysis,
      cross_analysis,
      recommendation
    };
  }

  /**
   * カスタムペルソナを作成
   */
  async createCustomPersona(params: CreateCustomPersonaParams): Promise<{
    persona_id: string;
    persona: Persona;
    validation_results: {
      is_valid: boolean;
      warnings: string[];
      suggestions: string[];
    };
    usage_recommendations: string[];
  }> {
    const { persona_definition } = params;

    try {
      // Generate unique ID for the custom persona
      const personaId = this.generateCustomPersonaId(persona_definition.name);

      // Create full persona object
      const persona: Persona = {
        ...persona_definition,
        id: personaId,
        created_at: new Date(),
        is_custom: true
      };

      // Validate the persona definition
      const validationResults = this.validateCustomPersona(persona);

      // Apply any automatic improvements
      const improvedPersona = this.improvePersonaDefinition(persona, validationResults);

      // Save the persona
      const savedPersonaId = await this.personaManager.savePersona(improvedPersona);

      // Generate usage recommendations
      const usageRecommendations = this.generateUsageRecommendations(improvedPersona);

      return {
        persona_id: savedPersonaId,
        persona: improvedPersona,
        validation_results: validationResults,
        usage_recommendations: usageRecommendations
      };
    } catch (error) {
      if (error instanceof InvalidPersonaDefinitionError) {
        throw error;
      }
      throw new Error(`カスタムペルソナの作成に失敗しました: ${error}`);
    }
  }

  /**
   * Generate a unique ID for custom persona
   */
  private generateCustomPersonaId(name: string): string {
    const timestamp = Date.now();
    const normalizedName = name.toLowerCase()
      .replace(/[^\w\s]/g, '')
      .replace(/\s+/g, '_')
      .substring(0, 20);
    
    return `custom_${normalizedName}_${timestamp}`;
  }

  /**
   * Validate custom persona definition
   */
  private validateCustomPersona(persona: Persona): {
    is_valid: boolean;
    warnings: string[];
    suggestions: string[];
  } {
    const warnings: string[] = [];
    const suggestions: string[] = [];

    // Check required fields completeness
    if (!persona.name || persona.name.trim().length < 3) {
      warnings.push('ペルソナ名が短すぎます（3文字以上推奨）');
    }

    if (!persona.description || persona.description.trim().length < 20) {
      warnings.push('説明が短すぎます（20文字以上推奨）');
    }

    if (!persona.domain || persona.domain.trim().length < 3) {
      warnings.push('ドメインが短すぎます');
    }

    // Check cognitive patterns
    const patternCount = Object.keys(persona.cognitive_patterns).length;
    if (patternCount < 2) {
      warnings.push('認知パターンが少なすぎます（2つ以上推奨）');
      suggestions.push('decision_making、problem_solving、risk_toleranceなどのパターンを追加してください');
    }

    if (patternCount > 8) {
      warnings.push('認知パターンが多すぎます（8つ以下推奨）');
      suggestions.push('最も重要なパターンに絞り込んでください');
    }

    // Check biases
    if (persona.biases.length === 0) {
      warnings.push('バイアスが定義されていません');
      suggestions.push('確証バイアス、楽観主義バイアスなどの認知バイアスを追加してください');
    }

    if (persona.biases.length > 6) {
      warnings.push('バイアスが多すぎます（6つ以下推奨）');
    }

    // Check expertise areas
    if (persona.expertise_areas.length === 0) {
      warnings.push('専門領域が定義されていません');
      suggestions.push('このペルソナの専門分野を追加してください');
    }

    if (persona.expertise_areas.length > 10) {
      warnings.push('専門領域が多すぎます（10個以下推奨）');
      suggestions.push('最も重要な専門領域に絞り込んでください');
    }

    // Check thinking prompts
    if (!persona.thinking_prompts.prefix || persona.thinking_prompts.prefix.length < 20) {
      warnings.push('思考プロンプトのプレフィックスが短すぎます');
      suggestions.push('ペルソナの特徴を反映した詳細なプレフィックスを作成してください');
    }

    if (!persona.thinking_prompts.suffix || persona.thinking_prompts.suffix.length < 10) {
      warnings.push('思考プロンプトのサフィックスが短すぎます');
      suggestions.push('回答の方向性を示すサフィックスを追加してください');
    }

    // Check for consistency
    const domainWords = persona.domain.toLowerCase().split(/\s+/);
    const descriptionWords = persona.description.toLowerCase().split(/\s+/);
    const hasConsistency = domainWords.some(word => 
      descriptionWords.some(descWord => descWord.includes(word) || word.includes(descWord))
    );

    if (!hasConsistency) {
      warnings.push('ドメインと説明の一貫性が不足しています');
      suggestions.push('ドメインと説明の内容を一致させてください');
    }

    const is_valid = warnings.length === 0;

    return { is_valid, warnings, suggestions };
  }

  /**
   * Improve persona definition based on validation results
   */
  private improvePersonaDefinition(
    persona: Persona, 
    validationResults: { warnings: string[]; suggestions: string[] }
  ): Persona {
    const improved = { ...persona };

    // Auto-fix some common issues
    if (improved.name) {
      improved.name = improved.name.trim();
    }

    if (improved.description) {
      improved.description = improved.description.trim();
    }

    if (improved.domain) {
      improved.domain = improved.domain.trim().toLowerCase();
    }

    // Ensure minimum cognitive patterns
    if (Object.keys(improved.cognitive_patterns).length < 2) {
      improved.cognitive_patterns = {
        ...improved.cognitive_patterns,
        'decision_making': '意思決定のアプローチ',
        'problem_solving': '問題解決の手法'
      };
    }

    // Ensure minimum biases
    if (improved.biases.length === 0) {
      improved.biases = ['確証バイアス'];
    }

    // Ensure minimum expertise areas
    if (improved.expertise_areas.length === 0) {
      improved.expertise_areas = [improved.domain];
    }

    return improved;
  }

  /**
   * Generate usage recommendations for a persona
   */
  private generateUsageRecommendations(persona: Persona): string[] {
    const recommendations: string[] = [];

    // Domain-based recommendations
    recommendations.push(`${persona.domain}領域の問題に最適です`);

    // Expertise-based recommendations
    if (persona.expertise_areas.length > 0) {
      const topExpertise = persona.expertise_areas.slice(0, 2);
      recommendations.push(`${topExpertise.join('、')}に関する質問で効果的です`);
    }

    // Cognitive pattern-based recommendations
    const patterns = Object.keys(persona.cognitive_patterns);
    if (patterns.length > 0) {
      const mainPattern = patterns[0];
      recommendations.push(`${mainPattern}が重要な場面で活用してください`);
    }

    // Bias awareness
    if (persona.biases.length > 0) {
      recommendations.push(`${persona.biases[0]}に注意して使用してください`);
    }

    // Custom persona specific advice
    recommendations.push('カスタムペルソナのため、実際の使用で効果を確認し、必要に応じて調整してください');

    return recommendations.slice(0, 5);
  }

  /**
   * 分析サマリーを生成
   */
  private generateAnalysisSummary(problemDescription: string, suggestions: PersonaSuggestion[]): string {
    const summaryParts: string[] = [];
    
    summaryParts.push(`「${problemDescription}」の分析結果:`);
    summaryParts.push(`${suggestions.length}個のペルソナを提案しました。`);
    
    if (suggestions.length > 0) {
      const topSuggestion = suggestions[0];
      summaryParts.push(`最適なペルソナ: ${topSuggestion.persona.name}（信頼度: ${Math.round(topSuggestion.confidence * 100)}%）`);
      
      // ドメインの分布
      const domains = [...new Set(suggestions.map(s => s.persona.domain))];
      if (domains.length > 1) {
        summaryParts.push(`関連領域: ${domains.join('、')}`);
      }
    }

    return summaryParts.join('\n');
  }

  /**
   * 提案に対する推奨事項を生成
   */
  private generateRecommendationForSuggestions(suggestions: PersonaSuggestion[], problemDescription: string): string {
    if (suggestions.length === 0) {
      return '適切なペルソナが見つかりませんでした。問題の説明をより具体的にしてみてください。';
    }

    const recommendations: string[] = [];
    
    if (suggestions.length === 1) {
      const suggestion = suggestions[0];
      recommendations.push(`${suggestion.persona.name}の使用を強く推奨します。`);
      recommendations.push(`理由: ${suggestion.reasoning}`);
    } else {
      const topSuggestion = suggestions[0];
      recommendations.push(`最初に${topSuggestion.persona.name}を試すことを推奨します。`);
      
      if (suggestions.length > 1) {
        const secondSuggestion = suggestions[1];
        recommendations.push(`代替案として${secondSuggestion.persona.name}も検討してください。`);
      }
      
      if (suggestions.length > 2) {
        recommendations.push('複数の視点が必要な場合は、ペルソナ比較機能を使用して異なる観点を比較してください。');
      }
    }

    return recommendations.join(' ');
  }

  /**
   * Generate a summary of the persona comparison
   */
  private generateComparisonSummary(comparisons: PersonaComparison[], question: string): string {
    if (comparisons.length === 0) {
      return '比較対象のペルソナがありません。';
    }

    const summaryParts: string[] = [];
    
    summaryParts.push(`「${question}」について${comparisons.length}つのペルソナの視点を比較しました。`);
    summaryParts.push('');

    // Highlight key differences
    const domains = [...new Set(comparisons.map(c => c.persona.domain))];
    if (domains.length > 1) {
      summaryParts.push(`異なる領域からの視点: ${domains.join('、')}`);
    }

    // Summarize unique approaches
    summaryParts.push('');
    summaryParts.push('各ペルソナの特徴的なアプローチ:');
    comparisons.forEach(comparison => {
      const keyDiff = comparison.key_differences[0] || '独自の視点を提供';
      summaryParts.push(`• ${comparison.persona.name}: ${keyDiff}`);
    });

    return summaryParts.join('\n');
  }

  /**
   * Identify key strengths of a persona for the given question
   */
  private identifyPersonaStrengths(persona: Persona, question: string): string[] {
    const strengths: string[] = [];

    // Domain expertise
    strengths.push(`${persona.domain}領域の専門知識`);

    // Cognitive patterns
    const relevantPatterns = Object.entries(persona.cognitive_patterns)
      .filter(([_, description]) => this.isRelevantToQuestion(description, question))
      .slice(0, 2);
    
    relevantPatterns.forEach(([pattern, description]) => {
      strengths.push(`${pattern}: ${description}`);
    });

    // Expertise areas
    const relevantExpertise = persona.expertise_areas
      .filter(area => this.isRelevantToQuestion(area, question))
      .slice(0, 2);
    
    relevantExpertise.forEach(area => {
      strengths.push(`${area}の専門性`);
    });

    return strengths.slice(0, 4); // Limit to top 4 strengths
  }

  /**
   * Identify potential blind spots of a persona
   */
  private identifyPersonaBlindSpots(persona: Persona, question: string): string[] {
    const blindSpots: string[] = [];

    // Bias-based blind spots
    persona.biases.slice(0, 2).forEach(bias => {
      blindSpots.push(`${bias}による視野の制限`);
    });

    // Domain limitations
    if (persona.domain === 'business') {
      blindSpots.push('技術的詳細への理解不足の可能性');
    } else if (persona.domain === 'technology') {
      blindSpots.push('ビジネス影響への配慮不足の可能性');
    } else if (persona.domain === 'science') {
      blindSpots.push('実用性や市場性への配慮不足の可能性');
    }

    return blindSpots.slice(0, 3); // Limit to top 3 blind spots
  }

  /**
   * Extract unique perspective of a persona compared to others
   */
  private extractUniquePerspective(persona: Persona, allPersonas: Persona[], question: string): string {
    const otherPersonas = allPersonas.filter(p => p.id !== persona.id);
    
    // Find unique domain
    const uniqueDomain = !otherPersonas.some(p => p.domain === persona.domain);
    if (uniqueDomain) {
      return `${persona.domain}領域からの独自の視点を提供`;
    }

    // Find unique expertise
    const uniqueExpertise = persona.expertise_areas.find(area => 
      !otherPersonas.some(p => p.expertise_areas.includes(area))
    );
    if (uniqueExpertise) {
      return `${uniqueExpertise}の専門知識による独特なアプローチ`;
    }

    // Find unique cognitive pattern
    const uniquePattern = Object.keys(persona.cognitive_patterns).find(pattern =>
      !otherPersonas.some(p => Object.keys(p.cognitive_patterns).includes(pattern))
    );
    if (uniquePattern) {
      return `${uniquePattern}による独特な思考アプローチ`;
    }

    return `${persona.name}特有の視点と経験による独自のアプローチ`;
  }

  /**
   * Generate cross-analysis between personas
   */
  private generateCrossAnalysis(personas: Persona[], question: string): {
    complementary_pairs: Array<{
      persona1: string;
      persona2: string;
      synergy: string;
    }>;
    conflicting_approaches: Array<{
      persona1: string;
      persona2: string;
      conflict: string;
    }>;
  } {
    const complementary_pairs: Array<{
      persona1: string;
      persona2: string;
      synergy: string;
    }> = [];

    const conflicting_approaches: Array<{
      persona1: string;
      persona2: string;
      conflict: string;
    }> = [];

    // Analyze all pairs
    for (let i = 0; i < personas.length; i++) {
      for (let j = i + 1; j < personas.length; j++) {
        const persona1 = personas[i];
        const persona2 = personas[j];

        // Check for complementary domains
        if (this.areDomainsComplementary(persona1.domain, persona2.domain)) {
          complementary_pairs.push({
            persona1: persona1.name,
            persona2: persona2.name,
            synergy: `${persona1.domain}と${persona2.domain}の相互補完的な視点`
          });
        }

        // Check for conflicting approaches
        const conflict = this.identifyConflict(persona1, persona2);
        if (conflict) {
          conflicting_approaches.push({
            persona1: persona1.name,
            persona2: persona2.name,
            conflict
          });
        }
      }
    }

    return { complementary_pairs, conflicting_approaches };
  }

  /**
   * Check if two domains are complementary
   */
  private areDomainsComplementary(domain1: string, domain2: string): boolean {
    const complementaryPairs = [
      ['business', 'technology'],
      ['science', 'business'],
      ['design', 'technology'],
      ['creative', 'analytical'],
      ['philosophy', 'science']
    ];

    return complementaryPairs.some(([d1, d2]) => 
      (domain1.includes(d1) && domain2.includes(d2)) ||
      (domain1.includes(d2) && domain2.includes(d1))
    );
  }

  /**
   * Identify potential conflicts between personas
   */
  private identifyConflict(persona1: Persona, persona2: Persona): string | null {
    // Check for conflicting cognitive patterns
    const patterns1 = Object.values(persona1.cognitive_patterns);
    const patterns2 = Object.values(persona2.cognitive_patterns);

    if (patterns1.some(p => p.includes('直感')) && patterns2.some(p => p.includes('データ'))) {
      return '直感的アプローチ vs データ駆動アプローチ';
    }

    if (patterns1.some(p => p.includes('リスク')) && patterns2.some(p => p.includes('慎重'))) {
      return 'リスク許容度の違い';
    }

    if (patterns1.some(p => p.includes('短期')) && patterns2.some(p => p.includes('長期'))) {
      return '時間軸の違い（短期 vs 長期）';
    }

    return null;
  }

  /**
   * Generate recommendation based on the analysis
   */
  private generateRecommendation(
    personas: Persona[], 
    question: string, 
    detailed_analysis: any[]
  ): string {
    const recommendations: string[] = [];

    if (personas.length === 1) {
      recommendations.push(`${personas[0].name}の視点は「${question}」に対して適切なアプローチを提供します。`);
    } else {
      recommendations.push('複数のペルソナの視点を組み合わせることで、より包括的な解決策が得られます。');
      
      // Identify the most analytical persona
      const analyticalPersona = personas.find(p => 
        p.domain.includes('science') || 
        Object.values(p.cognitive_patterns).some(pattern => pattern.includes('分析'))
      );
      
      if (analyticalPersona) {
        recommendations.push(`${analyticalPersona.name}の分析的アプローチで問題を構造化し、`);
      }

      // Identify the most creative persona
      const creativePersona = personas.find(p => 
        p.domain.includes('creative') || p.domain.includes('art') ||
        Object.values(p.cognitive_patterns).some(pattern => pattern.includes('創造'))
      );
      
      if (creativePersona) {
        recommendations.push(`${creativePersona.name}の創造的視点で革新的なアイデアを生成し、`);
      }

      // Identify the most practical persona
      const practicalPersona = personas.find(p => 
        p.domain.includes('business') || p.domain.includes('engineer')
      );
      
      if (practicalPersona) {
        recommendations.push(`${practicalPersona.name}の実践的視点で実装可能性を評価することを推奨します。`);
      }
    }

    return recommendations.join('');
  }

  /**
   * Check if a text is relevant to the question
   */
  private isRelevantToQuestion(text: string, question: string): boolean {
    const textWords = text.toLowerCase().split(/\s+/);
    const questionWords = question.toLowerCase().split(/\s+/);
    
    return questionWords.some(qWord => 
      textWords.some(tWord => 
        tWord.includes(qWord) || qWord.includes(tWord)
      )
    );
  }
}