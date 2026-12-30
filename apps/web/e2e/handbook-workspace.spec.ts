import { expect, test } from '@playwright/test';

const FORBIDDEN_UI_ENGLISH =
  /\b(Phase|optional|forced|perception|visual|standard|Flag|Fact|Item|combat|Revision|Error|Warning|Info|Private|Factory|Compiled Design Document|knows_truth|believes_false|unaware|withholds|unavailable|chk_|blk_|scene_|fact_|flag_|item_)\b/i;

test.describe('ScenoM handbook workspace', () => {
  test('renders Japanese handbook without console errors and updates check badge when profile binding changes', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });
    page.on('pageerror', (err) => {
      consoleErrors.push(err.message);
    });

    await page.goto('/');

    await expect(page.getByRole('heading', { name: '鳴らない鐘楼', level: 1 })).toBeVisible();
    await expect(page.locator('#check-chk_force_wedge')).toContainText('未割当：身体・筋力');

    await page.getByRole('tab', { name: '能力プロファイル' }).click();
    await page.locator('#bind-chk_force_wedge').selectOption('cap_athletic_force');

    await expect(page.locator('#check-chk_force_wedge')).toContainText('筋力・運動（身体・筋力）');
    expect(consoleErrors).toEqual([]);
  });

  test('supports creating, replying to, and resolving block-anchored inline comments', async ({
    page,
  }) => {
    await page.goto('/');

    const targetBlock = page.locator('#block-blk_caretaker_dialogue');
    await targetBlock.getByRole('button', { name: 'コメント' }).click();

    await page.locator('#new-inline-comment').fill('テスト差し戻しコメント');
    await page.getByRole('button', { name: 'コメント追加' }).click();

    const commentsPanel = page.getByRole('tabpanel', { name: 'インラインコメント' });
    await expect(commentsPanel.getByText('テスト差し戻しコメント', { exact: true })).toBeVisible();
    await expect(targetBlock.getByRole('button', { name: 'コメント (1)' })).toBeVisible();

    await page.getByPlaceholder('返信を追加...').fill('補足メモを追記');
    await page.getByRole('button', { name: '返信' }).click();
    await expect(commentsPanel.getByText('補足メモを追記', { exact: true })).toBeVisible();

    await page.getByRole('button', { name: '解決済みにする' }).click();
    await expect(targetBlock.getByRole('button', { name: 'コメント', exact: true })).toBeVisible();
  });

  test('jumps from live checker diagnostics to target check and clears warning when bound', async ({
    page,
  }) => {
    await page.goto('/');

    await page.getByRole('tab', { name: '検証レポート' }).click();
    const unboundDiag = page.locator('[data-diagnostic-code="unbound_check_intent"]');
    await expect(unboundDiag).toBeVisible();
    await unboundDiag.click();

    await expect(page.getByRole('tab', { name: 'シナリオブック' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await expect(page.locator('#check-chk_force_wedge')).toHaveClass(/border-amber-500/);

    await page.getByRole('tab', { name: '能力プロファイル' }).click();
    await page.locator('#bind-chk_force_wedge').selectOption('cap_athletic_force');

    await page.getByRole('tab', { name: '検証レポート' }).click();
    await expect(page.getByText('該当する診断メッセージはありません。')).toBeVisible();
  });

  test('compiles live design document and checklist reflecting decision gates, checker results, and open comments', async ({
    page,
  }) => {
    await page.goto('/');

    await page.getByRole('tab', { name: '設計書・チェックシート' }).click();
    const docPanel = page.getByRole('region', { name: '設計書・検証チェックシート' });
    await expect(docPanel).toContainText('共鳴障壁と音叉による解除ギミック');
    await expect(docPanel).toContainText('【警告・能力割当】');

    await page.getByRole('tab', { name: '能力プロファイル' }).click();
    await page.locator('#bind-chk_force_wedge').selectOption('cap_athletic_force');

    await expect(docPanel).toContainText('検出された構造エラー・警告はありません。');
  });

  test('enforces GM, public player, and HO secret block visibility on 灰の台帳', async ({
    page,
  }) => {
    await page.goto('/');

    await page.getByRole('button', { name: '灰の台帳' }).click();
    await expect(page.getByRole('heading', { name: '灰の台帳', level: 1 })).toBeVisible();

    const secretBlock = page.locator('#block-blk_ho1_secret_slip');
    await expect(secretBlock).toBeVisible();

    await page.getByRole('button', { name: 'PL（公開のみ）' }).click();
    await expect(secretBlock).toHaveCount(0);

    await page.getByRole('button', { name: 'HO1：外部監査人' }).click();
    await expect(secretBlock).toBeVisible();
    await expect(secretBlock.getByRole('button', { name: '秘匿コピー' })).toBeVisible();

    await page.getByRole('button', { name: 'HO2：夜間警備担当' }).click();
    await expect(secretBlock).toHaveCount(0);
  });

  test('isolates GM spoilers, hidden checks, and HO1-only endings across Flow, DesignDoc, and Diagnostics in PL and HO2 modes', async ({
    page,
  }) => {
    await page.goto('/');
    await page.getByRole('button', { name: '灰の台帳' }).click();

    for (const viewpointLabel of ['PL（公開のみ）', 'HO2：夜間警備担当']) {
      await page.getByRole('button', { name: viewpointLabel }).click();

      await page.getByRole('tab', { name: 'フロー・卓中メモ' }).click();
      const flowPanel = page.getByRole('tabpanel', { name: 'フロー・卓中メモ' });
      await expect(flowPanel).toContainText('GM 視点に切り替えると表示されます');
      await expect(flowPanel).not.toContainText('監査人の極秘追伸');
      await expect(flowPanel).not.toContainText('台帳の回収');
      await expect(flowPanel).not.toContainText('司書が隠した台帳');
      await expect(flowPanel).not.toContainText('極秘の監査要請');
      await expect(flowPanel).not.toContainText('取得済み事実');
      await expect(flowPanel).not.toContainText('判定 1件');

      await page.getByRole('tab', { name: '設計書・チェックシート' }).click();
      const docPanel = page.getByRole('region', { name: '設計書・検証チェックシート' });
      await expect(docPanel).toContainText('GM 視点に切り替えると表示されます');
      await expect(docPanel).not.toContainText('NPC 知識・開示マトリクス');
      await expect(docPanel).not.toContainText('司書・黒澤');
      await expect(docPanel).not.toContainText('監査人の極秘追伸');
      await expect(docPanel).not.toContainText('焦げた余白メモに書かれた監査用略号を読み解く');

      await page.getByRole('tab', { name: '検証レポート' }).click();
      const diagPanel = page.getByRole('tabpanel', { name: '検証レポート' });
      await expect(diagPanel).toContainText('GM 視点に切り替えると表示されます');
      await expect(diagPanel).not.toContainText('焦げた余白メモに書かれた監査用略号を読み解く');
      await expect(diagPanel).not.toContainText('監査人の極秘追伸');
    }

    await page.getByRole('button', { name: 'GM（全情報）' }).click();
    await page.getByRole('tab', { name: 'フロー・卓中メモ' }).click();
    const gmFlowPanel = page.getByRole('tabpanel', { name: 'フロー・卓中メモ' });
    await expect(gmFlowPanel).toContainText('監査人の極秘追伸');
    await expect(gmFlowPanel).toContainText('取得済み事実');
  });

  test('resets session tracker on scenario switch and preserves manually opened NPC details across re-renders', async ({
    page,
  }) => {
    await page.goto('/');

    await page.getByRole('tab', { name: 'フロー・卓中メモ' }).click();
    const firstFactCheckbox = page.getByRole('checkbox').first();
    await firstFactCheckbox.check();
    await expect(page.getByText(/取得済み事実 \(1\//)).toBeVisible();

    await page.getByRole('button', { name: '灰の台帳' }).click();
    await page.getByRole('tab', { name: 'フロー・卓中メモ' }).click();
    await expect(page.getByText(/取得済み事実 \(0\//)).toBeVisible();

    await page.getByRole('tab', { name: '事前案内・NPC・アイテム' }).click();
    const npcDetails = page.locator('#npc-npc_archivist');
    await npcDetails.locator('summary').click();
    await expect(npcDetails).toHaveAttribute('open', '');

    await page.getByRole('tab', { name: '能力プロファイル' }).click();
    await expect(npcDetails).toHaveAttribute('open', '');
  });

  test('keeps rendered UI free of raw English IR tokens across all tabs and scenarios', async ({
    page,
  }) => {
    await page.goto('/');

    const scenarios = ['鳴らない鐘楼', '灰の台帳'];
    const mainTabs = [
      'シナリオブック',
      '事前案内・NPC・アイテム',
      'フロー・卓中メモ',
      '設計書・チェックシート',
    ];
    const sideTabs = ['インラインコメント', '能力プロファイル', '検証レポート'];

    for (const scenarioTitle of scenarios) {
      await page.getByRole('button', { name: scenarioTitle }).click();
      for (const mainTab of mainTabs) {
        await page.getByRole('tab', { name: mainTab }).click();
        for (const sideTab of sideTabs) {
          await page.getByRole('tab', { name: sideTab }).click();
          const visibleText = await page.locator('body').innerText();
          expect(visibleText, `${scenarioTitle} / ${mainTab} / ${sideTab}`).not.toMatch(
            FORBIDDEN_UI_ENGLISH,
          );
        }
      }
    }
  });
});
