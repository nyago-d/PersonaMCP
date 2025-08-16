import { 
  Persona, 
  PersonaSuggestionRequest, 
  PersonaSuggestion 
} from './types';

/**
 * Advanced persona suggestion engine with keyword matching and domain analysis
 */
export class PersonaSuggestionEngine {
  private readonly domainKeywords: Map<string, string[]> = new Map();
  private readonly problemTypeKeywords: Map<string, string[]> = new Map();
  
  constructor() {
    this.initializeKeywordMaps();
  }

  /**
   * Analyze problem description and suggest matching personas
   */
  suggestPersonas(
    personas: Persona[], 
    request: PersonaSuggestionRequest
  ): PersonaSuggestion[] {
    const problemAnalysis = this.analyzeProblemDescription(request.problem_description);
    const suggestions: PersonaSuggestion[] = [];

    // Filter by preferred domain if specified
    const candidatePersonas = request.preferred_domain 
      ? this.filterByDomain(personas, request.preferred_domain)
      : personas;

    // Score each persona
    for (const persona of candidatePersonas) {
      const suggestion = this.scorePersonaMatch(persona, problemAnalysis);
      if (suggestion.confidence > 0.1) {
        suggestions.push(suggestion);
      }
    }

    // Sort by confidence and limit results
    suggestions.sort((a, b) => b.confidence - a.confidence);
    const maxSuggestions = request.max_suggestions || 5;
    
    return suggestions.slice(0, maxSuggestions);
  }

  /**
   * Analyze problem description to extract key characteristics
   */
  private analyzeProblemDescription(description: string): ProblemAnalysis {
    const normalizedDescription = description.toLowerCase();
    const words = this.extractWords(normalizedDescription);
    
    return {
      originalDescription: description,
      normalizedDescription,
      words,
      domains: this.identifyDomains(words),
      problemTypes: this.identifyProblemTypes(words),
      complexity: this.assessComplexity(normalizedDescription),
      urgency: this.assessUrgency(normalizedDescription),
      creativity: this.assessCreativityNeed(normalizedDescription),
      analyticalNeed: this.assessAnalyticalNeed(normalizedDescription)
    };
  }

  /**
   * Score how well a persona matches the problem analysis
   */
  private scorePersonaMatch(persona: Persona, analysis: ProblemAnalysis): PersonaSuggestion {
    let confidence = 0;
    const reasons: string[] = [];

    // Domain matching (40% weight)
    const domainScore = this.calculateDomainScore(persona, analysis);
    confidence += domainScore.score * 0.4;
    if (domainScore.reasons.length > 0) {
      reasons.push(...domainScore.reasons);
    }

    // Problem type matching (25% weight)
    const problemTypeScore = this.calculateProblemTypeScore(persona, analysis);
    confidence += problemTypeScore.score * 0.25;
    if (problemTypeScore.reasons.length > 0) {
      reasons.push(...problemTypeScore.reasons);
    }

    // Cognitive pattern matching (20% weight)
    const cognitiveScore = this.calculateCognitiveScore(persona, analysis);
    confidence += cognitiveScore.score * 0.2;
    if (cognitiveScore.reasons.length > 0) {
      reasons.push(...cognitiveScore.reasons);
    }

    // Keyword matching (15% weight)
    const keywordScore = this.calculateKeywordScore(persona, analysis);
    confidence += keywordScore.score * 0.15;
    if (keywordScore.reasons.length > 0) {
      reasons.push(...keywordScore.reasons);
    }

    // Ensure minimum confidence
    if (confidence < 0.05 && reasons.length === 0) {
      confidence = 0.05;
      reasons.push('汎用的な適用可能性');
    }

    return {
      persona,
      confidence: Math.min(confidence, 1.0),
      reasoning: reasons.join('; ')
    };
  }

