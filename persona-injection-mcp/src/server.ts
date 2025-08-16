#!/usr/bin/env node

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ErrorCode,
  ListToolsRequestSchema,
  McpError,
} from '@modelcontextprotocol/sdk/types.js';

import { BasicPersonaTools, AdvancedPersonaTools } from './tools.js';
import { PersonaManager } from './persona-manager.js';
import { ContextEngine } from './context-engine.js';
import { FileSystemPersonaStore } from './storage.js';
import { SessionManager } from './session-manager.js';
import { 
  ListPersonasParams,
  GetPersonaDetailsParams,
  ApplyPersonaParams,
  SuggestPersonasParams,
  ComparePersonasParams,
  CreateCustomPersonaParams,
  PersonaNotFoundError,
  InvalidPersonaDefinitionError
} from './types.js';

/**
 * Persona Injection MCP Server
 * 
 * This server provides tools for injecting personas into AI conversations
 * to enable more creative and specialized thinking patterns.
 */
class PersonaInjectionServer {
  private server: Server;
  private basicTools!: BasicPersonaTools;
  private advancedTools!: AdvancedPersonaTools;
  private personaManager!: PersonaManager;
  private contextEngine!: ContextEngine;
  private sessionManager!: SessionManager;

  constructor() {
    this.server = new Server(
      {
        name: 'persona-injection-mcp',
        version: '1.0.0',
      },
      {
        capabilities: {
          tools: {},
        },
      }
    );

    // Initialize components
    this.initializeComponents();
    this.setupToolHandlers();
    this.setupErrorHandling();
  }

  /**
   * Initialize all server components
   */
  private async initializeComponents(): Promise<void> {
    try {
      // Initialize storage
      const store = new FileSystemPersonaStore();
      
      // Initialize core components
      this.personaManager = new PersonaManager(store);
      this.contextEngine = new ContextEngine();
      this.sessionManager = new SessionManager();
      
      // Initialize tool classes
      this.basicTools = new BasicPersonaTools(this.personaManager, this.contextEngine);
      this.advancedTools = new AdvancedPersonaTools(this.personaManager, this.contextEngine);
      
      console.error('Persona Injection MCP Server initialized successfully');
    } catch (error) {
      console.error('Failed to initialize server components:', error);
      throw error;
    }
  }

