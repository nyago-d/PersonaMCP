import { SessionManager } from './session-manager';
import { Persona, PersonaContext } from './types';

describe('SessionManager', () => {
  let sessionManager: SessionManager;
  
  const mockPersona: Persona = {
    id: 'test-persona',
    name: 'テストペルソナ',
    domain: 'test',
    description: 'テスト用のペルソナ',
    cognitive_patterns: {
      'decision_making': 'テスト思考'
    },
    biases: ['テストバイアス'],
    expertise_areas: ['テスト領域'],
    thinking_prompts: {
      prefix: 'テストとして考えてください',
      suffix: 'テストの観点から回答してください'
    },
    created_at: new Date(),
    is_custom: false
  };

  const mockContext: PersonaContext = {
    persona: mockPersona,
    applied_at: new Date(),
    context_injection: 'テストコンテキスト',
    problem_domain: 'test'
  };

  beforeEach(() => {
    sessionManager = new SessionManager();
  });

  afterEach(() => {
    sessionManager.destroy();
  });

  describe('Session Creation and Management', () => {
    it('should create a new session', () => {
      const session = sessionManager.createSession('test-session');
      
      expect(session.id).toBe('test-session');
      expect(session.activePersona).toBeUndefined();
      expect(session.switchHistory).toHaveLength(0);
      expect(session.createdAt).toBeInstanceOf(Date);
    });

    it('should generate unique session IDs when not provided', () => {
      const session1 = sessionManager.createSession();
      const session2 = sessionManager.createSession();
      
      expect(session1.id).not.toBe(session2.id);
      expect(session1.id).toMatch(/^session_/);
      expect(session2.id).toMatch(/^session_/);
    });

    it('should get or create session', () => {
      const session1 = sessionManager.getOrCreateSession('test-session');
      const session2 = sessionManager.getOrCreateSession('test-session');
      
      expect(session1.id).toBe(session2.id);
      expect(session1).toBe(session2);
    });

    it('should return undefined for non-existent session', () => {
      const session = sessionManager.getSession('non-existent');
      expect(session).toBeUndefined();
    });
  });

  describe('Persona Application and Switching', () => {
    it('should apply persona to session', () => {
      const sessionId = 'test-session';
      const personaSwitch = sessionManager.applyPersonaToSession(
        sessionId,
        mockPersona,
        mockContext,
        'テスト適用'
      );

      expect(personaSwitch.toPersona).toBe(mockPersona);
      expect(personaSwitch.fromPersona).toBeUndefined();
      expect(personaSwitch.reason).toBe('テスト適用');

      const session = sessionManager.getSession(sessionId);
      expect(session?.activePersona).toBe(mockPersona);
      expect(session?.activeContext).toBe(mockContext);
      expect(session?.switchHistory).toHaveLength(1);
    });

    it('should track persona switches', () => {
      const sessionId = 'test-session';
      
      // Apply first persona
      const switch1 = sessionManager.applyPersonaToSession(
        sessionId,
        mockPersona,
        mockContext,
        '最初の適用'
      );

      // Apply second persona
      const mockPersona2: Persona = {
        ...mockPersona,
        id: 'test-persona-2',
        name: 'テストペルソナ2'
      };
      
      const switch2 = sessionManager.applyPersonaToSession(
        sessionId,
        mockPersona2,
        mockContext,
        '2番目の適用'
      );

      expect(switch1.fromPersona).toBeUndefined();
      expect(switch1.toPersona).toBe(mockPersona);

      expect(switch2.fromPersona).toBe(mockPersona);
      expect(switch2.toPersona).toBe(mockPersona2);

      const session = sessionManager.getSession(sessionId);
      expect(session?.switchHistory).toHaveLength(2);
    });

    it('should clear persona from session', () => {
      const sessionId = 'test-session';
      
      // Apply persona first
      sessionManager.applyPersonaToSession(sessionId, mockPersona, mockContext);
      
      // Clear persona
      const clearSwitch = sessionManager.clearPersonaFromSession(sessionId, 'テストクリア');
      
      expect(clearSwitch).toBeDefined();
      expect(clearSwitch!.fromPersona).toBe(mockPersona);
      expect(clearSwitch!.reason).toBe('テストクリア');

      const session = sessionManager.getSession(sessionId);
      expect(session?.activePersona).toBeUndefined();
      expect(session?.activeContext).toBeUndefined();
      expect(session?.switchHistory).toHaveLength(2);
    });

    it('should return null when clearing from session with no active persona', () => {
      const sessionId = 'test-session';
      sessionManager.createSession(sessionId);
      
      const clearSwitch = sessionManager.clearPersonaFromSession(sessionId);
      expect(clearSwitch).toBeNull();
    });
  });

  describe('Session History and Statistics', () => {
    it('should get persona switch history', () => {
      const sessionId = 'test-session';
      
      // Apply multiple personas
      sessionManager.applyPersonaToSession(sessionId, mockPersona, mockContext, '1番目');
      
      const mockPersona2 = { ...mockPersona, id: 'persona-2', name: 'ペルソナ2' };
      sessionManager.applyPersonaToSession(sessionId, mockPersona2, mockContext, '2番目');
      
      const history = sessionManager.getPersonaSwitchHistory(sessionId);
      
      expect(history).toHaveLength(2);
      expect(history[0].reason).toBe('2番目'); // Most recent first
      expect(history[1].reason).toBe('1番目');
    });

    it('should limit history results', () => {
      const sessionId = 'test-session';
      
      // Apply multiple personas
      for (let i = 0; i < 5; i++) {
        const persona = { ...mockPersona, id: `persona-${i}`, name: `ペルソナ${i}` };
        sessionManager.applyPersonaToSession(sessionId, persona, mockContext, `適用${i}`);
      }
      
      const history = sessionManager.getPersonaSwitchHistory(sessionId, 3);
      expect(history).toHaveLength(3);
    });

    it('should generate session statistics', () => {
      const sessionId = 'test-session';
      
      // Apply same persona multiple times
      sessionManager.applyPersonaToSession(sessionId, mockPersona, mockContext);
      sessionManager.applyPersonaToSession(sessionId, mockPersona, mockContext);
      
      const mockPersona2 = { ...mockPersona, id: 'persona-2', name: 'ペルソナ2' };
      sessionManager.applyPersonaToSession(sessionId, mockPersona2, mockContext);
      
      const stats = sessionManager.getSessionStats(sessionId);
      
      expect(stats).toBeDefined();
      expect(stats!.totalSwitches).toBe(3);
      expect(stats!.uniquePersonas).toBe(2);
      expect(stats!.mostUsedPersona).toBe('test-persona');
      expect(stats!.sessionDuration).toBeGreaterThanOrEqual(0);
    });

    it('should return null stats for non-existent session', () => {
      const stats = sessionManager.getSessionStats('non-existent');
      expect(stats).toBeNull();
    });
  });

  describe('Switch Summary Generation', () => {
    it('should generate switch summary for new persona', () => {
      const personaSwitch = {
        timestamp: new Date(),
        toPersona: mockPersona,
        reason: 'テスト理由'
      };
      
      const summary = sessionManager.generateSwitchSummary('test-session', personaSwitch);
      
      expect(summary).toContain('テストペルソナペルソナを適用しました');
      expect(summary).toContain('test領域の視点で考えます');
      expect(summary).toContain('理由: テスト理由');
    });

    it('should generate switch summary for persona change', () => {
      const mockPersona2 = { ...mockPersona, id: 'persona-2', name: 'ペルソナ2', domain: 'business' };
      
      const personaSwitch = {
        timestamp: new Date(),
        fromPersona: mockPersona,
        toPersona: mockPersona2,
        reason: '切り替えテスト'
      };
      
      const summary = sessionManager.generateSwitchSummary('test-session', personaSwitch);
      
      expect(summary).toContain('ペルソナをテストペルソナからペルソナ2に切り替えました');
      expect(summary).toContain('視点がtestからbusinessに変更されます');
      expect(summary).toContain('理由: 切り替えテスト');
    });
  });

  describe('Session Cleanup', () => {
    it('should track active sessions', () => {
      sessionManager.createSession('session-1');
      sessionManager.createSession('session-2');
      
      const activeSessions = sessionManager.getActiveSessions();
      expect(activeSessions).toHaveLength(2);
      
      const sessionCount = sessionManager.getSessionCount();
      expect(sessionCount).toBe(2);
    });
  });
});