  /**
   * Calculate domain relevance score
   */
  private calculateDomainScore(persona: Persona, analysis: ProblemAnalysis): ScoringResult {
    let score = 0;
    const reasons: string[] = [];

    // Check primary domain
    if (analysis.domains.includes(persona.domain.toLowerCase())) {
      score += 0.8;
      reasons.push(`主要領域「${persona.domain}」が一致`);
    }

    // Check expertise areas
    for (const area of persona.expertise_areas) {
      if (analysis.domains.includes(area.toLowerCase())) {
        score += 0.6;
        reasons.push(`専門分野「${area}」が関連`);
        break;
      }
    }

    // Fuzzy domain matching
    for (const domain of analysis.domains) {
      if (this.isFuzzyDomainMatch(persona.domain, domain) || 
          persona.expertise_areas.some(area => this.isFuzzyDomainMatch(area, domain))) {
        score += 0.4;
        reasons.push(`関連領域「${domain}」との類似性`);
        break;
      }
    }

    return { score: Math.min(score, 1.0), reasons };
  }

  /**
   * Calculate problem type relevance score
   */
  private calculateProblemTypeScore(persona: Persona, analysis: ProblemAnalysis): ScoringResult {
    let score = 0;
    const reasons: string[] = [];

    // Map persona characteristics to problem types
    const personaTypes = this.getPersonaProblemTypes(persona);
    
    for (const problemType of analysis.problemTypes) {
      if (personaTypes.includes(problemType)) {
        score += 0.7;
        reasons.push(`問題タイプ「${problemType}」に適合`);
      }
    }

    return { score: Math.min(score, 1.0), reasons };
  }

  /**
   * Calculate cognitive pattern relevance score
   */
  private calculateCognitiveScore(persona: Persona, analysis: ProblemAnalysis): ScoringResult {
    let score = 0;
    const reasons: string[] = [];

    // Match cognitive patterns to problem characteristics
    if (analysis.creativity > 0.7 && this.hasCreativePatterns(persona)) {
      score += 0.8;
      reasons.push('創造的思考パターンが適合');
    }

    if (analysis.analyticalNeed > 0.7 && this.hasAnalyticalPatterns(persona)) {
      score += 0.8;
      reasons.push('分析的思考パターンが適合');
    }

    if (analysis.complexity > 0.7 && this.hasComplexProblemSolvingPatterns(persona)) {
      score += 0.6;
      reasons.push('複雑な問題解決パターンが適合');
    }

    if (analysis.urgency > 0.7 && this.hasRapidDecisionPatterns(persona)) {
      score += 0.6;
      reasons.push('迅速な意思決定パターンが適合');
    }

    return { score: Math.min(score, 1.0), reasons };
  }

  /**
   * Calculate keyword matching score
   */
  private calculateKeywordScore(persona: Persona, analysis: ProblemAnalysis): ScoringResult {
    let score = 0;
    const reasons: string[] = [];
    const matches: string[] = [];

    // Check domain keywords
    const domainWords = this.extractWords(persona.domain);
    for (const word of domainWords) {
      if (analysis.words.includes(word) && word.length > 3) {
        matches.push(word);
        score += 0.3;
      }
    }

    // Check expertise area keywords
    for (const area of persona.expertise_areas) {
      const areaWords = this.extractWords(area);
      for (const word of areaWords) {
        if (analysis.words.includes(word) && word.length > 3 && !matches.includes(word)) {
          matches.push(word);
          score += 0.2;
        }
      }
    }

    // Check description keywords
    const descriptionWords = this.extractWords(persona.description);
    for (const word of descriptionWords) {
      if (analysis.words.includes(word) && word.length > 4 && !matches.includes(word)) {
        matches.push(word);
        score += 0.1;
      }
    }

    if (matches.length > 0) {
      reasons.push(`キーワード一致: ${matches.slice(0, 3).join(', ')}`);
    }

    return { score: Math.min(score, 1.0), reasons };
  }

