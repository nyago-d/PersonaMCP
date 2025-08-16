import * as fs from 'fs/promises';
import * as path from 'path';
import { Persona, PersonaStore, StorageError, InvalidPersonaDefinitionError } from './types';

/**
 * File system-based implementation of PersonaStore
 * Stores personas as JSON files in a directory structure
 */
export class FileSystemPersonaStore implements PersonaStore {
  private readonly personasDir: string;
  private readonly defaultPersonasDir: string;
  private readonly customPersonasDir: string;

  constructor(baseDir: string = './personas') {
    this.personasDir = baseDir;
    this.defaultPersonasDir = path.join(baseDir, 'default');
    this.customPersonasDir = path.join(baseDir, 'custom');
  }

  /**
   * Initialize the storage directories
   */
  async initialize(): Promise<void> {
    try {
      await fs.mkdir(this.personasDir, { recursive: true });
      await fs.mkdir(this.defaultPersonasDir, { recursive: true });
      await fs.mkdir(this.customPersonasDir, { recursive: true });
    } catch (error) {
      throw new StorageError(`Failed to initialize storage directories: ${error}`);
    }
  }

  /**
   * Load all available personas from both default and custom directories
   */
  async loadPersonas(): Promise<Persona[]> {
    try {
      const [defaultPersonas, customPersonas] = await Promise.all([
        this.loadPersonasFromDirectory(this.defaultPersonasDir, false),
        this.loadPersonasFromDirectory(this.customPersonasDir, true)
      ]);

      return [...defaultPersonas, ...customPersonas];
    } catch (error) {
      throw new StorageError(`Failed to load personas: ${error}`);
    }
  }

  /**
   * Load personas from a specific directory
   */
  private async loadPersonasFromDirectory(directory: string, isCustom: boolean): Promise<Persona[]> {
    try {
      const files = await fs.readdir(directory);
      const jsonFiles = files.filter(file => file.endsWith('.json'));
      
      const personas: Persona[] = [];
      
      for (const file of jsonFiles) {
        try {
          const filePath = path.join(directory, file);
          const content = await fs.readFile(filePath, 'utf-8');
          const personaData = JSON.parse(content);
          
          // Validate and normalize the persona data
          const persona = this.validateAndNormalizePersona(personaData, isCustom);
          personas.push(persona);
        } catch (error) {
          console.warn(`Failed to load persona from ${file}: ${error}`);
          // Continue loading other personas even if one fails
        }
      }
      
      return personas;
    } catch (error) {
      if ((error as any).code === 'ENOENT') {
        // Directory doesn't exist yet, return empty array
        return [];
      }
      throw error;
    }
  }

  /**
   * Save a persona to storage
   */
  async savePersona(persona: Persona): Promise<string> {
    try {
      // Generate ID if not provided
      if (!persona.id) {
        persona.id = this.generateUniqueId(persona.name);
      }
      
      // Validate the persona before saving
      this.validatePersona(persona);
      
      const targetDir = persona.is_custom ? this.customPersonasDir : this.defaultPersonasDir;
      const fileName = `${persona.id}.json`;
      const filePath = path.join(targetDir, fileName);
      
      // Ensure the target directory exists
      await fs.mkdir(targetDir, { recursive: true });
      
      // Convert dates to ISO strings for JSON serialization
      const personaToSave = {
        ...persona,
        created_at: persona.created_at.toISOString()
      };
      
      await fs.writeFile(filePath, JSON.stringify(personaToSave, null, 2), 'utf-8');
      
      return persona.id;
    } catch (error) {
      throw new StorageError(`Failed to save persona '${persona.id}': ${error}`);
    }
  }

  /**
   * Get a specific persona by ID
   */
  async getPersona(personaId: string): Promise<Persona | null> {
    try {
      // Try to find the persona in both directories (custom first)
      const defaultPath = path.join(this.defaultPersonasDir, `${personaId}.json`);
      const customPath = path.join(this.customPersonasDir, `${personaId}.json`);
      
      const pathsToTry: Array<[string, boolean]> = [[customPath, true], [defaultPath, false]];
      for (const [filePath, isCustom] of pathsToTry) {
        try {
          const content = await fs.readFile(filePath, 'utf-8');
          const personaData = JSON.parse(content);
          return this.validateAndNormalizePersona(personaData, isCustom);
        } catch (error) {
          if ((error as any).code !== 'ENOENT') {
            console.warn(`Error reading persona file ${filePath}: ${error}`);
          }
          // Continue to try the next location
        }
      }
      
      return null;
    } catch (error) {
      throw new StorageError(`Failed to get persona '${personaId}': ${error}`);
    }
  }

