# MCP Integration Guide

This guide provides detailed instructions for integrating the Persona Injection MCP Server with various MCP-compatible clients.

## 🎯 Overview

The Persona Injection MCP Server implements the Model Context Protocol (MCP) specification, making it compatible with any MCP-compliant AI client. This document covers integration with popular clients and troubleshooting common issues.

## 🔧 Client Configurations

### Kiro IDE

Kiro provides excellent MCP support with built-in server management and tool auto-approval.

#### Configuration File Location
- **Windows**: `%USERPROFILE%\.kiro\settings\mcp.json`
- **macOS/Linux**: `~/.kiro/settings/mcp.json`
- **Workspace**: `.kiro/settings/mcp.json` (project-specific)

#### Basic Configuration
```json
{
  "mcpServers": {
    "persona-injection": {
      "command": "persona-injection-mcp",
      "args": [],
      "env": {},
      "disabled": false,
      "autoApprove": [
        "list_personas",
        "get_persona_details",
        "suggest_personas"
      ]
    }
  }
}
```

#### Advanced Configuration
```json
{
  "mcpServers": {
    "persona-injection": {
      "command": "node",
      "args": ["/path/to/persona-injection-mcp/dist/server.js"],
      "env": {
        "NODE_ENV": "production",
        "PERSONA_DATA_DIR": "/custom/personas/path",
        "LOG_LEVEL": "info"
      },
      "disabled": false,
      "autoApprove": [
        "list_personas",
        "get_persona_details",
        "suggest_personas",
        "apply_persona"
      ],
      "timeout": 30000,
      "retries": 3
    }
  }
}
```

#### Using in Kiro
1. Add the configuration to your MCP settings
2. Restart Kiro or reload MCP servers
3. Use the MCP panel to verify connection
4. Access tools via command palette or chat interface

```
# In Kiro chat
@mcp list_personas

# Or use the command palette
Ctrl+Shift+P > MCP: List Personas
```

### Claude Desktop

Claude Desktop supports MCP servers through its configuration file.

#### Configuration File Location
- **Windows**: `%APPDATA%\Claude\claude_desktop_config.json`
- **macOS**: `~/Library/Application Support/Claude/claude_desktop_config.json`
- **Linux**: `~/.config/Claude/claude_desktop_config.json`

#### Configuration
```json
{
  "mcpServers": {
    "persona-injection": {
      "command": "persona-injection-mcp",
      "args": []
    }
  }
}
```

#### With Custom Path
```json
{
  "mcpServers": {
    "persona-injection": {
      "command": "node",
      "args": ["/absolute/path/to/persona-injection-mcp/dist/server.js"]
    }
  }
}
```

### Continue.dev

Continue.dev supports MCP through its configuration system.

#### Configuration in `~/.continue/config.json`
```json
{
  "models": [...],
  "mcpServers": [
    {
      "name": "persona-injection",
      "command": "persona-injection-mcp",
      "args": []
    }
  ]
}
```

### Cursor IDE

Cursor supports MCP servers through extensions and configuration.

#### Configuration
```json
{
  "mcp.servers": {
    "persona-injection": {
      "command": "persona-injection-mcp",
      "args": [],
      "env": {}
    }
  }
}
```

### Generic MCP Client

For any MCP-compatible client, use this standard configuration:

```json
{
  "servers": {
    "persona-injection": {
      "command": "persona-injection-mcp",
      "args": [],
      "transport": "stdio",
      "env": {}
    }
  }
}
```

## 🐳 Docker Integration

### Docker Compose for MCP Clients

```yaml
version: '3.8'

services:
  persona-injection-mcp:
    image: persona-injection-mcp:latest
    container_name: persona-mcp-server
    restart: unless-stopped
    volumes:
      - ./personas:/app/personas:ro
      - ./data:/app/data
    environment:
      - NODE_ENV=production
    stdin_open: true
    tty: true

  mcp-client:
    image: your-mcp-client:latest
    depends_on:
      - persona-injection-mcp
    environment:
      - MCP_SERVER_URL=persona-injection-mcp:3000
    volumes:
      - ./client-config:/app/config
```

