# ScenoM Repository Principles

- **著作権の非ハードコード**: 特定 TRPG システムのルール文章・固有技能名・データ表をアプリ本体や公開フィクスチャに含めない。シナリオ IR にはシステム中立な目的表記（`CheckIntent`）のみを記述し、能力名・固有数値はユーザー個別の `CapabilityProfile` / `ProfileBinding` に分離する。
- **汎用プリミティブとしての IR**: 特定のシナリオ作風（一本道固定、戦闘必須、協力型固定、必須/ゴミ情報の事前ラベル付け等）を IR の制約に焼き込まない。構造上のボトルネックや到達性は決定論的チェッカーがグラフ解析から導出する。
- **Zero-Storage BYOK**: ユーザーの LLM API キーは D1・R2・ログ・トレース・Cloudflare Workflows 永続引数に一切保存しない。
- **UI の日本語統一**: UI 表示文字列・サンプルシナリオ・人間向け診断メッセージに英語や内部 IR の生 ID / Enum 名（`Phase`, `optional`, `forced`, `perception`, `visual`, `standard`, `Flag`, `combat` 等）を出さない（`GM`, `PL`, `HO`, `NPC`, `PDF`, `Markdown`, `ScenoM` 等、日本語の TRPG 文脈で定着した略語・固有名詞を除く）。
- **コード内コメント原則禁止**: 意図は命名・型・関数分割・テストで表現する（リンター・型チェッカーの機械的マーカーを除く）。
