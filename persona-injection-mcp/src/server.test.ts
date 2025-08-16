import { PersonaInjectionServer } from './server';

describe('PersonaInjectionServer', () => {
  let server: PersonaInjectionServer;

  beforeEach(() => {
    server = new PersonaInjectionServer();
  });

  it('should create server instance', () => {
    expect(server).toBeInstanceOf(PersonaInjectionServer);
  });

  it('should have proper server configuration', () => {
    expect(server).toBeDefined();
  });
});