### Kubernetes Deployment

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: persona-injection-mcp
spec:
  replicas: 1
  selector:
    matchLabels:
      app: persona-injection-mcp
  template:
    metadata:
      labels:
        app: persona-injection-mcp
    spec:
      containers:
      - name: persona-injection-mcp
        image: persona-injection-mcp:latest
        ports:
        - containerPort: 3000
        env:
        - name: NODE_ENV
          value: "production"
        volumeMounts:
        - name: personas-volume
          mountPath: /app/personas
          readOnly: true
      volumes:
      - name: personas-volume
        configMap:
          name: personas-config
---
apiVersion: v1
kind: Service
metadata:
  name: persona-injection-mcp-service
spec:
  selector:
    app: persona-injection-mcp
  ports:
  - protocol: TCP
    port: 3000
    targetPort: 3000
```

## 🔧 Environment Configuration

### Environment Variables

| Variable | Description | Default | Example |
|----------|-------------|---------|---------|
| `NODE_ENV` | Runtime environment | `development` | `production` |
| `PERSONA_DATA_DIR` | Custom personas directory | `./personas` | `/data/personas` |
| `LOG_LEVEL` | Logging verbosity | `info` | `debug`, `warn`, `error` |
| `MCP_TRANSPORT` | Transport protocol | `stdio` | `stdio`, `http` |
| `PORT` | HTTP port (if using HTTP transport) | `3000` | `8080` |
| `MAX_PERSONAS` | Maximum custom personas | `100` | `50` |
| `CACHE_TTL` | Persona cache TTL (seconds) | `3600` | `1800` |

### Configuration File

Create a `.env` file in the project root:

```env
NODE_ENV=production
PERSONA_DATA_DIR=/custom/personas
LOG_LEVEL=info
MAX_PERSONAS=50
CACHE_TTL=1800
```

## 🔍 Verification and Testing

### Test MCP Connection

```bash
# Test if the server starts correctly
persona-injection-mcp --test

# Verify MCP protocol compliance
mcp-test-client --server persona-injection-mcp

# Check available tools
echo '{"jsonrpc": "2.0", "id": 1, "method": "tools/list", "params": {}}' | persona-injection-mcp
```

### Integration Test Script

```bash
#!/bin/bash

echo "Testing Persona Injection MCP Server Integration..."

# Test 1: Server startup
echo "1. Testing server startup..."
timeout 5s persona-injection-mcp &
SERVER_PID=$!
sleep 2
if kill -0 $SERVER_PID 2>/dev/null; then
    echo "✅ Server started successfully"
    kill $SERVER_PID
else
    echo "❌ Server failed to start"
    exit 1
fi

# Test 2: Tool availability
echo "2. Testing tool availability..."
TOOLS=$(echo '{"jsonrpc": "2.0", "id": 1, "method": "tools/list", "params": {}}' | persona-injection-mcp | jq '.result.tools | length')
if [ "$TOOLS" -gt 0 ]; then
    echo "✅ Tools available: $TOOLS"
else
    echo "❌ No tools available"
    exit 1
fi

# Test 3: Basic persona operations
echo "3. Testing basic persona operations..."
PERSONAS=$(echo '{"jsonrpc": "2.0", "id": 1, "method": "tools/call", "params": {"name": "list_personas", "arguments": {}}}' | persona-injection-mcp | jq '.result.content[0].text' | jq 'length')
if [ "$PERSONAS" -gt 0 ]; then
    echo "✅ Personas loaded: $PERSONAS"
else
    echo "❌ No personas loaded"
    exit 1
fi

echo "🎉 All tests passed!"
```

## 🚨 Troubleshooting

### Common Issues

#### 1. Server Not Starting

**Symptoms:**
- MCP client shows "Server not found" or "Connection failed"
- No response from persona-injection-mcp command

**Solutions:**
```bash
# Check if the package is installed globally
npm list -g persona-injection-mcp

# Reinstall if necessary
npm uninstall -g persona-injection-mcp
npm install -g persona-injection-mcp

