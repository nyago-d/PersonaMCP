/**
 * Core type definitions for the Persona Injection MCP Server
 */

/**
 * Represents a persona with its cognitive patterns, biases, and expertise
 */
export interface Persona {
  /** Unique identifier for the persona */
  id: string;
  
  /** Display name of the persona */
  name: string;
  
  /** Domain or field of expertise */
  domain: string;
  
  /** Brief description of the persona's characteristics */
  description: string;
  
  /** Cognitive patterns and thinking styles */
  cognitive_patterns: Record<string, string>;
  
  /** List of cognitive biases associated with this persona */
  biases: string[];
  
  /** Areas of expertise and specialization */
  expertise_areas: string[];
  
  /** Prompt templates for context injection */
  thinking_prompts: {
    /** Text to prepend to conversations */
    prefix: string;
    /** Text to append to conversations */
    suffix: string;
  };
  
  /** Creation timestamp */
  created_at: Date;
  
  /** Whether this is a custom user-created persona */
  is_custom?: boolean;
}

/**
 * Context information for an applied persona
 */
export interface PersonaContext {
  /** The persona being applied */
  persona: Persona;
  
  /** When the persona was applied */
  applied_at: Date;
  
  /** The generated context injection string */
  context_injection: string;
  
  /** Optional problem domain description */
  problem_domain?: string;
}

/**
 * Interface for persona storage operations
 */
export interface PersonaStore {
  /** Load all available personas */
  loadPersonas(): Promise<Persona[]>;
  
  /** Save a persona to storage */
  savePersona(persona: Persona): Promise<string>;
  
  /** Get a specific persona by ID */
  getPersona(personaId: string): Promise<Persona | null>;
  
  /** Search personas by domain or other criteria */
  searchPersonas(domain?: string): Promise<Persona[]>;
}

/**
 * Configuration for persona suggestion
 */
export interface PersonaSuggestionRequest {
  /** Description of the problem or task */
  problem_description: string;
  
  /** Optional preferred domain */
  preferred_domain?: string;
  
  /** Maximum number of suggestions to return */
  max_suggestions?: number;
}

/**
 * A suggested persona with reasoning
 */
export interface PersonaSuggestion {
  /** The suggested persona */
  persona: Persona;
  
  /** Confidence score (0-1) */
  confidence: number;
  
  /** Explanation for why this persona was suggested */
  reasoning: string;
}

/**
 * Request for comparing multiple personas
 */
export interface PersonaComparisonRequest {
  /** List of persona IDs to compare */
  persona_ids: string[];
  
  /** Question or scenario to analyze from different perspectives */
  question: string;
}

/**
 * Comparison result for a single persona
 */
export interface PersonaComparison {
  /** The persona being analyzed */
  persona: Persona;
  
  /** How this persona would approach the question */
  approach: string;
  
  /** Key differences from other personas */
  key_differences: string[];
}

/**
 * Custom error types for the persona system
 */
export class PersonaNotFoundError extends Error {
  constructor(personaId: string) {
    super(`Persona with ID '${personaId}' not found`);
    this.name = 'PersonaNotFoundError';
  }
}

export class InvalidPersonaDefinitionError extends Error {
  constructor(message: string) {
    super(`Invalid persona definition: ${message}`);
    this.name = 'InvalidPersonaDefinitionError';
  }
}

export class StorageError extends Error {
  constructor(message: string) {
    super(`Storage error: ${message}`);
    this.name = 'StorageError';
  }
}

export class MCPProtocolError extends Error {
  constructor(message: string) {
    super(`MCP protocol error: ${message}`);
    this.name = 'MCPProtocolError';
  }
}

/**
 * MCP Tool parameter types
 */
export interface ListPersonasParams {
  domain?: string;
}

export interface GetPersonaDetailsParams {
  persona_id: string;
}

export interface ApplyPersonaParams {
  persona_id: string;
  context?: string;
}

export interface SuggestPersonasParams {
  problem_description: string;
  preferred_domain?: string;
  max_suggestions?: number;
}

export interface CreateCustomPersonaParams {
  persona_definition: Omit<Persona, 'id' | 'created_at' | 'is_custom'>;
}

export interface ComparePersonasParams {
  persona_ids: string[];
  question: string;
}