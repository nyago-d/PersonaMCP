# Persona Injection MCP Server - Usage Examples

This document provides comprehensive examples of how to use the Persona Injection MCP Server in various scenarios.

## 🎯 Basic Usage Scenarios

### Scenario 1: Business Strategy Analysis

**Problem**: You need to evaluate a new product launch strategy.

```bash
# Get persona suggestions for business strategy
mcp-tool suggest_personas --problem_description "I need to develop a go-to-market strategy for a new SaaS product targeting small businesses"

# Expected suggestions: entrepreneur, investor, designer
```

**Apply Entrepreneur Persona:**
```bash
mcp-tool apply_persona --persona_id "entrepreneur" --context "Developing go-to-market strategy for small business SaaS"
```

**Result**: The AI will now think like an entrepreneur, focusing on:
- Market opportunity sizing
- Scalable customer acquisition
- Revenue model optimization
- Competitive positioning
- Risk/reward analysis

### Scenario 2: Technical Problem Solving

**Problem**: You're designing a distributed system architecture.

```bash
# Apply engineer persona for technical thinking
mcp-tool apply_persona --persona_id "engineer" --context "Designing a microservices architecture for high-traffic e-commerce platform"
```

**Follow up with comparison:**
```bash
mcp-tool compare_personas \
  --persona_ids "engineer,scientist,entrepreneur" \
  --question "What are the key considerations for designing a scalable microservices architecture?"
```

**Expected Differences:**
- **Engineer**: Focus on system reliability, performance, maintainability
- **Scientist**: Emphasis on measurable metrics, hypothesis testing, data-driven decisions
- **Entrepreneur**: Consider cost, time-to-market, business impact

### Scenario 3: Creative Problem Solving

**Problem**: You need innovative solutions for urban transportation.

```bash
# Apply artist persona for creative thinking
mcp-tool apply_persona --persona_id "artist" --context "Reimagining urban transportation for the future"
```

**Then compare with other perspectives:**
```bash
mcp-tool compare_personas \
  --persona_ids "artist,engineer,philosopher" \
  --question "How can we revolutionize urban transportation?"
```

## 🔄 Persona Switching During Conversations

### Example: Product Development Process

**Phase 1: Ideation (Artist)**
```bash
mcp-tool apply_persona --persona_id "artist" --context "Brainstorming innovative mobile app concepts"
```
*AI generates creative, boundary-pushing ideas*

**Phase 2: Feasibility Analysis (Engineer)**
```bash
mcp-tool apply_persona --persona_id "engineer" --context "Evaluating technical feasibility of mobile app concepts"
```
*AI analyzes technical constraints, implementation complexity*

**Phase 3: Business Validation (Entrepreneur)**
```bash
mcp-tool apply_persona --persona_id "entrepreneur" --context "Assessing market potential and business viability"
```
*AI evaluates market opportunity, monetization strategies*

**Phase 4: User Experience (Designer)**
```bash
mcp-tool apply_persona --persona_id "designer" --context "Optimizing user experience and interface design"
```
*AI focuses on user needs, usability, accessibility*

## 🎭 Custom Persona Examples

### Example 1: Sustainability Expert

```bash
mcp-tool create_custom_persona --persona_definition '{
  "name": "Sustainability Expert",
  "domain": "environment",
  "description": "Focuses on environmental impact and sustainable solutions with long-term thinking",
  "cognitive_patterns": {
    "decision_making": "Triple bottom line: people, planet, profit",
    "risk_tolerance": "Conservative on environmental risks, progressive on solutions",
    "time_horizon": "Multi-generational perspective (50-100 years)",
    "problem_solving": "Systems thinking with circular economy principles"
  },
  "biases": [
    "Environmental priority bias",
    "Long-term thinking preference",
    "Precautionary principle application"
  ],
  "expertise_areas": [
    "Climate science",
    "Renewable energy systems",
    "Circular economy",
    "Environmental policy",
    "Sustainable business models"
  ],
  "thinking_prompts": {
    "prefix": "As a sustainability expert, consider the long-term environmental impact and sustainable alternatives. Think about the full lifecycle and circular economy principles...",
    "suffix": "Always consider: What are the environmental implications? How can this be made more sustainable? What would this look like in 50 years?"
  }
}'
```

### Example 2: Behavioral Economist

```bash
mcp-tool create_custom_persona --persona_definition '{
  "name": "Behavioral Economist",
  "domain": "psychology-economics",
  "description": "Combines economic theory with psychological insights about human decision-making",
  "cognitive_patterns": {
    "decision_making": "Evidence-based with awareness of cognitive biases",
    "risk_tolerance": "Calculated risks based on behavioral data",
    "time_horizon": "Both immediate behavioral responses and long-term patterns",
    "problem_solving": "Experimental approach with A/B testing mindset"
  },
  "biases": [
    "Awareness of confirmation bias",
    "Loss aversion consideration",
    "Anchoring effect recognition"
  ],
  "expertise_areas": [
    "Cognitive biases",
    "Decision theory",
    "Market psychology",
    "Nudge theory",
    "Experimental economics"
  ],
  "thinking_prompts": {
    "prefix": "As a behavioral economist, analyze the psychological factors influencing decisions. Consider cognitive biases, incentive structures, and behavioral patterns...",
    "suffix": "Ask: What biases might affect this decision? How do incentives align? What would behavioral data suggest?"
  }
}'
```

## 🔍 Domain-Specific Applications

### Healthcare Innovation

```bash
# Apply doctor persona for medical perspective
mcp-tool apply_persona --persona_id "doctor" --context "Developing a telemedicine platform for rural communities"

# Compare with other relevant personas
mcp-tool compare_personas \
  --persona_ids "doctor,engineer,entrepreneur" \
  --question "What are the key challenges in implementing telemedicine for rural areas?"
```

