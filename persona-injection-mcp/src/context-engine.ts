import { 
  Persona, 
  PersonaContext, 
  PersonaComparison, 
  PersonaComparisonRequest,
  PersonaNotFoundError 
} from './types';

/**
 * ContextEngine handles the generation of context injection strings
 * and persona comparison functionality
 */
export class ContextEngine {
  /**
   * Generate context injection string for a persona
   */
  generateContextInjection(persona: Persona, problemContext?: string): string {
    const contextParts: string[] = [];
    
    // Add persona introduction
    contextParts.push(`あなたは${persona.name}として考え、行動してください。`);
    contextParts.push(`専門領域: ${persona.domain}`);
    contextParts.push(`特徴: ${persona.description}`);
    
    // Add cognitive patterns
    if (Object.keys(persona.cognitive_patterns).length > 0) {
      contextParts.push('\n認知パターン:');
      for (const [pattern, description] of Object.entries(persona.cognitive_patterns)) {
        contextParts.push(`- ${pattern}: ${description}`);
      }
    }
    
    // Add biases
    if (persona.biases.length > 0) {
      contextParts.push('\n認知バイアス:');
      persona.biases.forEach(bias => {
        contextParts.push(`- ${bias}`);
      });
    }
    
    // Add expertise areas
    if (persona.expertise_areas.length > 0) {
      contextParts.push('\n専門知識領域:');
      persona.expertise_areas.forEach(area => {
        contextParts.push(`- ${area}`);
      });
    }
    
    // Add problem context if provided
    if (problemContext) {
      contextParts.push(`\n現在の問題コンテキスト: ${problemContext}`);
    }
    
    // Add thinking prompts
    contextParts.push(`\n${persona.thinking_prompts.prefix}`);
    
    return contextParts.join('\n');
  }

  /**
   * Apply persona context to create a PersonaContext object
   */
  applyPersonaContext(persona: Persona, problemContext?: string): PersonaContext {
    const contextInjection = this.generateContextInjection(persona, problemContext);
    
    return {
      persona,
      applied_at: new Date(),
      context_injection: contextInjection,
      problem_domain: problemContext
    };
  }

  /**
   * Generate prefix and suffix for conversation wrapping
   */
  generateConversationWrapper(persona: Persona, problemContext?: string): {
    prefix: string;
    suffix: string;
  } {
    const contextInjection = this.generateContextInjection(persona, problemContext);
    
    return {
      prefix: contextInjection,
      suffix: persona.thinking_prompts.suffix
    };
  }

  /**
   * Compare multiple personas and analyze their different approaches
   */
  comparePersonas(personas: Persona[], question: string): PersonaComparison[] {
    if (personas.length === 0) {
      return [];
    }

    return personas.map(persona => {
      const approach = this.generatePersonaApproach(persona, question);
      const keyDifferences = this.identifyKeyDifferences(persona, personas, question);
      
      return {
        persona,
        approach,
        key_differences: keyDifferences
      };
    });
  }

  /**
   * Generate how a specific persona would approach a question
   */
  private generatePersonaApproach(persona: Persona, question: string): string {
    const approachParts: string[] = [];
    
    // Start with persona perspective
    approachParts.push(`${persona.name}として、この質問に以下のようにアプローチします:`);
    
    // Add domain-specific approach
    approachParts.push(`\n【${persona.domain}の視点から】`);
    
    // Add cognitive patterns influence
    const relevantPatterns = this.getRelevantCognitivePatterns(persona, question);
    if (relevantPatterns.length > 0) {
      approachParts.push('\n思考パターン:');
      relevantPatterns.forEach(([pattern, description]) => {
        approachParts.push(`- ${pattern}: ${description}を重視して分析`);
      });
    }
    
    // Add expertise areas influence
    const relevantExpertise = this.getRelevantExpertise(persona, question);
    if (relevantExpertise.length > 0) {
      approachParts.push('\n活用する専門知識:');
      relevantExpertise.forEach(area => {
        approachParts.push(`- ${area}の知見を適用`);
      });
    }
    
    // Add potential biases
    const relevantBiases = this.getRelevantBiases(persona, question);
    if (relevantBiases.length > 0) {
      approachParts.push('\n考慮すべき認知バイアス:');
      relevantBiases.forEach(bias => {
        approachParts.push(`- ${bias}の影響を認識`);
      });
    }
    
    return approachParts.join('\n');
  }

