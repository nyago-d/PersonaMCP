import { 
  Persona, 
  PersonaStore, 
  PersonaSuggestionRequest, 
  PersonaSuggestion, 
  PersonaNotFoundError,
  InvalidPersonaDefinitionError 
} from './types';
import { PersonaSuggestionEngine } from './suggestion-engine';

/**
 * PersonaManager handles all persona-related operations including
 * search, retrieval, saving, and suggestion logic
 */
export class PersonaManager {
  private store: PersonaStore;
  private suggestionEngine: PersonaSuggestionEngine;
  private personaCache: Map<string, Persona> = new Map();
  private lastCacheUpdate: Date = new Date(0);
  private readonly cacheTimeout = 5 * 60 * 1000; // 5 minutes

  constructor(store: PersonaStore) {
    this.store = store;
    this.suggestionEngine = new PersonaSuggestionEngine();
  }

  /**
   * Get all available personas with optional domain filtering
   */
  async getPersonas(domain?: string): Promise<Persona[]> {
    await this.refreshCacheIfNeeded();
    
    const allPersonas = Array.from(this.personaCache.values());
    
    if (!domain) {
      return allPersonas;
    }
    
    return this.filterPersonasByDomain(allPersonas, domain);
  }

  /**
   * Get a specific persona by ID
   */
  async getPersona(personaId: string): Promise<Persona> {
    await this.refreshCacheIfNeeded();
    
    const persona = this.personaCache.get(personaId);
    if (!persona) {
      throw new PersonaNotFoundError(personaId);
    }
    
    return persona;
  }

  /**
   * Save a persona to storage and update cache
   */
  async savePersona(persona: Persona): Promise<string> {
    // Validate persona before saving
    this.validatePersonaForSaving(persona);
    
    const personaId = await this.store.savePersona(persona);
    
    // Update cache
    this.personaCache.set(personaId, persona);
    
    return personaId;
  }

  /**
   * Search personas by domain with fuzzy matching
   */
  async searchPersonasByDomain(domain: string): Promise<Persona[]> {
    await this.refreshCacheIfNeeded();
    
    const allPersonas = Array.from(this.personaCache.values());
    return this.filterPersonasByDomain(allPersonas, domain);
  }

  /**
   * Get personas filtered by multiple domains
   */
  async getPersonasByDomains(domains: string[]): Promise<Persona[]> {
    await this.refreshCacheIfNeeded();
    
    const allPersonas = Array.from(this.personaCache.values());
    
    return allPersonas.filter(persona => 
      domains.some(domain => 
        this.isDomainMatch(persona.domain, domain) ||
        persona.expertise_areas.some(area => 
          this.isDomainMatch(area, domain)
        )
      )
    );
  }

  /**
   * Get unique domains from all personas
   */
  async getAvailableDomains(): Promise<string[]> {
    await this.refreshCacheIfNeeded();
    
    const domains = new Set<string>();
    
    for (const persona of this.personaCache.values()) {
      domains.add(persona.domain);
      persona.expertise_areas.forEach(area => domains.add(area));
    }
    
    return Array.from(domains).sort();
  }

  /**
   * Suggest personas based on problem description
   */
  async suggestPersonas(request: PersonaSuggestionRequest): Promise<PersonaSuggestion[]> {
    await this.refreshCacheIfNeeded();
    
    const allPersonas = Array.from(this.personaCache.values());
    return this.suggestionEngine.suggestPersonas(allPersonas, request);
  }

  /**
   * Check if a persona exists
   */
  async personaExists(personaId: string): Promise<boolean> {
    await this.refreshCacheIfNeeded();
    return this.personaCache.has(personaId);
  }

  /**
   * Get persona statistics
   */
  async getPersonaStats(): Promise<{
    total: number;
    custom: number;
    default: number;
    domains: string[];
  }> {
    await this.refreshCacheIfNeeded();
    
    const allPersonas = Array.from(this.personaCache.values());
    const custom = allPersonas.filter(p => p.is_custom).length;
    const domains = await this.getAvailableDomains();
    
    return {
      total: allPersonas.length,
      custom,
      default: allPersonas.length - custom,
      domains
    };
  }

  /**
   * Refresh persona cache if needed
   */
  private async refreshCacheIfNeeded(): Promise<void> {
    const now = new Date();
    if (now.getTime() - this.lastCacheUpdate.getTime() > this.cacheTimeout) {
      await this.refreshCache();
    }
  }

  /**
   * Force refresh the persona cache
   */
  private async refreshCache(): Promise<void> {
    const personas = await this.store.loadPersonas();
    
    this.personaCache.clear();
    for (const persona of personas) {
      this.personaCache.set(persona.id, persona);
    }
    
    this.lastCacheUpdate = new Date();
  }

  /**
   * Filter personas by domain with fuzzy matching
   */
  private filterPersonasByDomain(personas: Persona[], domain: string): Persona[] {
    return personas.filter(persona => 
      this.isDomainMatch(persona.domain, domain) ||
      persona.expertise_areas.some(area => this.isDomainMatch(area, domain))
    );
  }

  /**
   * Check if a domain matches with fuzzy logic
   */
  private isDomainMatch(personaDomain: string, searchDomain: string): boolean {
    const normalizedPersonaDomain = personaDomain.toLowerCase().trim();
    const normalizedSearchDomain = searchDomain.toLowerCase().trim();
    
    // Exact match
    if (normalizedPersonaDomain === normalizedSearchDomain) {
      return true;
    }
    
    // Contains match
    if (normalizedPersonaDomain.includes(normalizedSearchDomain) || 
        normalizedSearchDomain.includes(normalizedPersonaDomain)) {
      return true;
    }
    
    // Word-based matching
    const personaWords = normalizedPersonaDomain.split(/\s+/);
    const searchWords = normalizedSearchDomain.split(/\s+/);
    
    return searchWords.some(searchWord => 
      personaWords.some(personaWord => 
        personaWord.includes(searchWord) || searchWord.includes(personaWord)
      )
    );
  }



  /**
   * Validate persona data before saving
   */
  private validatePersonaForSaving(persona: Persona): void {
    if (!persona.id || typeof persona.id !== 'string') {
      throw new InvalidPersonaDefinitionError('Persona must have a valid ID');
    }
    
    if (!persona.name || typeof persona.name !== 'string') {
      throw new InvalidPersonaDefinitionError('Persona must have a valid name');
    }
    
    if (!persona.domain || typeof persona.domain !== 'string') {
      throw new InvalidPersonaDefinitionError('Persona must have a valid domain');
    }
    
    if (!persona.description || typeof persona.description !== 'string') {
      throw new InvalidPersonaDefinitionError('Persona must have a valid description');
    }
    
    if (!persona.cognitive_patterns || typeof persona.cognitive_patterns !== 'object') {
      throw new InvalidPersonaDefinitionError('Persona must have cognitive patterns');
    }
    
    if (!Array.isArray(persona.biases)) {
      throw new InvalidPersonaDefinitionError('Persona biases must be an array');
    }
    
    if (!Array.isArray(persona.expertise_areas)) {
      throw new InvalidPersonaDefinitionError('Persona expertise areas must be an array');
    }
    
    if (!persona.thinking_prompts || 
        typeof persona.thinking_prompts.prefix !== 'string' ||
        typeof persona.thinking_prompts.suffix !== 'string') {
      throw new InvalidPersonaDefinitionError('Persona must have valid thinking prompts');
    }
  }
}