  /**
   * Initialize keyword mappings for domain and problem type identification
   */
  private initializeKeywordMaps(): void {
    // Domain keywords
    this.domainKeywords.set('business', ['ビジネス', '事業', '経営', '起業', '投資', '市場', '顧客', '売上', '利益']);
    this.domainKeywords.set('technology', ['技術', 'テクノロジー', 'システム', 'ソフトウェア', 'プログラム', 'AI', 'データ']);
    this.domainKeywords.set('science', ['科学', '研究', '実験', '仮説', '検証', '分析', '理論', '発見']);
    this.domainKeywords.set('design', ['デザイン', '設計', 'UI', 'UX', '美的', '視覚', 'ユーザー', 'インターフェース']);
    this.domainKeywords.set('education', ['教育', '学習', '指導', '教える', '理解', '説明', '知識', '習得']);
    this.domainKeywords.set('healthcare', ['医療', '健康', '診断', '治療', '患者', '症状', '病気', '予防']);
    this.domainKeywords.set('finance', ['金融', '投資', '資金', '財務', 'リスク', 'リターン', '資産', '収益']);
    this.domainKeywords.set('legal', ['法律', '法的', '契約', '規制', 'コンプライアンス', '権利', '義務', '責任']);
    this.domainKeywords.set('creative', ['創造', 'クリエイティブ', '芸術', 'アート', '表現', '想像', 'イノベーション']);
    this.domainKeywords.set('philosophy', ['哲学', '思想', '本質', '意味', '価値', '倫理', '道徳', '存在']);

    // Problem type keywords
    this.problemTypeKeywords.set('strategic', ['戦略', '計画', '方針', '方向性', '長期', '目標', 'ビジョン']);
    this.problemTypeKeywords.set('analytical', ['分析', '解析', 'データ', '統計', '測定', '評価', '検証']);
    this.problemTypeKeywords.set('creative', ['創造', '発想', 'アイデア', '革新', '新しい', 'ユニーク', 'オリジナル']);
    this.problemTypeKeywords.set('operational', ['運用', '実行', '効率', '最適化', 'プロセス', '改善', '実装']);
    this.problemTypeKeywords.set('interpersonal', ['人間関係', 'コミュニケーション', 'チーム', '協力', '交渉', '説得']);
    this.problemTypeKeywords.set('technical', ['技術的', 'システム', '実装', '開発', 'エンジニアリング', '構築']);
  }

  /**
   * Extract meaningful words from text
   */
  private extractWords(text: string): string[] {
    return text.toLowerCase()
      .replace(/[^\w\s]/g, ' ')
      .split(/\s+/)
      .filter(word => word.length > 2);
  }

  /**
   * Identify domains mentioned in the problem description
   */
  private identifyDomains(words: string[]): string[] {
    const domains: string[] = [];
    
    for (const [domain, keywords] of this.domainKeywords.entries()) {
      if (keywords.some(keyword => words.includes(keyword))) {
        domains.push(domain);
      }
    }
    
    return domains;
  }

  /**
   * Identify problem types from the description
   */
  private identifyProblemTypes(words: string[]): string[] {
    const types: string[] = [];
    
    for (const [type, keywords] of this.problemTypeKeywords.entries()) {
      if (keywords.some(keyword => words.includes(keyword))) {
        types.push(type);
      }
    }
    
    return types;
  }

  /**
   * Assess problem complexity (0-1 scale)
   */
  private assessComplexity(description: string): number {
    const complexityIndicators = [
      '複雑', '複数', '多面的', '統合', '相互作用', '依存', '階層', '多段階'
    ];
    
    let score = 0;
    for (const indicator of complexityIndicators) {
      if (description.includes(indicator)) {
        score += 0.2;
      }
    }
    
    // Length-based complexity
    if (description.length > 200) score += 0.2;
    if (description.length > 500) score += 0.2;
    
    return Math.min(score, 1.0);
  }

  /**
   * Assess urgency level (0-1 scale)
   */
  private assessUrgency(description: string): number {
    const urgencyIndicators = [
      '緊急', '急ぎ', 'すぐに', '即座', '迅速', '早急', '至急', '今すぐ'
    ];
    
    let score = 0;
    for (const indicator of urgencyIndicators) {
      if (description.includes(indicator)) {
        score += 0.3;
      }
    }
    
    return Math.min(score, 1.0);
  }

  /**
   * Assess creativity need (0-1 scale)
   */
  private assessCreativityNeed(description: string): number {
    const creativityIndicators = [
      '創造', '革新', '新しい', 'ユニーク', 'オリジナル', '発想', 'アイデア', 'イノベーション'
    ];
    
    let score = 0;
    for (const indicator of creativityIndicators) {
      if (description.includes(indicator)) {
        score += 0.25;
      }
    }
    
    return Math.min(score, 1.0);
  }

  /**
   * Assess analytical need (0-1 scale)
   */
  private assessAnalyticalNeed(description: string): number {
    const analyticalIndicators = [
      '分析', '解析', 'データ', '統計', '測定', '評価', '検証', '調査'
    ];
    
    let score = 0;
    for (const indicator of analyticalIndicators) {
      if (description.includes(indicator)) {
        score += 0.25;
      }
    }
    
    return Math.min(score, 1.0);
  }

