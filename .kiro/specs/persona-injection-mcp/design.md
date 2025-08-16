# 設計書

## 概要

ペルソナ注入MCPサーバーは、AIエージェントの思考パターンに専門的なバイアスや視点を動的に注入するためのModel Context Protocolサーバーです。このシステムは、問題領域に応じて適切なペルソナを選択し、そのペルソナの認知的特性をプロンプトコンテキストに組み込むことで、より創造的で専門的な回答を促進します。

## アーキテクチャ

### システム構成

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   AI Client     │◄──►│  MCP Server      │◄──►│  Persona Store  │
│   (Kiro/Claude) │    │  (TypeScript)    │    │  (JSON Files)   │
└─────────────────┘    └──────────────────┘    └─────────────────┘
                              │
                              ▼
                       ┌──────────────────┐
                       │  Context Engine  │
                       │  (Prompt Builder)│
                       └──────────────────┘
```

### 主要コンポーネント

1. **MCP Server Core**: JSON-RPC 2.0プロトコルでクライアントと通信
2. **Persona Manager**: ペルソナの管理、選択、適用を担当
3. **Context Engine**: ペルソナの特性をプロンプトコンテキストに変換
4. **Persona Store**: ペルソナ定義の永続化ストレージ
5. **Tool Registry**: MCPツールの定義と実行

## コンポーネントと インターフェース

### MCPツール定義

#### 1. list_personas
- **目的**: 利用可能なペルソナの一覧を取得
- **入力**: domain (optional) - 特定領域のペルソナをフィルタ
- **出力**: ペルソナリスト（名前、説明、専門領域）

#### 2. get_persona_details
- **目的**: 特定ペルソナの詳細情報を取得
- **入力**: persona_id - ペルソナの識別子
- **出力**: 詳細な思考パターン、バイアス、専門知識

#### 3. apply_persona
- **目的**: 指定されたペルソナを現在のコンテキストに適用
- **入力**: persona_id, context (optional) - 問題の説明
- **出力**: 適用されたペルソナのコンテキスト注入文

#### 4. suggest_personas
- **目的**: 問題領域に基づいてペルソナを提案
- **入力**: problem_description - 問題の説明
- **出力**: 推奨ペルソナリスト（理由付き）

#### 5. create_custom_persona
- **目的**: カスタムペルソナを作成
- **入力**: persona_definition - ペルソナの定義
- **出力**: 作成されたペルソナのID

#### 6. compare_personas
- **目的**: 複数ペルソナの視点を比較
- **入力**: persona_ids[], question
- **出力**: 各ペルソナからの視点の違い

### ペルソナ定義構造

```json
{
  "id": "entrepreneur_silicon_valley",
  "name": "シリコンバレー起業家",
  "domain": "business",
  "description": "リスクを取り、スケーラブルなソリューションを追求する起業家的思考",
  "cognitive_patterns": {
    "decision_making": "データ駆動だが直感も重視",
    "risk_tolerance": "高リスク高リターンを好む",
    "time_horizon": "長期的視点と短期実行のバランス",
    "problem_solving": "MVP思考、反復改善"
  },
  "biases": [
    "確証バイアス（成功事例に注目）",
    "楽観主義バイアス",
    "スケーラビリティ重視"
  ],
  "expertise_areas": [
    "ビジネスモデル設計",
    "市場分析",
    "資金調達",
    "チーム構築"
  ],
  "thinking_prompts": {
    "prefix": "シリコンバレーの起業家として考えてください。スケーラビリティ、市場機会、リスクとリターンを常に意識し...",
    "suffix": "この解決策はどのようにスケールし、どのような市場機会を生み出すかも考慮してください。"
  }
}
```

## データモデル

### Persona インターフェース
```typescript
interface Persona {
  id: string;
  name: string;
  domain: string;
  description: string;
  cognitive_patterns: Record<string, string>;
  biases: string[];
  expertise_areas: string[];
  thinking_prompts: {
    prefix: string;
    suffix: string;
  };
  created_at: Date;
  is_custom?: boolean;
}
```

### PersonaContext インターフェース
```typescript
interface PersonaContext {
  persona: Persona;
  applied_at: Date;
  context_injection: string;
  problem_domain?: string;
}
```

### PersonaStore インターフェース
```typescript
interface PersonaStore {
  loadPersonas(): Promise<Persona[]>;
  savePersona(persona: Persona): Promise<string>;
  getPersona(personaId: string): Promise<Persona | null>;
  searchPersonas(domain?: string): Promise<Persona[]>;
}
```

## エラーハンドリング

### エラータイプ

1. **PersonaNotFoundError**: 指定されたペルソナが存在しない
2. **InvalidPersonaDefinitionError**: ペルソナ定義が不正
3. **StorageError**: ペルソナストレージへのアクセスエラー
4. **MCPProtocolError**: MCP通信エラー

### エラー処理戦略

- **Graceful Degradation**: ペルソナが利用できない場合はデフォルト動作
- **Validation**: ペルソナ定義の構造検証
- **Logging**: 詳細なエラーログとデバッグ情報
- **Recovery**: 自動復旧メカニズム（ストレージ再接続など）

## テスト戦略

### 単体テスト
- **PersonaManager**: ペルソナの選択、適用ロジック
- **ContextEngine**: プロンプト生成とコンテキスト注入
- **PersonaStore**: データの永続化と検索
- **MCPTools**: 各ツールの入出力検証

### 統合テスト
- **MCP Protocol**: クライアント-サーバー間通信
- **End-to-End**: ペルソナ適用から回答生成まで
- **Performance**: 大量ペルソナでの応答時間

### ペルソナ品質テスト
- **Consistency**: 同じペルソナでの一貫した回答パターン
- **Differentiation**: 異なるペルソナ間での明確な違い
- **Domain Relevance**: 専門領域での適切な知識表現

## 実装詳細

### 技術スタック
- **言語**: TypeScript/Node.js
- **MCPライブラリ**: @modelcontextprotocol/sdk
- **データ形式**: JSON (ペルソナ定義)
- **ストレージ**: ファイルシステム (初期実装)
- **テスト**: Jest, @types/jest

### ディレクトリ構造
```
persona-injection-mcp/
├── src/
│   ├── server.ts             # MCPサーバーメイン
│   ├── persona-manager.ts    # ペルソナ管理
│   ├── context-engine.ts     # コンテキスト生成
│   ├── tools.ts             # MCPツール実装
│   ├── storage.ts           # ペルソナストレージ
│   └── types.ts             # 型定義
├── personas/
│   ├── default/             # デフォルトペルソナ
│   └── custom/              # カスタムペルソナ
├── tests/
├── package.json
├── tsconfig.json
└── README.md
```

### デフォルトペルソナセット
1. **科学者** (scientist): 仮説検証、実証的思考
2. **起業家** (entrepreneur): リスク評価、機会発見
3. **芸術家** (artist): 創造性、美的感覚
4. **哲学者** (philosopher): 本質的問い、論理的思考
5. **エンジニア** (engineer): システム思考、効率性
6. **デザイナー** (designer): ユーザー中心、視覚的思考
7. **投資家** (investor): ROI、リスク分析
8. **教育者** (educator): 段階的説明、理解促進
9. **医師** (doctor): 診断的思考、リスク管理
10. **弁護士** (lawyer): 論理的分析、リスク評価

## セキュリティ考慮事項

- **入力検証**: ペルソナ定義とユーザー入力の検証
- **サンドボックス**: カスタムペルソナの安全な実行
- **アクセス制御**: ペルソナの作成・編集権限管理
- **データ保護**: 機密情報を含むペルソナの適切な管理