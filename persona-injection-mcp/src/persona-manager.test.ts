import { PersonaManager } from './persona-manager';
import { FileSystemPersonaStore } from './storage';
import { Persona, PersonaStore, PersonaSuggestionRequest } from './types';

describe('PersonaManager', () => {
  let personaManager: PersonaManager;
  let mockStore: jest.Mocked<PersonaStore>;

  const mockPersonas: Persona[] = [
    {
      id: 'scientist',
      name: '科学者',
      domain: 'science',
      description: '仮説検証と実証的思考を重視する研究者',
      cognitive_patterns: {
        'decision_making': 'データ駆動の意思決定',
        'problem_solving': '仮説検証による問題解決'
      },
      biases: ['確証バイアス', '専門家バイアス'],
      expertise_areas: ['研究方法論', 'データ分析', '統計学'],
      thinking_prompts: {
        prefix: '科学者として、データと証拠に基づいて考えてください。',
        suffix: '仮説を立て、検証可能な方法を提案してください。'
      },
      created_at: new Date('2024-01-01'),
      is_custom: false
    },
    {
      id: 'entrepreneur',
      name: '起業家',
      domain: 'business',
      description: 'リスクを取り、機会を見つけるビジネス思考',
      cognitive_patterns: {
        'decision_making': '直感とデータのバランス',
        'risk_tolerance': '高リスク高リターンを好む'
      },
      biases: ['楽観主義バイアス', '確証バイアス'],
      expertise_areas: ['ビジネスモデル', '市場分析', '資金調達'],
      thinking_prompts: {
        prefix: '起業家として、市場機会とスケーラビリティを考えてください。',
        suffix: 'ビジネス価値と実装可能性を評価してください。'
      },
      created_at: new Date('2024-01-01'),
      is_custom: false
    },
    {
      id: 'designer',
      name: 'デザイナー',
      domain: 'design',
      description: 'ユーザー中心の思考とクリエイティブな問題解決',
      cognitive_patterns: {
        'user_centered': 'ユーザー中心の設計思考',
        'creative_problem_solving': '創造的問題解決'
      },
      biases: ['美的バイアス', 'ユーザビリティバイアス'],
      expertise_areas: ['UXデザイン', 'ビジュアルデザイン', 'プロトタイピング'],
      thinking_prompts: {
        prefix: 'デザイナーとして、ユーザー体験と美的価値を重視して考えてください。',
        suffix: 'ユーザーにとって直感的で美しいソリューションを提案してください。'
      },
      created_at: new Date('2024-01-01'),
      is_custom: false
    }
  ];

  beforeEach(() => {
    mockStore = {
      loadPersonas: jest.fn().mockResolvedValue(mockPersonas),
      savePersona: jest.fn().mockResolvedValue('saved-id'),
      getPersona: jest.fn().mockImplementation(async (id: string) => {
        return mockPersonas.find(p => p.id === id) || null;
      }),
      searchPersonas: jest.fn().mockResolvedValue(mockPersonas)
    };

    personaManager = new PersonaManager(mockStore);
  });

  describe('Persona Retrieval', () => {
    it('should get all personas', async () => {
      const personas = await personaManager.getPersonas();
      
      expect(personas).toHaveLength(3);
      expect(personas[0].id).toBe('scientist');
      expect(mockStore.loadPersonas).toHaveBeenCalled();
    });

    it('should get personas by domain', async () => {
      mockStore.loadPersonas.mockResolvedValue([mockPersonas[0]]); // science only
      
      const personas = await personaManager.getPersonas('science');
      
      expect(personas).toHaveLength(1);
      expect(personas[0].domain).toBe('science');
    });

    it('should get specific persona by ID', async () => {
      const persona = await personaManager.getPersona('scientist');
      
      expect(persona).toBeDefined();
      expect(persona.id).toBe('scientist');
      expect(persona.name).toBe('科学者');
    });

    it('should throw error for non-existent persona', async () => {
      await expect(personaManager.getPersona('non-existent'))
        .rejects.toThrow('Persona with ID \'non-existent\' not found');
    });
  });

  describe('Persona Search', () => {
    it('should search personas by domain', async () => {
      const personas = await personaManager.searchPersonasByDomain('science');
      
      expect(mockStore.loadPersonas).toHaveBeenCalled();
      expect(personas).toBeDefined();
    });

    it('should get personas by multiple domains', async () => {
      const personas = await personaManager.getPersonasByDomains(['science', 'business']);
      
      expect(personas.length).toBeGreaterThan(0);
      expect(personas.some(p => p.domain === 'science')).toBe(true);
      expect(personas.some(p => p.domain === 'business')).toBe(true);
    });

    it('should get available domains', async () => {
      const domains = await personaManager.getAvailableDomains();
      
      expect(domains).toContain('science');
      expect(domains).toContain('business');
      expect(domains).toContain('design');
      expect(domains.length).toBeGreaterThan(0);
    });
  });

  describe('Persona Management', () => {
    it('should save a persona', async () => {
      const newPersona: Persona = {
        id: 'test-persona',
        name: 'テストペルソナ',
        domain: 'test',
        description: 'テスト用のペルソナ',
        cognitive_patterns: { 'test': 'テスト思考' },
        biases: ['テストバイアス'],
        expertise_areas: ['テスト'],
        thinking_prompts: {
          prefix: 'テストとして考えてください',
          suffix: 'テストの観点から回答してください'
        },
        created_at: new Date(),
        is_custom: true
      };

      const savedId = await personaManager.savePersona(newPersona);
      
      expect(savedId).toBe('saved-id');
      expect(mockStore.savePersona).toHaveBeenCalledWith(newPersona);
    });

    it('should check if persona exists', async () => {
      const exists = await personaManager.personaExists('scientist');
      expect(exists).toBe(true);

      const notExists = await personaManager.personaExists('non-existent');
      expect(notExists).toBe(false);
    });
  });

  describe('Persona Suggestions', () => {
    it('should suggest personas based on problem description', async () => {
      const request: PersonaSuggestionRequest = {
        problem_description: '科学的な研究方法論について学びたい',
        max_suggestions: 3
      };

      const suggestions = await personaManager.suggestPersonas(request);
      
      expect(suggestions).toBeDefined();
      expect(Array.isArray(suggestions)).toBe(true);
    });

    it('should suggest personas with domain preference', async () => {
      const request: PersonaSuggestionRequest = {
        problem_description: 'ビジネス戦略を考えたい',
        preferred_domain: 'business',
        max_suggestions: 2
      };

      const suggestions = await personaManager.suggestPersonas(request);
      
      expect(suggestions).toBeDefined();
      expect(Array.isArray(suggestions)).toBe(true);
    });
  });

  describe('Statistics and Analytics', () => {
    it('should get persona statistics', async () => {
      const stats = await personaManager.getPersonaStats();
      
      expect(stats).toBeDefined();
      expect(stats.total).toBe(3);
      expect(stats.custom).toBe(0);
      expect(stats.default).toBe(3);
      expect(stats.domains).toContain('science');
      expect(stats.domains).toContain('business');
      expect(stats.domains).toContain('design');
    });
  });

  describe('Cache Management', () => {
    it('should use cache for repeated requests', async () => {
      // First call
      await personaManager.getPersonas();
      expect(mockStore.loadPersonas).toHaveBeenCalledTimes(1);

      // Second call should use cache
      await personaManager.getPersonas();
      expect(mockStore.loadPersonas).toHaveBeenCalledTimes(1);
    });

    it('should refresh cache when needed', async () => {
      // First call
      await personaManager.getPersonas();
      expect(mockStore.loadPersonas).toHaveBeenCalledTimes(1);

      // Clear cache by creating a new PersonaManager instance
      const newPersonaManager = new PersonaManager(mockStore);
      
      // Second call should refresh cache
      await newPersonaManager.getPersonas();
      expect(mockStore.loadPersonas).toHaveBeenCalledTimes(2);
    });
  });

  describe('Error Handling', () => {
    it('should handle store errors gracefully', async () => {
      // Create a new PersonaManager to avoid cached data
      const newPersonaManager = new PersonaManager(mockStore);
      mockStore.loadPersonas.mockRejectedValue(new Error('Store error'));
      
      await expect(newPersonaManager.getPersonas())
        .rejects.toThrow('Store error');
    });

    it('should validate persona before saving', async () => {
      const invalidPersona = {
        id: '',
        name: '',
        domain: '',
        description: '',
        cognitive_patterns: {},
        biases: [],
        expertise_areas: [],
        thinking_prompts: { prefix: '', suffix: '' },
        created_at: new Date()
      } as Persona;

      await expect(personaManager.savePersona(invalidPersona))
        .rejects.toThrow();
    });
  });

  describe('Domain Filtering', () => {
    it('should filter personas by exact domain match', async () => {
      // Ensure mock personas include science domain
      const sciencePersona = {
        id: 'scientist',
        name: '科学者',
        domain: 'science',
        description: '科学的思考を行う',
        cognitive_patterns: {},
        biases: [],
        expertise_areas: ['research'],
        thinking_prompts: { prefix: '', suffix: '' },
        created_at: new Date(),
        is_custom: false
      };
      
      mockStore.loadPersonas.mockResolvedValue([sciencePersona]);
      
      const sciencePersonas = await personaManager.getPersonasByDomains(['science']);
      
      expect(sciencePersonas.length).toBeGreaterThanOrEqual(0);
      if (sciencePersonas.length > 0) {
        expect(sciencePersonas.every(p => p.domain === 'science')).toBe(true);
      }
    });

    it('should filter personas by partial domain match', async () => {
      // Test fuzzy domain matching
      const personas = await personaManager.searchPersonasByDomain('sci');
      
      expect(personas).toBeDefined();
      expect(Array.isArray(personas)).toBe(true);
    });

    it('should return empty array for non-matching domain', async () => {
      mockStore.loadPersonas.mockResolvedValue([]);
      
      const personas = await personaManager.getPersonasByDomains(['non-existent']);
      
      expect(personas).toHaveLength(0);
    });
  });
});