  /**
   * Filter personas by domain
   */
  private filterByDomain(personas: Persona[], domain: string): Persona[] {
    return personas.filter(persona => 
      this.isFuzzyDomainMatch(persona.domain, domain) ||
      persona.expertise_areas.some(area => this.isFuzzyDomainMatch(area, domain))
    );
  }

  /**
   * Check for fuzzy domain matching
   */
  private isFuzzyDomainMatch(personaDomain: string, searchDomain: string): boolean {
    const normalized1 = personaDomain.toLowerCase();
    const normalized2 = searchDomain.toLowerCase();
    
    return normalized1.includes(normalized2) || 
           normalized2.includes(normalized1) ||
           this.calculateSimilarity(normalized1, normalized2) > 0.6;
  }

  /**
   * Calculate string similarity (simple implementation)
   */
  private calculateSimilarity(str1: string, str2: string): number {
    const words1 = this.extractWords(str1);
    const words2 = this.extractWords(str2);
    
    const intersection = words1.filter(word => words2.includes(word));
    const union = [...new Set([...words1, ...words2])];
    
    return union.length > 0 ? intersection.length / union.length : 0;
  }

  /**
   * Get problem types that a persona is suited for
   */
  private getPersonaProblemTypes(persona: Persona): string[] {
    const types: string[] = [];
    
    // Analyze cognitive patterns
    for (const [pattern, description] of Object.entries(persona.cognitive_patterns)) {
      const normalizedPattern = pattern.toLowerCase();
      const normalizedDescription = description.toLowerCase();
      
      if (normalizedPattern.includes('strategic') || normalizedDescription.includes('戦略')) {
        types.push('strategic');
      }
      if (normalizedPattern.includes('analytical') || normalizedDescription.includes('分析')) {
        types.push('analytical');
      }
      if (normalizedPattern.includes('creative') || normalizedDescription.includes('創造')) {
        types.push('creative');
      }
      if (normalizedPattern.includes('operational') || normalizedDescription.includes('運用')) {
        types.push('operational');
      }
    }
    
    return types;
  }

  /**
   * Check if persona has creative thinking patterns
   */
  private hasCreativePatterns(persona: Persona): boolean {
    const creativeKeywords = ['創造', 'クリエイティブ', '発想', 'イノベーション', '革新'];
    
    return this.hasPatternKeywords(persona, creativeKeywords);
  }

  /**
   * Check if persona has analytical thinking patterns
   */
  private hasAnalyticalPatterns(persona: Persona): boolean {
    const analyticalKeywords = ['分析', '論理', 'データ', '検証', '実証'];
    
    return this.hasPatternKeywords(persona, analyticalKeywords);
  }

  /**
   * Check if persona has complex problem solving patterns
   */
  private hasComplexProblemSolvingPatterns(persona: Persona): boolean {
    const complexKeywords = ['システム', '統合', '多面的', '複雑', '構造'];
    
    return this.hasPatternKeywords(persona, complexKeywords);
  }

  /**
   * Check if persona has rapid decision making patterns
   */
  private hasRapidDecisionPatterns(persona: Persona): boolean {
    const rapidKeywords = ['迅速', '直感', '即断', '素早い', 'アジャイル'];
    
    return this.hasPatternKeywords(persona, rapidKeywords);
  }

  /**
   * Check if persona has specific pattern keywords
   */
  private hasPatternKeywords(persona: Persona, keywords: string[]): boolean {
    const allText = [
      persona.description,
      ...Object.values(persona.cognitive_patterns),
      ...persona.biases,
      ...persona.expertise_areas
    ].join(' ').toLowerCase();
    
    return keywords.some(keyword => allText.includes(keyword));
  }
}

/**
 * Internal interfaces for problem analysis
 */
interface ProblemAnalysis {
  originalDescription: string;
  normalizedDescription: string;
  words: string[];
  domains: string[];
  problemTypes: string[];
  complexity: number;
  urgency: number;
  creativity: number;
  analyticalNeed: number;
}

interface ScoringResult {
  score: number;
  reasons: string[];
}