  /**
   * Setup tool handlers for MCP protocol
   */
  private setupToolHandlers(): void {
    // List available tools
    this.server.setRequestHandler(ListToolsRequestSchema, async () => {
      return {
        tools: [
          // Basic persona tools
          {
            name: 'list_personas',
            description: '利用可能なペルソナの一覧を取得します。ドメインでフィルタリング可能です。',
            inputSchema: {
              type: 'object',
              properties: {
                domain: {
                  type: 'string',
                  description: 'フィルタリングするドメイン（オプション）'
                }
              }
            }
          },
          {
            name: 'get_persona_details',
            description: '特定のペルソナの詳細情報を取得します。',
            inputSchema: {
              type: 'object',
              properties: {
                persona_id: {
                  type: 'string',
                  description: '取得するペルソナのID'
                }
              },
              required: ['persona_id']
            }
          },
          {
            name: 'apply_persona',
            description: '指定されたペルソナを現在のコンテキストに適用します。',
            inputSchema: {
              type: 'object',
              properties: {
                persona_id: {
                  type: 'string',
                  description: '適用するペルソナのID'
                },
                context: {
                  type: 'string',
                  description: '適用するコンテキスト（オプション）'
                },
                session_id: {
                  type: 'string',
                  description: 'セッションID（オプション、未指定の場合はデフォルトセッション）'
                }
              },
              required: ['persona_id']
            }
          },
          // Advanced persona tools
          {
            name: 'suggest_personas',
            description: '問題の説明に基づいて適切なペルソナを提案します。',
            inputSchema: {
              type: 'object',
              properties: {
                problem_description: {
                  type: 'string',
                  description: '解決したい問題の説明'
                },
                preferred_domain: {
                  type: 'string',
                  description: '優先するドメイン（オプション）'
                },
                max_suggestions: {
                  type: 'number',
                  description: '最大提案数（デフォルト: 5）'
                }
              },
              required: ['problem_description']
            }
          },
          {
            name: 'compare_personas',
            description: '複数のペルソナの視点を比較し、異なるアプローチを分析します。',
            inputSchema: {
              type: 'object',
              properties: {
                persona_ids: {
                  type: 'array',
                  items: { type: 'string' },
                  description: '比較するペルソナのIDリスト'
                },
                question: {
                  type: 'string',
                  description: '比較する質問やシナリオ'
                }
              },
              required: ['persona_ids', 'question']
            }
          },
          {
            name: 'create_custom_persona',
            description: 'カスタムペルソナを作成し、検証します。',
            inputSchema: {
              type: 'object',
              properties: {
                persona_definition: {
                  type: 'object',
                  properties: {
                    name: { type: 'string', description: 'ペルソナの名前' },
                    domain: { type: 'string', description: 'ペルソナのドメイン' },
                    description: { type: 'string', description: 'ペルソナの説明' },
                    cognitive_patterns: {
                      type: 'object',
                      description: '認知パターンのマップ'
                    },
                    biases: {
                      type: 'array',
                      items: { type: 'string' },
                      description: '認知バイアスのリスト'
                    },
                    expertise_areas: {
                      type: 'array',
                      items: { type: 'string' },
                      description: '専門領域のリスト'
                    },
                    thinking_prompts: {
                      type: 'object',
                      properties: {
                        prefix: { type: 'string', description: 'プレフィックスプロンプト' },
                        suffix: { type: 'string', description: 'サフィックスプロンプト' }
                      },
                      required: ['prefix', 'suffix']
                    }
                  },
                  required: ['name', 'domain', 'description', 'cognitive_patterns', 'biases', 'expertise_areas', 'thinking_prompts']
                }
              },
              required: ['persona_definition']
            }
          },
          // Session management tools
          {
            name: 'get_session_info',
            description: 'セッション情報と現在のアクティブペルソナを取得します。',
            inputSchema: {
              type: 'object',
              properties: {
                session_id: {
                  type: 'string',
                  description: 'セッションID（オプション、未指定の場合はデフォルトセッション）'
                }
              }
            }
          },
          {
            name: 'switch_persona',
            description: 'セッション内でペルソナを切り替えます。',
            inputSchema: {
              type: 'object',
              properties: {
                persona_id: {
                  type: 'string',
                  description: '切り替え先のペルソナID'
                },
                session_id: {
                  type: 'string',
                  description: 'セッションID（オプション）'
                },
                reason: {
                  type: 'string',
                  description: '切り替えの理由（オプション）'
                },
                context: {
                  type: 'string',
                  description: '切り替え時のコンテキスト（オプション）'
                }
              },
              required: ['persona_id']
            }
          },
          {
            name: 'clear_persona',
            description: 'セッションからアクティブペルソナを削除します。',
            inputSchema: {
              type: 'object',
              properties: {
                session_id: {
                  type: 'string',
                  description: 'セッションID（オプション）'
                },
                reason: {
                  type: 'string',
                  description: '削除の理由（オプション）'
                }
              }
            }
          },
          {
            name: 'get_persona_history',
            description: 'セッションのペルソナ切り替え履歴を取得します。',
            inputSchema: {
              type: 'object',
              properties: {
                session_id: {
                  type: 'string',
                  description: 'セッションID（オプション）'
                },
                limit: {
                  type: 'number',
                  description: '取得する履歴の最大数（デフォルト: 10）'
                }
              }
            }
          }
        ]
      };
    });

    // Handle tool calls
    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      const { name, arguments: args } = request.params;

      try {
        switch (name) {
          case 'list_personas':
            return await this.handleListPersonas((args || {}) as ListPersonasParams);
          
          case 'get_persona_details':
            return await this.handleGetPersonaDetails(args as unknown as GetPersonaDetailsParams);
          
          case 'apply_persona':
            return await this.handleApplyPersona(args as unknown as ApplyPersonaParams);
          
          case 'suggest_personas':
            return await this.handleSuggestPersonas(args as unknown as SuggestPersonasParams);
          
          case 'compare_personas':
            return await this.handleComparePersonas(args as unknown as ComparePersonasParams);
          
          case 'create_custom_persona':
            return await this.handleCreateCustomPersona(args as unknown as CreateCustomPersonaParams);
          
          case 'get_session_info':
            return await this.handleGetSessionInfo(args as any);
          
          case 'switch_persona':
            return await this.handleSwitchPersona(args as any);
          
          case 'clear_persona':
            return await this.handleClearPersona(args as any);
          
          case 'get_persona_history':
            return await this.handleGetPersonaHistory(args as any);
          
          default:
            throw new McpError(
              ErrorCode.MethodNotFound,
              `Unknown tool: ${name}`
            );
        }
      } catch (error) {
        if (error instanceof McpError) {
          throw error;
        }
        
        if (error instanceof PersonaNotFoundError) {
          throw new McpError(ErrorCode.InvalidRequest, error.message);
        }
        
        if (error instanceof InvalidPersonaDefinitionError) {
          throw new McpError(ErrorCode.InvalidRequest, error.message);
        }
        
        console.error(`Error handling tool ${name}:`, error);
        throw new McpError(
          ErrorCode.InternalError,
          `Internal error: ${error instanceof Error ? error.message : String(error)}`
        );
      }
    });
  }

  /**
   * Handle list_personas tool call
   */
  private async handleListPersonas(args: ListPersonasParams) {
    const result = await this.basicTools.listPersonas(args);
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(result, null, 2)
        }
      ]
    };
  }

  /**
   * Handle get_persona_details tool call
   */
  private async handleGetPersonaDetails(args: GetPersonaDetailsParams) {
    const result = await this.basicTools.getPersonaDetails(args);
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(result, null, 2)
        }
      ]
    };
  }

  /**
   * Handle apply_persona tool call
   */
  private async handleApplyPersona(args: ApplyPersonaParams & { session_id?: string }) {
    const result = await this.basicTools.applyPersona(args);
    
    // Also apply to session if session_id is provided
    const sessionId = args.session_id || 'default';
    const persona = await this.personaManager.getPersona(args.persona_id);
    
    const personaSwitch = this.sessionManager.applyPersonaToSession(
      sessionId,
      persona,
      result.applied_context,
      'apply_persona tool call'
    );

    // Add session information to the result
    const enhancedResult = {
      ...result,
      session_info: {
        session_id: sessionId,
        persona_switch: personaSwitch,
        switch_summary: this.sessionManager.generateSwitchSummary(sessionId, personaSwitch)
      }
    };

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(enhancedResult, null, 2)
        }
      ]
    };
  }

  /**
   * Handle suggest_personas tool call
   */
  private async handleSuggestPersonas(args: SuggestPersonasParams) {
    const result = await this.advancedTools.suggestPersonas(args);
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(result, null, 2)
        }
      ]
    };
  }

  /**
   * Handle compare_personas tool call
   */
  private async handleComparePersonas(args: ComparePersonasParams) {
    const result = await this.advancedTools.comparePersonas(args);
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(result, null, 2)
        }
      ]
    };
  }

  /**
   * Handle create_custom_persona tool call
   */
  private async handleCreateCustomPersona(args: CreateCustomPersonaParams) {
    const result = await this.advancedTools.createCustomPersona(args);
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(result, null, 2)
        }
      ]
    };
  }

  /**
   * Handle get_session_info tool call
   */
  private async handleGetSessionInfo(args: { session_id?: string }) {
    const sessionId = args.session_id || 'default';
    const session = this.sessionManager.getOrCreateSession(sessionId);
    const stats = this.sessionManager.getSessionStats(sessionId);

    const result = {
      session_id: session.id,
      active_persona: session.activePersona ? {
        id: session.activePersona.id,
        name: session.activePersona.name,
        domain: session.activePersona.domain
      } : null,
      session_stats: stats,
      created_at: session.createdAt,
      last_activity: session.lastActivity
    };

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(result, null, 2)
        }
      ]
    };
  }

  /**
   * Handle switch_persona tool call
   */
  private async handleSwitchPersona(args: { 
    persona_id: string; 
    session_id?: string; 
    reason?: string; 
    context?: string 
  }) {
    const sessionId = args.session_id || 'default';
    const persona = await this.personaManager.getPersona(args.persona_id);
    
    // Apply persona context
    const personaContext = this.contextEngine.applyPersonaContext(persona, args.context);
    
    // Apply to session
    const personaSwitch = this.sessionManager.applyPersonaToSession(
      sessionId,
      persona,
      personaContext,
      args.reason
    );

    // Generate switch summary
    const switchSummary = this.sessionManager.generateSwitchSummary(sessionId, personaSwitch);

    const result = {
      session_id: sessionId,
      persona_switch: personaSwitch,
      switch_summary: switchSummary,
      applied_context: personaContext
    };

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(result, null, 2)
        }
      ]
    };
  }

  /**
   * Handle clear_persona tool call
   */
  private async handleClearPersona(args: { session_id?: string; reason?: string }) {
    const sessionId = args.session_id || 'default';
    const personaSwitch = this.sessionManager.clearPersonaFromSession(sessionId, args.reason);

    if (!personaSwitch) {
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify({
              session_id: sessionId,
              message: 'アクティブなペルソナがありません'
            }, null, 2)
          }
        ]
      };
    }

    const switchSummary = this.sessionManager.generateSwitchSummary(sessionId, personaSwitch);

    const result = {
      session_id: sessionId,
      persona_switch: personaSwitch,
      switch_summary: switchSummary,
      message: 'ペルソナが削除されました'
    };

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(result, null, 2)
        }
      ]
    };
  }

  /**
   * Handle get_persona_history tool call
   */
  private async handleGetPersonaHistory(args: { session_id?: string; limit?: number }) {
    const sessionId = args.session_id || 'default';
    const limit = args.limit || 10;
    
    const history = this.sessionManager.getPersonaSwitchHistory(sessionId, limit);
    const session = this.sessionManager.getSession(sessionId);

    const result = {
      session_id: sessionId,
      history,
      total_switches: session?.switchHistory.length || 0,
      session_exists: !!session
    };

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(result, null, 2)
        }
      ]
    };
  }

  /**
   * Setup error handling
   */
  private setupErrorHandling(): void {
    this.server.onerror = (error) => {
      console.error('[MCP Error]', error);
    };

    process.on('SIGINT', async () => {
      console.error('Shutting down Persona Injection MCP Server...');
      this.sessionManager.destroy();
      await this.server.close();
      process.exit(0);
    });
  }

  /**
   * Start the server
   */
  async start(): Promise<void> {
    const transport = new StdioServerTransport();
    await this.server.connect(transport);
    console.error('Persona Injection MCP Server running on stdio');
  }
}

// Start the server if this file is run directly
// Only run if not in test environment
if (process.env.NODE_ENV !== 'test' && process.argv[1] && process.argv[1].endsWith('server.js')) {
  const server = new PersonaInjectionServer();
  server.start().catch((error) => {
    console.error('Failed to start server:', error);
    process.exit(1);
  });
}

export { PersonaInjectionServer };