  /**
   * Identify key differences between personas for comparison
   */
  private identifyKeyDifferences(
    targetPersona: Persona, 
    allPersonas: Persona[], 
    question: string
  ): string[] {
    const differences: string[] = [];
    const otherPersonas = allPersonas.filter(p => p.id !== targetPersona.id);
    
    if (otherPersonas.length === 0) {
      return ['他のペルソナとの比較対象がありません'];
    }
    
    // Domain differences
    const uniqueDomains = new Set(otherPersonas.map(p => p.domain));
    if (!uniqueDomains.has(targetPersona.domain)) {
      differences.push(`${targetPersona.domain}領域の独自の視点を提供`);
    }
    
    // Cognitive pattern differences
    const targetPatterns = Object.keys(targetPersona.cognitive_patterns);
    const commonPatterns = otherPersonas.flatMap(p => Object.keys(p.cognitive_patterns));
    const uniquePatterns = targetPatterns.filter(pattern => 
      !commonPatterns.includes(pattern)
    );
    
    if (uniquePatterns.length > 0) {
      differences.push(`独特な思考パターン: ${uniquePatterns.join(', ')}`);
    }
    
    // Bias differences
    const targetBiases = targetPersona.biases;
    const commonBiases = otherPersonas.flatMap(p => p.biases);
    const uniqueBiases = targetBiases.filter(bias => 
      !commonBiases.includes(bias)
    );
    
    if (uniqueBiases.length > 0) {
      differences.push(`特有の認知バイアス: ${uniqueBiases.join(', ')}`);
    }
    
    // Expertise differences
    const targetExpertise = targetPersona.expertise_areas;
    const commonExpertise = otherPersonas.flatMap(p => p.expertise_areas);
    const uniqueExpertise = targetExpertise.filter(area => 
      !commonExpertise.includes(area)
    );
    
    if (uniqueExpertise.length > 0) {
      differences.push(`独自の専門領域: ${uniqueExpertise.join(', ')}`);
    }
    
    // If no unique aspects found, highlight the combination
    if (differences.length === 0) {
      differences.push(`${targetPersona.domain}領域での独特なアプローチと視点の組み合わせ`);
    }
    
    return differences;
  }

  /**
   * Get cognitive patterns relevant to the question
   */
  private getRelevantCognitivePatterns(persona: Persona, question: string): [string, string][] {
    // For now, return all patterns. In a more sophisticated implementation,
    // we could use NLP to match question content with relevant patterns
    return Object.entries(persona.cognitive_patterns);
  }

  /**
   * Get expertise areas relevant to the question
   */
  private getRelevantExpertise(persona: Persona, question: string): string[] {
    // For now, return all expertise areas. In a more sophisticated implementation,
    // we could use keyword matching or semantic analysis
    return persona.expertise_areas;
  }

  /**
   * Get biases relevant to the question
   */
  private getRelevantBiases(persona: Persona, question: string): string[] {
    // For now, return all biases. In a more sophisticated implementation,
    // we could analyze which biases are most likely to affect this type of question
    return persona.biases;
  }

  /**
   * Generate a summary of how persona switching affects the conversation
   */
  generatePersonaSwitchSummary(
    previousPersona: Persona | null, 
    newPersona: Persona
  ): string {
    if (!previousPersona) {
      return `${newPersona.name}のペルソナを適用しました。${newPersona.domain}領域の視点から考察します。`;
    }
    
    const summaryParts: string[] = [];
    summaryParts.push(`ペルソナを${previousPersona.name}から${newPersona.name}に切り替えました。`);
    
    // Domain change
    if (previousPersona.domain !== newPersona.domain) {
      summaryParts.push(`視点が${previousPersona.domain}から${newPersona.domain}に変更されます。`);
    }
    
    // Key differences
    const keyChanges: string[] = [];
    
    // Cognitive pattern changes
    const prevPatterns = Object.keys(previousPersona.cognitive_patterns);
    const newPatterns = Object.keys(newPersona.cognitive_patterns);
    const addedPatterns = newPatterns.filter(p => !prevPatterns.includes(p));
    const removedPatterns = prevPatterns.filter(p => !newPatterns.includes(p));
    
    if (addedPatterns.length > 0) {
      keyChanges.push(`新しい思考パターン: ${addedPatterns.join(', ')}`);
    }
    if (removedPatterns.length > 0) {
      keyChanges.push(`変更される思考パターン: ${removedPatterns.join(', ')}`);
    }
    
    // Expertise changes
    const prevExpertise = previousPersona.expertise_areas;
    const newExpertise = newPersona.expertise_areas;
    const addedExpertise = newExpertise.filter(e => !prevExpertise.includes(e));
    
    if (addedExpertise.length > 0) {
      keyChanges.push(`新しい専門領域: ${addedExpertise.join(', ')}`);
    }
    
    if (keyChanges.length > 0) {
      summaryParts.push(`主な変更点: ${keyChanges.join('; ')}`);
    }
    
    return summaryParts.join('\n');
  }

  /**
   * Validate that a persona has the necessary components for context generation
   */
  validatePersonaForContextGeneration(persona: Persona): boolean {
    return !!(
      persona.name &&
      persona.domain &&
      persona.description &&
      persona.thinking_prompts?.prefix &&
      persona.thinking_prompts?.suffix
    );
  }
}