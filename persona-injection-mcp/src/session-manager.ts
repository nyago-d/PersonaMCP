import { Persona, PersonaContext } from './types.js';

/**
 * Represents a user session with persona state
 */
export interface Session {
  /** Unique session identifier */
  id: string;
  
  /** Currently active persona */
  activePersona?: Persona;
  
  /** Applied persona context */
  activeContext?: PersonaContext;
  
  /** Session creation timestamp */
  createdAt: Date;
  
  /** Last activity timestamp */
  lastActivity: Date;
  
  /** Session metadata */
  metadata: Record<string, any>;
  
  /** Persona switch history */
  switchHistory: PersonaSwitch[];
}

/**
 * Represents a persona switch event
 */
export interface PersonaSwitch {
  /** Switch timestamp */
  timestamp: Date;
  
  /** Previous persona (if any) */
  fromPersona?: Persona;
  
  /** New persona */
  toPersona: Persona;
  
  /** Reason for the switch */
  reason?: string;
  
  /** Context when the switch occurred */
  context?: string;
}

/**
 * Session management for persona injection
 */
export class SessionManager {
  private sessions: Map<string, Session> = new Map();
  private readonly sessionTimeout = 30 * 60 * 1000; // 30 minutes
  private cleanupInterval: NodeJS.Timeout;

  constructor() {
    // Start cleanup interval
    this.cleanupInterval = setInterval(() => {
      this.cleanupExpiredSessions();
    }, 5 * 60 * 1000); // Check every 5 minutes
  }

  /**
   * Create a new session
   */
  createSession(sessionId?: string, metadata: Record<string, any> = {}): Session {
    const id = sessionId || this.generateSessionId();
    const now = new Date();
    
    const session: Session = {
      id,
      createdAt: now,
      lastActivity: now,
      metadata,
      switchHistory: []
    };

    this.sessions.set(id, session);
    console.log(`[SessionManager] Created session: ${id}`);
    
    return session;
  }

  /**
   * Get session by ID
   */
  getSession(sessionId: string): Session | undefined {
    const session = this.sessions.get(sessionId);
    if (session) {
      session.lastActivity = new Date();
    }
    return session;
  }

  /**
   * Get or create session
   */
  getOrCreateSession(sessionId: string, metadata: Record<string, any> = {}): Session {
    let session = this.getSession(sessionId);
    if (!session) {
      session = this.createSession(sessionId, metadata);
    }
    return session;
  }

  /**
   * Apply persona to session
   */
  applyPersonaToSession(
    sessionId: string, 
    persona: Persona, 
    context: PersonaContext,
    reason?: string
  ): PersonaSwitch {
    const session = this.getOrCreateSession(sessionId);
    const previousPersona = session.activePersona;
    
    // Create switch record
    const personaSwitch: PersonaSwitch = {
      timestamp: new Date(),
      fromPersona: previousPersona,
      toPersona: persona,
      reason,
      context: context.context_injection
    };

    // Update session
    session.activePersona = persona;
    session.activeContext = context;
    session.switchHistory.push(personaSwitch);
    session.lastActivity = new Date();

    // Log the switch
    this.logPersonaSwitch(sessionId, personaSwitch);

    return personaSwitch;
  }

  /**
   * Get active persona for session
   */
  getActivePersona(sessionId: string): Persona | undefined {
    const session = this.getSession(sessionId);
    return session?.activePersona;
  }

  /**
   * Get active context for session
   */
  getActiveContext(sessionId: string): PersonaContext | undefined {
    const session = this.getSession(sessionId);
    return session?.activeContext;
  }

  /**
   * Clear active persona from session
   */
  clearPersonaFromSession(sessionId: string, reason?: string): PersonaSwitch | null {
    const session = this.getSession(sessionId);
    if (!session || !session.activePersona) {
      return null;
    }

    const personaSwitch: PersonaSwitch = {
      timestamp: new Date(),
      fromPersona: session.activePersona,
      toPersona: null as any, // Clearing persona
      reason: reason || 'ペルソナをクリア',
      context: 'ペルソナが削除されました'
    };

    session.activePersona = undefined;
    session.activeContext = undefined;
    session.switchHistory.push(personaSwitch);
    session.lastActivity = new Date();

    console.log(`[SessionManager] Cleared persona from session ${sessionId}: ${reason || 'No reason provided'}`);

    return personaSwitch;
  }

  /**
   * Get persona switch history for session
   */
  getPersonaSwitchHistory(sessionId: string, limit?: number): PersonaSwitch[] {
    const session = this.getSession(sessionId);
    if (!session) {
      return [];
    }

    const history = [...session.switchHistory].reverse(); // Most recent first
    return limit ? history.slice(0, limit) : history;
  }

  /**
   * Get session statistics
   */
  getSessionStats(sessionId: string): {
    totalSwitches: number;
    uniquePersonas: number;
    sessionDuration: number;
    mostUsedPersona?: string;
    switchFrequency: number;
  } | null {
    const session = this.getSession(sessionId);
    if (!session) {
      return null;
    }

    const totalSwitches = session.switchHistory.length;
    const uniquePersonas = new Set(
      session.switchHistory
        .map(s => s.toPersona?.id)
        .filter(id => id)
    ).size;

    const sessionDuration = Date.now() - session.createdAt.getTime();
    
    // Find most used persona
    const personaUsage = new Map<string, number>();
    session.switchHistory.forEach(s => {
      if (s.toPersona?.id) {
        personaUsage.set(s.toPersona.id, (personaUsage.get(s.toPersona.id) || 0) + 1);
      }
    });

    let mostUsedPersona: string | undefined;
    let maxUsage = 0;
    for (const [personaId, usage] of personaUsage.entries()) {
      if (usage > maxUsage) {
        maxUsage = usage;
        mostUsedPersona = personaId;
      }
    }

    const switchFrequency = sessionDuration > 0 ? (totalSwitches / (sessionDuration / 60000)) : 0; // switches per minute

    return {
      totalSwitches,
      uniquePersonas,
      sessionDuration,
      mostUsedPersona,
      switchFrequency
    };
  }