  /**
   * Search personas by domain or other criteria
   */
  async searchPersonas(domain?: string): Promise<Persona[]> {
    try {
      const allPersonas = await this.loadPersonas();
      
      if (!domain) {
        return allPersonas;
      }
      
      // Filter by domain (case-insensitive)
      return allPersonas.filter(persona => 
        persona.domain.toLowerCase().includes(domain.toLowerCase())
      );
    } catch (error) {
      throw new StorageError(`Failed to search personas: ${error}`);
    }
  }

  /**
   * Generate a unique ID based on name
   */
  private generateUniqueId(name: string): string {
    const baseId = name
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '_')
      .replace(/_+/g, '_')
      .replace(/^_|_$/g, '') || 'persona';
    
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(2, 8);
    return `${baseId}_${timestamp}_${random}`;
  }

  /**
   * Validate persona data structure
   */
  private validatePersona(persona: any): void {
    const requiredFields = ['id', 'name', 'domain', 'description', 'cognitive_patterns', 'biases', 'expertise_areas', 'thinking_prompts'];
    
    for (const field of requiredFields) {
      if (!(field in persona)) {
        throw new InvalidPersonaDefinitionError(`Missing required field: ${field}`);
      }
    }
    
    if (typeof persona.id !== 'string' || persona.id.trim() === '') {
      throw new InvalidPersonaDefinitionError('ID must be a non-empty string');
    }
    
    if (typeof persona.name !== 'string' || persona.name.trim() === '') {
      throw new InvalidPersonaDefinitionError('Name must be a non-empty string');
    }
    
    if (typeof persona.domain !== 'string' || persona.domain.trim() === '') {
      throw new InvalidPersonaDefinitionError('Domain must be a non-empty string');
    }
    
    if (!Array.isArray(persona.biases)) {
      throw new InvalidPersonaDefinitionError('Biases must be an array');
    }
    
    if (!Array.isArray(persona.expertise_areas)) {
      throw new InvalidPersonaDefinitionError('Expertise areas must be an array');
    }
    
    if (!persona.thinking_prompts || typeof persona.thinking_prompts !== 'object') {
      throw new InvalidPersonaDefinitionError('Thinking prompts must be an object');
    }
    
    if (typeof persona.thinking_prompts.prefix !== 'string' || typeof persona.thinking_prompts.suffix !== 'string') {
      throw new InvalidPersonaDefinitionError('Thinking prompts must have string prefix and suffix');
    }
  }

  /**
   * Validate and normalize persona data from JSON
   */
  private validateAndNormalizePersona(personaData: any, isCustom: boolean): Persona {
    this.validatePersona(personaData);
    
    return {
      ...personaData,
      created_at: personaData.created_at ? new Date(personaData.created_at) : new Date(),
      is_custom: isCustom
    };
  }

  /**
   * Delete a persona from storage
   */
  async deletePersona(personaId: string): Promise<boolean> {
    try {
      const defaultPath = path.join(this.defaultPersonasDir, `${personaId}.json`);
      const customPath = path.join(this.customPersonasDir, `${personaId}.json`);
      
      let deleted = false;
      
      for (const filePath of [defaultPath, customPath]) {
        try {
          await fs.unlink(filePath);
          deleted = true;
          break;
        } catch (error) {
          if ((error as any).code !== 'ENOENT') {
            throw error;
          }
        }
      }
      
      return deleted;
    } catch (error) {
      throw new StorageError(`Failed to delete persona '${personaId}': ${error}`);
    }
  }

  /**
   * Check if a persona exists
   */
  async personaExists(personaId: string): Promise<boolean> {
    const persona = await this.getPersona(personaId);
    return persona !== null;
  }
}