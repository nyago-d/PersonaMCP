#!/usr/bin/env node

import { execSync } from 'child_process';
import { writeFileSync, existsSync, mkdirSync } from 'fs';
import { join } from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

console.log('🚀 Persona Injection MCP Server - Quick Start Setup\n');

// Check Node.js version
const nodeVersion = process.version;
const majorVersion = parseInt(nodeVersion.slice(1).split('.')[0]);

if (majorVersion < 18) {
  console.error('❌ Node.js 18 or higher is required. Current version:', nodeVersion);
  process.exit(1);
}

console.log('✅ Node.js version check passed:', nodeVersion);

// Build the project
console.log('\n📦 Building the project...');
try {
  execSync('npm run build', { stdio: 'inherit' });
  console.log('✅ Build completed successfully');
} catch (error) {
  console.error('❌ Build failed:', error.message);
  process.exit(1);
}

// Test the server
console.log('\n🧪 Testing the server...');
try {
  // Create a simple test to verify the server can start
  const { spawn } = await import('child_process');
  const serverProcess = spawn('node', ['dist/server.js'], {
    stdio: ['pipe', 'pipe', 'pipe']
  });
  
  let output = '';
  let hasStarted = false;
  
  serverProcess.stdout.on('data', (data) => {
    output += data.toString();
    if (output.includes('Persona Injection MCP Server initialized successfully')) {
      hasStarted = true;
      serverProcess.kill();
    }
  });
  
  serverProcess.stderr.on('data', (data) => {
    output += data.toString();
  });
  
  // Wait for server to start or timeout
  await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      serverProcess.kill();
      reject(new Error('Server startup timeout'));
    }, 5000);
    
    serverProcess.on('exit', () => {
      clearTimeout(timeout);
      if (hasStarted) {
        resolve();
      } else {
        reject(new Error('Server failed to start properly'));
      }
    });
  });
  
  console.log('✅ Server test passed - Server starts successfully');
} catch (error) {
  console.error('❌ Server test failed:', error.message);
  console.log('⚠️  This is not critical - the server may still work with MCP clients');
}

// Generate MCP configuration
console.log('\n⚙️  Generating MCP configuration...');

const mcpConfig = {
  mcpServers: {
    "persona-injection": {
      command: "persona-injection-mcp",
      args: [],
      env: {
        NODE_ENV: "production",
        LOG_LEVEL: "info"
      },
      disabled: false,
      autoApprove: [
        "list_personas",
        "get_persona_details",
        "suggest_personas"
      ]
    }
  }
};

// Create config directory if it doesn't exist
const configDir = join(process.cwd(), 'config');
if (!existsSync(configDir)) {
  mkdirSync(configDir, { recursive: true });
}

const configPath = join(configDir, 'mcp-config.json');
writeFileSync(configPath, JSON.stringify(mcpConfig, null, 2));
console.log('✅ MCP configuration generated:', configPath);

// Install globally (optional)
console.log('\n🌍 Installing globally...');
try {
  execSync('npm install -g .', { stdio: 'inherit' });
  console.log('✅ Global installation completed');
} catch (error) {
  console.warn('⚠️  Global installation failed (this is optional):', error.message);
  console.log('You can still use the server with: node dist/server.js');
}

// Final instructions
console.log('\n🎉 Setup completed successfully!\n');
console.log('📋 Next steps:');
console.log('1. Copy the MCP configuration to your AI client:');
console.log('   - Kiro: ~/.kiro/settings/mcp.json');
console.log('   - Claude Desktop: ~/Library/Application Support/Claude/claude_desktop_config.json');
console.log('   - Or use the generated config/mcp-config.json');
console.log('');
console.log('2. Test the integration:');
console.log('   persona-injection-mcp --version');
console.log('');
console.log('3. Start using personas in your AI conversations!');
console.log('   Try: "List available personas" or "Apply the scientist persona"');
console.log('');
console.log('📚 For more information:');
console.log('   - README.md - Complete documentation');
console.log('   - EXAMPLES.md - Usage examples');
console.log('   - MCP_INTEGRATION.md - Integration guide');
console.log('');
console.log('🆘 Need help? Check the troubleshooting section in README.md');
console.log('   or open an issue at: https://github.com/your-org/persona-injection-mcp/issues');