  /**
   * Generate persona switch summary
   */
  generateSwitchSummary(sessionId: string, personaSwitch: PersonaSwitch): string {
    const parts: string[] = [];

    if (personaSwitch.fromPersona && personaSwitch.toPersona) {
      parts.push(`ペルソナを${personaSwitch.fromPersona.name}から${personaSwitch.toPersona.name}に切り替えました。`);
      parts.push(`視点が${personaSwitch.fromPersona.domain}から${personaSwitch.toPersona.domain}に変更されます。`);
      
      // Analyze differences
      const differences = this.analyzePersonaDifferences(personaSwitch.fromPersona, personaSwitch.toPersona);
      if (differences.length > 0) {
        parts.push(`主な変更点: ${differences.join('; ')}`);
      }
    } else if (personaSwitch.toPersona) {
      parts.push(`${personaSwitch.toPersona.name}ペルソナを適用しました。`);
      parts.push(`${personaSwitch.toPersona.domain}領域の視点で考えます。`);
    } else if (personaSwitch.fromPersona) {
      parts.push(`${personaSwitch.fromPersona.name}ペルソナを削除しました。`);
      parts.push('デフォルトの視点に戻ります。');
    }

    if (personaSwitch.reason) {
      parts.push(`理由: ${personaSwitch.reason}`);
    }

    return parts.join('\n');
  }

  /**
   * Analyze differences between two personas
   */
  private analyzePersonaDifferences(fromPersona: Persona, toPersona: Persona): string[] {
    const differences: string[] = [];

    // Compare cognitive patterns
    const fromPatterns = new Set(Object.keys(fromPersona.cognitive_patterns));
    const toPatterns = new Set(Object.keys(toPersona.cognitive_patterns));

    const newPatterns = [...toPatterns].filter(p => !fromPatterns.has(p));
    const changedPatterns = [...toPatterns].filter(p => 
      fromPatterns.has(p) && 
      fromPersona.cognitive_patterns[p] !== toPersona.cognitive_patterns[p]
    );

    if (newPatterns.length > 0) {
      differences.push(`新しい思考パターン: ${newPatterns.join(', ')}`);
    }

    if (changedPatterns.length > 0) {
      differences.push(`変更される思考パターン: ${changedPatterns.join(', ')}`);
    }

    // Compare expertise areas
    const fromExpertise = new Set(fromPersona.expertise_areas);
    const toExpertise = new Set(toPersona.expertise_areas);

    const newExpertise = [...toExpertise].filter(e => !fromExpertise.has(e));
    if (newExpertise.length > 0) {
      differences.push(`新しい専門領域: ${newExpertise.slice(0, 3).join(', ')}`);
    }

    // Compare biases
    const fromBiases = new Set(fromPersona.biases);
    const toBiases = new Set(toPersona.biases);

    const newBiases = [...toBiases].filter(b => !fromBiases.has(b));
    if (newBiases.length > 0) {
      differences.push(`新しいバイアス: ${newBiases.slice(0, 2).join(', ')}`);
    }

    return differences;
  }

  /**
   * Log persona switch
   */
  private logPersonaSwitch(sessionId: string, personaSwitch: PersonaSwitch): void {
    const fromName = personaSwitch.fromPersona?.name || 'なし';
    const toName = personaSwitch.toPersona?.name || 'なし';
    
    console.log(`[SessionManager] Persona switch in session ${sessionId}: ${fromName} → ${toName}`);
    
    if (personaSwitch.reason) {
      console.log(`[SessionManager] Switch reason: ${personaSwitch.reason}`);
    }
  }

  /**
   * Generate unique session ID
   */
  private generateSessionId(): string {
    const timestamp = Date.now().toString(36);
    const random = Math.random().toString(36).substring(2);
    return `session_${timestamp}_${random}`;
  }

  /**
   * Clean up expired sessions
   */
  private cleanupExpiredSessions(): void {
    const now = Date.now();
    const expiredSessions: string[] = [];

    for (const [sessionId, session] of this.sessions.entries()) {
      if (now - session.lastActivity.getTime() > this.sessionTimeout) {
        expiredSessions.push(sessionId);
      }
    }

    expiredSessions.forEach(sessionId => {
      this.sessions.delete(sessionId);
      console.error(`[SessionManager] Cleaned up expired session: ${sessionId}`);
    });

    if (expiredSessions.length > 0) {
      console.error(`[SessionManager] Cleaned up ${expiredSessions.length} expired sessions`);
    }
  }

  /**
   * Get all active sessions
   */
  getActiveSessions(): Session[] {
    return Array.from(this.sessions.values());
  }

  /**
   * Get session count
   */
  getSessionCount(): number {
    return this.sessions.size;
  }

  /**
   * Destroy session manager
   */
  destroy(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
    }
    this.sessions.clear();
  }
}