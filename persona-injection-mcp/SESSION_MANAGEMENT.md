# Session Management and Persona Switching

This document describes the session management and persona switching capabilities of the Persona Injection MCP Server.

## Overview

The session management system provides:
- **Session Tracking**: Each user interaction is tracked in a session
- **Persona State Management**: Active personas are maintained per session
- **Switch History**: Complete history of persona changes with timestamps and reasons
- **Transparency**: Clear logging and summaries of all persona switches
- **Statistics**: Usage analytics and session insights

## Session Management Tools

### 1. get_session_info

Retrieves information about the current session and active persona.

```json
{
  "name": "get_session_info",
  "arguments": {
    "session_id": "optional-session-id"
  }
}
```

**Response:**
```json
{
  "session_id": "session_abc123",
  "active_persona": {
    "id": "scientist",
    "name": "科学者",
    "domain": "science"
  },
  "session_stats": {
    "total_switches": 5,
    "unique_personas": 3,
    "session_duration": 1800000,
    "most_used_persona": "scientist",
    "switch_frequency": 0.167
  },
  "created_at": "2024-01-01T10:00:00.000Z",
  "last_activity": "2024-01-01T10:30:00.000Z"
}
```

### 2. switch_persona

Switches the active persona in a session with full transparency.

```json
{
  "name": "switch_persona",
  "arguments": {
    "persona_id": "entrepreneur",
    "session_id": "optional-session-id",
    "reason": "Need business perspective",
    "context": "Analyzing market opportunity"
  }
}
```

**Response:**
```json
{
  "session_id": "session_abc123",
  "persona_switch": {
    "timestamp": "2024-01-01T10:30:00.000Z",
    "from_persona": {
      "id": "scientist",
      "name": "科学者"
    },
    "to_persona": {
      "id": "entrepreneur", 
      "name": "起業家"
    },
    "reason": "Need business perspective",
    "context": "Analyzing market opportunity"
  },
  "switch_summary": "ペルソナを科学者から起業家に切り替えました。\n視点がscienceからbusinessに変更されます。\n主な変更点: 新しい思考パターン: risk_tolerance; 変更される思考パターン: problem_solving; 新しい専門領域: ビジネスモデル設計, 市場分析, 資金調達\n理由: Need business perspective",
  "applied_context": {
    "persona": { /* full persona object */ },
    "applied_at": "2024-01-01T10:30:00.000Z",
    "context_injection": "起業家として、市場機会とスケーラビリティを考えてください。Analyzing market opportunity。ビジネス価値と実装可能性を評価してください。"
  }
}
```

### 3. clear_persona

Removes the active persona from a session.

```json
{
  "name": "clear_persona",
  "arguments": {
    "session_id": "optional-session-id",
    "reason": "Returning to neutral perspective"
  }
}
```

### 4. get_persona_history

Retrieves the persona switching history for a session.

```json
{
  "name": "get_persona_history",
  "arguments": {
    "session_id": "optional-session-id",
    "limit": 10
  }
}
```

**Response:**
```json
{
  "session_id": "session_abc123",
  "history": [
    {
      "timestamp": "2024-01-01T10:30:00.000Z",
      "from_persona": {
        "id": "scientist",
        "name": "科学者"
      },
      "to_persona": {
        "id": "entrepreneur",
        "name": "起業家"
      },
      "reason": "Need business perspective",
      "context": "Analyzing market opportunity"
    }
  ],
  "total_switches": 5,
  "session_exists": true
}
```

## Session Features

### Automatic Session Creation

Sessions are automatically created when needed. If no session_id is provided, a default session is used.

### Session Timeout

Sessions automatically expire after 30 minutes of inactivity and are cleaned up every 5 minutes.

### Switch Analysis

When switching personas, the system automatically analyzes:
- **Cognitive Pattern Changes**: New vs. changed thinking patterns
- **Expertise Differences**: New areas of expertise gained
- **Bias Changes**: New cognitive biases introduced
- **Domain Shifts**: Changes in perspective domain

### Transparency Features

Every persona switch includes:
- **Detailed Logging**: All switches are logged with timestamps
- **Switch Summaries**: Human-readable explanations of changes
- **Reason Tracking**: Why each switch was made
- **Context Preservation**: What was happening when the switch occurred

### Statistics and Analytics

Session statistics provide insights into:
- **Usage Patterns**: How often personas are switched
- **Persona Preferences**: Which personas are used most
- **Session Duration**: How long sessions last
- **Switch Frequency**: Rate of persona changes

## Integration with Basic Tools

The `apply_persona` tool has been enhanced to work with session management:

```json
{
  "name": "apply_persona",
  "arguments": {
    "persona_id": "scientist",
    "context": "Research problem",
    "session_id": "my-session"
  }
}
```

This will both apply the persona and track it in the session.

## Best Practices

### Session Management
- Use meaningful session IDs for different conversations or contexts
- Provide reasons when switching personas for better transparency
- Monitor session statistics to understand usage patterns

### Persona Switching
- Switch personas when the problem domain changes
- Use the switch summary to understand what changed
- Review persona history to see the evolution of perspective

### Transparency
- Always check switch summaries to understand changes
- Use the session info to see current state
- Review history to understand the conversation flow

## Error Handling

The session management system handles:
- **Invalid Session IDs**: Creates new sessions as needed
- **Missing Personas**: Proper error messages for non-existent personas
- **Session Cleanup**: Automatic cleanup of expired sessions
- **Concurrent Access**: Thread-safe session operations

## Logging

All session activities are logged to stderr:
- Session creation and cleanup
- Persona switches with details
- Error conditions and warnings

This provides full transparency and debugging capabilities for the session management system.