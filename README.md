# ペルソナ注入MCPサーバー

AIの会話に専門的なペルソナを動的に注入し、より創造的で領域特化した思考パターンを促進するModel Context Protocol（MCP）サーバーです。

## 注意！！

このプロジェクトはKiroによって作成されました。本注意ブロックを除き、READMEについてもすべてKiroによるものです。  
MCPサーバとしての動作を全て確認したわけではないため、利用の際には十分に注意してください。

## 🎯 概要

汎用的で平均的なAIの回答ではなく、このMCPサーバーを使用することで、特定の認知バイアス、思考パターン、専門知識を会話に注入できます。科学者の分析的厳密性、芸術家の創造的ビジョン、起業家の戦略的思考など、ペルソナ駆動のコンテキスト注入によってAIの回答を変革するツールを提供します。

## ✨ 機能

- **動的ペルソナ注入**: AI会話に専門的な思考パターンを適用
- **10種類以上の組み込みペルソナ**: 科学者、起業家、芸術家、哲学者、エンジニアなど
- **カスタムペルソナ作成**: 特定の認知パターンを持つ独自のペルソナを定義
- **ドメインベース提案**: 問題のコンテキストに基づいたペルソナ推奨
- **マルチペルソナ比較**: 異なるペルソナが同じ問題にどうアプローチするかを確認
- **セッション管理**: 会話中のペルソナの追跡と切り替え
- **完全なMCP互換性**: あらゆるMCP対応AIクライアントで動作

## 🚀 クイックスタート

### インストール

#### オプション1: NPMパッケージ（推奨）
```bash
npm install -g persona-injection-mcp
```

#### オプション2: ソースから
```bash
git clone https://github.com/your-org/persona-injection-mcp.git
cd persona-injection-mcp
npm install
npm run build
npm run install-global
```

#### オプション3: Docker
```bash
docker pull persona-injection-mcp:latest
# またはローカルでビルド
docker build -t persona-injection-mcp .
```

### MCPクライアント設定

#### Kiro設定
`.kiro/settings/mcp.json`に追加：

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

#### Claude Desktop設定
`claude_desktop_config.json`に追加：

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

#### 汎用MCPクライアント設定
```json
{
  "servers": {
    "persona-injection": {
      "command": "node",
      "args": ["/path/to/persona-injection-mcp/dist/server.js"],
      "transport": "stdio"
    }
  }
}
```

## 🎭 利用可能なペルソナ

### 組み込みペルソナ

| ペルソナ | 領域 | 主な特徴 |
|---------|------|----------|
| **科学者** | 研究 | 仮説駆動、証拠ベース、体系的 |
| **起業家** | ビジネス | リスクテイク、機会重視、スケーラブル思考 |
| **芸術家** | 創造 | 美的感覚、直感的、境界突破 |
| **哲学者** | 抽象 | 問い重視、論理的、本質追求 |
| **エンジニア** | 技術 | システム思考、効率重視、実用的 |
| **デザイナー** | UX/UI | ユーザー中心、視覚的、共感駆動 |
| **投資家** | 金融 | ROI重視、リスク分析、市場意識 |
| **教育者** | 教育 | 段階的、明確性重視、理解促進 |
| **医師** | 医療 | 診断的、リスク意識、証拠ベース |
| **弁護士** | 法律 | 分析的、判例重視、リスク評価 |

## 🛠️ 使用例

### 基本的なペルソナ適用

```bash
# 利用可能なペルソナをリスト表示
mcp-tool list_personas

# 特定のペルソナの詳細を取得
mcp-tool get_persona_details --persona_id "scientist"

# 会話にペルソナを適用
mcp-tool apply_persona --persona_id "entrepreneur" --context "新しいビジネスアイデアを評価したい"
```

### スマートペルソナ提案

```bash
# 問題に基づいてペルソナ提案を取得
mcp-tool suggest_personas --problem_description "ユーザーフレンドリーなモバイルアプリのインターフェースを設計したい"
# 返答: designer, engineer, entrepreneur

# 研究問題の提案を取得
mcp-tool suggest_personas --problem_description "気候変動データを分析して結論を導きたい"
# 返答: scientist, philosopher, educator
```

### マルチペルソナ比較

```bash
# 異なるペルソナが同じ問題にどうアプローチするかを比較
mcp-tool compare_personas \
  --persona_ids "scientist,entrepreneur,artist" \
  --question "都市交通問題の解決にどうアプローチすべきか？"
```

### カスタムペルソナ作成

```bash
# カスタムペルソナを作成
mcp-tool create_custom_persona --persona_definition '{
  "name": "持続可能性専門家",
  "domain": "environment",
  "description": "長期的な環境影響と持続可能なソリューションに焦点を当てる",
  "cognitive_patterns": {
    "decision_making": "トリプルボトムライン（人、地球、利益）",
    "time_horizon": "多世代的思考",
    "risk_tolerance": "環境リスクに対して保守的"
  },
  "biases": ["環境優先", "長期思考"],
  "expertise_areas": ["気候科学", "再生可能エネルギー", "循環経済"]
}'
```

## 🔧 開発

### 前提条件
- Node.js 18+
- TypeScript 5+
- npm または yarn

### セットアップ
```bash
# リポジトリをクローン
git clone https://github.com/your-org/persona-injection-mcp.git
cd persona-injection-mcp

# 依存関係をインストール
npm install

# プロジェクトをビルド
npm run build

# 開発モードで実行
npm run dev

# テストを実行
npm test

# カバレッジ付きテストを実行
npm run test:coverage
```

### プロジェクト構造

