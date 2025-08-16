import { FileSystemPersonaStore } from './storage';
import { Persona } from './types';
import * as fs from 'fs/promises';
import * as path from 'path';

// fsモジュールをモック
jest.mock('fs/promises');
const mockFs = fs as jest.Mocked<typeof fs>;

describe('FileSystemPersonaStore', () => {
  let store: FileSystemPersonaStore;
  const testPersonasDir = 'test-personas';

  const mockPersona: Persona = {
    id: 'test-persona',
    name: 'テストペルソナ',
    domain: 'test',
    description: 'テスト用のペルソナです',
    cognitive_patterns: {
      'decision_making': 'テスト思考パターン'
    },
    biases: ['テストバイアス'],
    expertise_areas: ['テスト領域'],
    thinking_prompts: {
      prefix: 'テストとして考えてください',
      suffix: 'テストの観点から回答してください'
    },
    created_at: new Date('2024-01-01'),
    is_custom: true
  };

  beforeEach(() => {
    jest.clearAllMocks();
    store = new FileSystemPersonaStore(testPersonasDir);
  });

  describe('loadPersonas', () => {
    it('should load personas from default and custom directories', async () => {
      const defaultPersonas = [
        { ...mockPersona, id: 'default-1', is_custom: false },
        { ...mockPersona, id: 'default-2', is_custom: false }
      ];
      const customPersonas = [
        { ...mockPersona, id: 'custom-1', is_custom: true }
      ];

      // Mock directory reading
      mockFs.readdir
        .mockResolvedValueOnce(['default-1.json', 'default-2.json'] as any)
        .mockResolvedValueOnce(['custom-1.json'] as any);

      // Mock file reading
      mockFs.readFile
        .mockResolvedValueOnce(JSON.stringify(defaultPersonas[0]))
        .mockResolvedValueOnce(JSON.stringify(defaultPersonas[1]))
        .mockResolvedValueOnce(JSON.stringify(customPersonas[0]));

      const personas = await store.loadPersonas();

      expect(personas).toHaveLength(3);
      expect(personas.some(p => p.id === 'default-1')).toBe(true);
      expect(personas.some(p => p.id === 'default-2')).toBe(true);
      expect(personas.some(p => p.id === 'custom-1')).toBe(true);
    });

    it('should handle missing directories gracefully', async () => {
      mockFs.readdir.mockRejectedValue(new Error('ENOENT: no such file or directory'));

      await expect(store.loadPersonas()).rejects.toThrow('Failed to load personas');
    });

    it('should skip invalid JSON files', async () => {
      mockFs.readdir.mockResolvedValue(['valid.json', 'invalid.json'] as any);
      mockFs.readFile
        .mockResolvedValueOnce(JSON.stringify(mockPersona))
        .mockResolvedValueOnce('invalid json content');

      const personas = await store.loadPersonas();

      expect(personas).toHaveLength(1);
      expect(personas[0].id).toBe('test-persona');
    });

    it('should convert date strings to Date objects', async () => {
      const personaWithStringDate = {
        ...mockPersona,
        created_at: '2024-01-01T00:00:00.000Z'
      };

      mockFs.readdir.mockResolvedValue(['test.json'] as any);
      mockFs.readFile.mockResolvedValue(JSON.stringify(personaWithStringDate));

      const personas = await store.loadPersonas();

      expect(personas[0].created_at).toBeInstanceOf(Date);
    });
  });

  describe('savePersona', () => {
    it('should save custom persona to custom directory', async () => {
      mockFs.mkdir.mockResolvedValue(undefined);
      mockFs.writeFile.mockResolvedValue();

      const personaId = await store.savePersona(mockPersona);

      expect(personaId).toBe('test-persona');
      expect(mockFs.mkdir).toHaveBeenCalledWith(
        path.join(testPersonasDir, 'custom'),
        { recursive: true }
      );
      expect(mockFs.writeFile).toHaveBeenCalledWith(
        path.join(testPersonasDir, 'custom', 'test-persona.json'),
        JSON.stringify(mockPersona, null, 2),
        'utf-8'
      );
    });

    it('should save default persona to default directory', async () => {
      const defaultPersona = { ...mockPersona, is_custom: false };
      mockFs.mkdir.mockResolvedValue(undefined);
      mockFs.writeFile.mockResolvedValue();

      const personaId = await store.savePersona(defaultPersona);

      expect(personaId).toBe('test-persona');
      expect(mockFs.writeFile).toHaveBeenCalledWith(
        path.join(testPersonasDir, 'default', 'test-persona.json'),
        expect.any(String),
        'utf-8'
      );
    });

    it('should generate unique ID if not provided', async () => {
      const personaWithoutId = { ...mockPersona };
      delete (personaWithoutId as any).id;

      mockFs.mkdir.mockResolvedValue(undefined);
      mockFs.writeFile.mockResolvedValue();

      const personaId = await store.savePersona(personaWithoutId);

      expect(personaId).toMatch(/^persona_\d+_[a-z0-9]+$/);
      expect(mockFs.writeFile).toHaveBeenCalled();
    });

    it('should handle file system errors', async () => {
      mockFs.mkdir.mockResolvedValue(undefined);
      mockFs.writeFile.mockRejectedValue(new Error('Permission denied'));

      await expect(store.savePersona(mockPersona))
        .rejects.toThrow('Permission denied');
    });
  });

  describe('getPersona', () => {
    it('should get persona by ID from custom directory', async () => {
      mockFs.readFile.mockResolvedValue(JSON.stringify(mockPersona));

      const persona = await store.getPersona('test-persona');

      expect(persona).toEqual(mockPersona);
      expect(mockFs.readFile).toHaveBeenCalledWith(
        path.join(testPersonasDir, 'custom', 'test-persona.json'),
        'utf-8'
      );
    });

    it('should fallback to default directory if not found in custom', async () => {
      const defaultPersona = { ...mockPersona, is_custom: false };
      
      mockFs.readFile
        .mockRejectedValueOnce(new Error('ENOENT'))
        .mockResolvedValueOnce(JSON.stringify(defaultPersona));

      const persona = await store.getPersona('test-persona');

      expect(persona).toEqual(defaultPersona);
      expect(mockFs.readFile).toHaveBeenCalledTimes(2);
    });

    it('should return null if persona not found', async () => {
      mockFs.readFile.mockRejectedValue(new Error('ENOENT'));

      const persona = await store.getPersona('non-existent');

      expect(persona).toBeNull();
    });

    it('should handle invalid JSON gracefully', async () => {
      mockFs.readFile.mockResolvedValue('invalid json');

      const persona = await store.getPersona('test-persona');

      expect(persona).toBeNull();
    });
  });

  describe('searchPersonas', () => {
    it('should search personas by domain', async () => {
      const sciencePersona = { ...mockPersona, domain: 'science' };
      const businessPersona = { ...mockPersona, id: 'business-persona', domain: 'business' };

      mockFs.readdir
        .mockResolvedValueOnce(['science.json', 'business.json'] as any)
        .mockResolvedValueOnce([] as any);

      mockFs.readFile
        .mockResolvedValueOnce(JSON.stringify(sciencePersona))
        .mockResolvedValueOnce(JSON.stringify(businessPersona));

      const personas = await store.searchPersonas('science');

      expect(personas).toHaveLength(1);
      expect(personas[0].domain).toBe('science');
    });

    it('should return all personas if no domain specified', async () => {
      mockFs.readdir
        .mockResolvedValueOnce(['persona1.json'] as any)
        .mockResolvedValueOnce(['persona2.json'] as any);

      mockFs.readFile
        .mockResolvedValueOnce(JSON.stringify({ ...mockPersona, id: 'persona1' }))
        .mockResolvedValueOnce(JSON.stringify({ ...mockPersona, id: 'persona2' }));

      const personas = await store.searchPersonas();

      expect(personas).toHaveLength(2);
    });

    it('should handle search errors gracefully', async () => {
      mockFs.readdir.mockRejectedValue(new Error('Permission denied'));

      await expect(store.searchPersonas('science')).rejects.toThrow('Failed to search personas');
    });
  });

  describe('File System Operations', () => {
    it('should create directories if they do not exist', async () => {
      mockFs.mkdir.mockResolvedValue(undefined);
      mockFs.writeFile.mockResolvedValue();

      await store.savePersona(mockPersona);

      expect(mockFs.mkdir).toHaveBeenCalledWith(
        expect.stringContaining('custom'),
        { recursive: true }
      );
    });

    it('should handle directory creation errors', async () => {
      mockFs.mkdir.mockRejectedValue(new Error('Permission denied'));

      await expect(store.savePersona(mockPersona))
        .rejects.toThrow('Permission denied');
    });
  });

  describe('Data Validation', () => {
    it('should validate persona structure when loading', async () => {
      const invalidPersona = {
        id: 'invalid',
        name: 'Invalid Persona'
        // Missing required fields
      };

      mockFs.readdir.mockResolvedValue(['invalid.json'] as any);
      mockFs.readFile.mockResolvedValue(JSON.stringify(invalidPersona));

      const personas = await store.loadPersonas();

      // Should skip invalid personas
      expect(personas).toHaveLength(0);
    });

    it('should handle personas with missing optional fields', async () => {
      const minimalPersona = {
        id: 'minimal',
        name: 'Minimal Persona',
        domain: 'test',
        description: 'Minimal test persona',
        cognitive_patterns: { 'test': 'test' },
        biases: ['test'],
        expertise_areas: ['test'],
        thinking_prompts: { prefix: 'test', suffix: 'test' },
        created_at: new Date()
        // Missing is_custom field
      };

      // Mock different responses for different directories
      mockFs.readdir
        .mockResolvedValueOnce(['minimal.json'] as any) // default directory
        .mockResolvedValueOnce([] as any); // custom directory (empty)
      mockFs.readFile.mockResolvedValue(JSON.stringify(minimalPersona));

      const personas = await store.loadPersonas();

      expect(personas).toHaveLength(1);
      expect(personas[0].is_custom).toBe(false); // Should default to false
    });
  });

  describe('ID Generation', () => {
    it('should generate unique IDs', async () => {
      const personaWithoutId = { ...mockPersona };
      delete (personaWithoutId as any).id;

      mockFs.mkdir.mockResolvedValue(undefined);
      mockFs.writeFile.mockResolvedValue();

      const id1 = await store.savePersona({ ...personaWithoutId });
      const id2 = await store.savePersona({ ...personaWithoutId });

      expect(id1).not.toBe(id2);
      expect(id1).toMatch(/^persona_\d+_[a-z0-9]+$/);
      expect(id2).toMatch(/^persona_\d+_[a-z0-9]+$/);
    });
  });
});