### Educational Technology

```bash
# Apply educator persona
mcp-tool apply_persona --persona_id "educator" --context "Designing an adaptive learning platform for K-12 students"

# Get additional perspectives
mcp-tool compare_personas \
  --persona_ids "educator,designer,scientist" \
  --question "How can we make online learning more engaging and effective for children?"
```

### Financial Services

```bash
# Apply investor persona
mcp-tool apply_persona --persona_id "investor" --context "Evaluating fintech startup investment opportunities"

# Compare with lawyer for regulatory perspective
mcp-tool compare_personas \
  --persona_ids "investor,lawyer,entrepreneur" \
  --question "What are the key risks and opportunities in fintech investments?"
```

## 🎨 Creative Applications

### Content Creation

**Scenario**: Writing a technical blog post about AI ethics

```bash
# Start with philosopher for ethical framework
mcp-tool apply_persona --persona_id "philosopher" --context "Exploring ethical implications of AI in society"

# Switch to educator for clear explanation
mcp-tool apply_persona --persona_id "educator" --context "Explaining AI ethics concepts to a general audience"

# Finish with scientist for evidence-based conclusions
mcp-tool apply_persona --persona_id "scientist" --context "Providing research-backed recommendations for AI ethics"
```

### Product Design

**Scenario**: Designing a mental health app

```bash
# Apply designer persona for user-centered approach
mcp-tool apply_persona --persona_id "designer" --context "Creating user-friendly mental health support app"

# Compare with doctor for clinical perspective
mcp-tool compare_personas \
  --persona_ids "designer,doctor,educator" \
  --question "How should we design a mental health app that is both effective and accessible?"
```

## 🔧 Advanced Usage Patterns

### Multi-Stage Problem Solving

```bash
# Stage 1: Problem Definition (Philosopher)
mcp-tool apply_persona --persona_id "philosopher" --context "Defining the core problem and asking the right questions"

# Stage 2: Research Approach (Scientist)
mcp-tool apply_persona --persona_id "scientist" --context "Developing methodology to investigate the problem"

# Stage 3: Creative Solutions (Artist)
mcp-tool apply_persona --persona_id "artist" --context "Generating innovative approaches to the problem"

# Stage 4: Practical Implementation (Engineer)
mcp-tool apply_persona --persona_id "engineer" --context "Creating actionable implementation plan"

# Stage 5: Business Viability (Entrepreneur)
mcp-tool apply_persona --persona_id "entrepreneur" --context "Assessing commercial potential and scalability"
```

### Debate and Analysis

```bash
# Create a multi-perspective analysis
mcp-tool compare_personas \
  --persona_ids "lawyer,entrepreneur,philosopher,scientist" \
  --question "Should AI systems be required to explain their decision-making processes?"
```

**Expected Perspectives:**
- **Lawyer**: Focus on legal requirements, liability, precedent
- **Entrepreneur**: Consider business impact, competitive advantage, costs
- **Philosopher**: Examine ethical implications, transparency principles
- **Scientist**: Evaluate technical feasibility, accuracy trade-offs

## 🎯 Best Practices

### 1. Choose Appropriate Personas
- Match persona expertise to problem domain
- Consider multiple perspectives for complex problems
- Use domain suggestions as starting points

### 2. Provide Context
- Always include problem context when applying personas
- Be specific about the challenge or goal
- Update context when switching personas

### 3. Leverage Comparisons
- Use multi-persona comparisons for comprehensive analysis
- Compare complementary perspectives (e.g., technical + business)
- Look for consensus and disagreements between personas

### 4. Sequential Application
- Apply personas in logical sequence for complex problems
- Start broad (philosopher) and narrow down (engineer)
- End with practical implementation perspectives

### 5. Custom Persona Creation
- Create personas for specialized domains not covered by defaults
- Include specific cognitive patterns and biases
- Test custom personas with known problems before using

## 🚫 Common Pitfalls

### 1. Persona Mismatch
❌ **Wrong**: Applying artist persona to technical debugging
✅ **Right**: Apply engineer persona for systematic problem-solving

### 2. Insufficient Context
❌ **Wrong**: `apply_persona --persona_id "scientist"`
✅ **Right**: `apply_persona --persona_id "scientist" --context "Analyzing climate data to identify trends"`

### 3. Single Perspective Bias
❌ **Wrong**: Only using one persona for complex problems
✅ **Right**: Using multiple personas and comparing perspectives

### 4. Ignoring Persona Characteristics
❌ **Wrong**: Expecting entrepreneur persona to focus on technical details
✅ **Right**: Understanding that entrepreneur focuses on business opportunity and scalability

## 📊 Measuring Effectiveness

### Quality Indicators
- **Specificity**: Responses should reflect persona-specific thinking patterns
- **Consistency**: Similar problems should get similar persona-driven approaches
- **Differentiation**: Different personas should provide noticeably different perspectives
- **Relevance**: Persona expertise should align with problem domain

### Testing Your Setup
```bash
# Test persona differentiation
mcp-tool compare_personas \
  --persona_ids "scientist,artist" \
  --question "How should we approach solving climate change?"

# Verify persona consistency
mcp-tool apply_persona --persona_id "entrepreneur" --context "Evaluating business opportunity A"
# Later...
mcp-tool apply_persona --persona_id "entrepreneur" --context "Evaluating business opportunity B"
# Should show similar thinking patterns
```

---

These examples demonstrate the versatility and power of persona injection for enhancing AI conversations. Experiment with different combinations and create custom personas for your specific use cases!