# Check Node.js version (requires 18+)
node --version

# Test server directly
persona-injection-mcp --version
```

#### 2. Permission Issues

**Symptoms:**
- "EACCES" errors
- "Permission denied" messages

**Solutions:**
```bash
# Fix npm permissions (Unix/macOS)
sudo chown -R $(whoami) ~/.npm
sudo chown -R $(whoami) /usr/local/lib/node_modules

# Use npx instead of global install
npx persona-injection-mcp

# Run with explicit permissions
chmod +x /path/to/persona-injection-mcp/dist/server.js
```

#### 3. Persona Loading Issues

**Symptoms:**
- Empty persona list
- "Persona not found" errors

**Solutions:**
```bash
# Check personas directory
ls -la personas/default/

# Verify JSON syntax
find personas/ -name "*.json" -exec node -c "JSON.parse(require('fs').readFileSync('{}', 'utf8'))" \;

# Reset to default personas
rm -rf personas/custom/*
npm run build
```

#### 4. MCP Protocol Issues

**Symptoms:**
- "Invalid JSON-RPC" errors
- Tool calls failing

**Solutions:**
```bash
# Enable debug logging
LOG_LEVEL=debug persona-injection-mcp

# Test with minimal MCP client
echo '{"jsonrpc": "2.0", "id": 1, "method": "initialize", "params": {"protocolVersion": "2024-11-05", "capabilities": {}, "clientInfo": {"name": "test", "version": "1.0.0"}}}' | persona-injection-mcp

# Verify MCP SDK version
npm list @modelcontextprotocol/sdk
```

### Debug Mode

Enable comprehensive debugging:

```bash
# Set environment variables
export LOG_LEVEL=debug
export NODE_ENV=development

# Run with debug output
persona-injection-mcp 2>&1 | tee debug.log

# Analyze debug output
grep -i error debug.log
grep -i warning debug.log
```

### Health Check

Create a health check script:

```bash
#!/bin/bash
# health-check.sh

HEALTH_CHECK=$(echo '{"jsonrpc": "2.0", "id": 1, "method": "tools/call", "params": {"name": "list_personas", "arguments": {}}}' | timeout 10s persona-injection-mcp)

if echo "$HEALTH_CHECK" | jq -e '.result' > /dev/null; then
    echo "✅ Persona Injection MCP Server is healthy"
    exit 0
else
    echo "❌ Persona Injection MCP Server is unhealthy"
    echo "Response: $HEALTH_CHECK"
    exit 1
fi
```

## 📊 Monitoring and Logging

### Log Configuration

```json
{
  "logging": {
    "level": "info",
    "format": "json",
    "outputs": [
      {
        "type": "console"
      },
      {
        "type": "file",
        "filename": "/var/log/persona-injection-mcp.log",
        "maxSize": "10MB",
        "maxFiles": 5
      }
    ]
  }
}
```

### Metrics Collection

```javascript
// metrics.js
const metrics = {
  persona_applications: 0,
  tool_calls: 0,
  errors: 0,
  active_sessions: 0
};

// Export metrics for monitoring systems
setInterval(() => {
  console.log(JSON.stringify({
    timestamp: new Date().toISOString(),
    metrics: metrics
  }));
}, 60000); // Every minute
```

## 🔐 Security Considerations

### Access Control

```json
{
  "security": {
    "allowCustomPersonas": true,
    "maxPersonasPerUser": 10,
    "allowedDomains": ["business", "technical", "creative"],
    "restrictedTools": ["create_custom_persona"],
    "requireAuth": false
  }
}
```

### Network Security

```bash
# Run with restricted network access
docker run --network none persona-injection-mcp

# Use firewall rules
iptables -A INPUT -p tcp --dport 3000 -s 192.168.1.0/24 -j ACCEPT
iptables -A INPUT -p tcp --dport 3000 -j DROP
```

---

This integration guide should help you successfully deploy and configure the Persona Injection MCP Server with your preferred AI client. For additional support, please refer to the troubleshooting section or open an issue on GitHub.