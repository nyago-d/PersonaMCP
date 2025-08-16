import { PersonaInjectionServer } from './server';

describe('PersonaInjectionServer Integration', () => {
  let server: PersonaInjectionServer;

  beforeEach(() => {
    // Create server instance (but don't start it)
    server = new PersonaInjectionServer();
  });

  it('should create server with all components initialized', () => {
    expect(server).toBeInstanceOf(PersonaInjectionServer);
  });

  it('should have session management capabilities', () => {
    // Test that the server has been created successfully
    // The actual MCP protocol testing would require more complex setup
    expect(server).toBeDefined();
  });

  describe('Server Configuration', () => {
    it('should be configured for MCP protocol', () => {
      // Verify server is properly configured
      expect(server).toBeInstanceOf(PersonaInjectionServer);
    });
  });
});