```
persona-injection-mcp/
├── src/                     # ソースコード
│   ├── server.ts           # MCPサーバーメインエントリーポイント
│   ├── persona-manager.ts  # ペルソナ管理ロジック
│   ├── context-engine.ts   # コンテキスト生成エンジン
│   ├── tools.ts           # MCPツール実装
│   ├── storage.ts         # ペルソナストレージインターフェース
│   ├── session-manager.ts # セッション状態管理
│   └── types.ts           # TypeScript型定義
├── personas/               # ペルソナ定義
│   ├── default/           # 組み込みペルソナ
│   └── custom/            # ユーザー作成ペルソナ
├── scripts/               # ビルドとユーティリティスクリプト
├── tests/                 # テストファイル
├── dist/                  # コンパイル済みJavaScript（生成）
└── coverage/              # テストカバレッジレポート（生成）
```

### 利用可能なスクリプト

```bash
npm run build          # 本番用ビルド
npm run build:prod     # 本番最適化付きビルド
npm run dev            # ホットリロード付き開発モード実行
npm run test           # テストスイート実行
npm run test:watch     # ウォッチモードでテスト実行
npm run test:coverage  # カバレッジレポート付きテスト実行
npm run lint           # TypeScriptで型チェック
npm run clean          # ビルド成果物をクリーン
npm run package        # npmパッケージ作成
npm run verify         # 完全検証（lint + test + build）
```

## 🐳 Docker デプロイメント

### 本番デプロイメント
```bash
# イメージをビルド
docker build -t persona-injection-mcp .

# コンテナを実行
docker run -d \
  --name persona-injection-mcp \
  -v $(pwd)/personas:/app/personas:ro \
  persona-injection-mcp
```

### Docker Composeでの開発
```bash
# 開発環境を開始
docker-compose up persona-injection-mcp-dev

# 本番環境を開始
docker-compose up persona-injection-mcp
```

## 🔌 MCPツールリファレンス

### コアツール

#### `list_personas`
オプションのドメインフィルタリング付きで利用可能なペルソナをリスト表示。

**パラメータ:**
- `domain` (オプション): ドメインでフィルタ（例: "business", "creative", "technical"）

**戻り値:** ペルソナサマリーの配列

#### `get_persona_details`
特定のペルソナの詳細情報を取得。

**パラメータ:**
- `persona_id` (必須): ペルソナの一意識別子

**戻り値:** 思考パターンとバイアスを含む完全なペルソナ定義

#### `apply_persona`
現在の会話コンテキストにペルソナを適用。

**パラメータ:**
- `persona_id` (必須): 適用するペルソナ
- `context` (オプション): コンテキスト対応適用のための問題説明

**戻り値:** AI会話用のコンテキスト注入文字列

#### `suggest_personas`
問題説明に基づいて適切なペルソナを提案。

**パラメータ:**
- `problem_description` (必須): 問題またはタスクの説明

**戻り値:** 理由付きの推奨ペルソナのランク付きリスト

#### `create_custom_persona`
新しいカスタムペルソナを作成。

**パラメータ:**
- `persona_definition` (必須): 完全なペルソナ定義オブジェクト

**戻り値:** 作成されたペルソナのID

#### `compare_personas`
異なるペルソナが問題にどうアプローチするかを比較。

**パラメータ:**
- `persona_ids` (必須): 比較するペルソナIDの配列
- `question` (必須): 分析する質問または問題

**戻り値:** 異なるペルソナ視点の比較分析

## 🎨 ペルソナ定義フォーマット

カスタムペルソナは以下のJSON構造に従います：

```json
{
  "id": "unique_identifier",
  "name": "表示名",
  "domain": "primary_domain",
  "description": "ペルソナの簡潔な説明",
  "cognitive_patterns": {
    "decision_making": "このペルソナの意思決定方法",
    "risk_tolerance": "リスクに対する態度",
    "time_horizon": "短期 vs 長期の焦点",
    "problem_solving": "問題解決へのアプローチ"
  },
  "biases": [
    "思考に影響する",
    "認知バイアスのリスト"
  ],
  "expertise_areas": [
    "領域1",
    "領域2",
    "領域3"
  ],
  "thinking_prompts": {
    "prefix": "会話前に注入するコンテキスト",
    "suffix": "後に追加する追加コンテキスト"
  }
}
```

## 🔒 セキュリティ考慮事項

- **入力検証**: すべてのペルソナ定義は保存前に検証
- **サンドボックス**: カスタムペルソナは制御された環境で実行
- **アクセス制御**: ペルソナ作成・変更の設定可能な権限
- **データ保護**: ペルソナ内の機密情報は安全に処理

## 🤝 貢献

1. リポジトリをフォーク
2. フィーチャーブランチを作成（`git checkout -b feature/amazing-feature`）
3. 変更をコミット（`git commit -m 'Add amazing feature'`）
4. ブランチにプッシュ（`git push origin feature/amazing-feature`）
5. プルリクエストを開く

### 開発ガイドライン

- TypeScriptのベストプラクティスに従う
- 新機能にはテストを書く
- API変更時はドキュメントを更新
- PR提出前にすべてのテストが通ることを確認

## 📄 ライセンス

このプロジェクトはMITライセンスの下でライセンスされています - 詳細は[LICENSE](LICENSE)ファイルを参照してください。

## 🆘 サポート

- **Issues**: [GitHub Issues](https://github.com/your-org/persona-injection-mcp/issues)
- **Discussions**: [GitHub Discussions](https://github.com/your-org/persona-injection-mcp/discussions)
- **Documentation**: [Wiki](https://github.com/your-org/persona-injection-mcp/wiki)

## 🙏 謝辞

- 優れたMCPフレームワークを提供するModel Context Protocolチーム
- 認知バイアス研究にインスピレーションを与えるAIコミュニティ
- このプロジェクトの改善に貢献する貢献者たち

---

**AI開発コミュニティのために❤️で作られました**