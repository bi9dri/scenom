import { expect, test } from '@playwright/test';

test.describe('ScenoM handbook workspace', () => {
  test('renders Silent Belfry without console errors and updates check badge when profile binding changes', async ({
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

    await expect(page.getByRole('heading', { name: 'Silent Belfry', level: 1 })).toBeVisible();
    await expect(page.locator('#check-chk_force_wedge')).toContainText(
      '未割当: physical.athletics',
    );

    await page.getByRole('tab', { name: '能力プロファイル' }).click();
    await page.locator('#bind-chk_force_wedge').selectOption('cap_athletic_force');

    await expect(page.locator('#check-chk_force_wedge')).toContainText(
      '筋力・運動 (physical.athletics)',
    );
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
    await expect(page.getByRole('button', { name: /unbound_check_intent/ })).toBeVisible();
    await page.getByRole('button', { name: /unbound_check_intent/ }).click();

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
    await expect(docPanel).toContainText('Resonant counterweight seal');
    await expect(docPanel).toContainText('binding/unbound_check_intent');

    await page.getByRole('tab', { name: '能力プロファイル' }).click();
    await page.locator('#bind-chk_force_wedge').selectOption('cap_athletic_force');

    await expect(docPanel).toContainText('検出された構造エラー・警告はありません。');
  });

  test('enforces GM, public player, and HO secret block visibility on Ledger of Ash', async ({
    page,
  }) => {
    await page.goto('/');

    await page.getByRole('button', { name: 'Ledger of Ash' }).click();
    await expect(page.getByRole('heading', { name: 'Ledger of Ash', level: 1 })).toBeVisible();

    const secretBlock = page.locator('#block-blk_ho1_secret_slip');
    await expect(secretBlock).toBeVisible();

    await page.getByRole('button', { name: 'PL（公開のみ）' }).click();
    await expect(secretBlock).toHaveCount(0);

    await page.getByRole('button', { name: 'HO1: External Auditor' }).click();
    await expect(secretBlock).toBeVisible();
    await expect(secretBlock.getByRole('button', { name: '秘匿コピー' })).toBeVisible();

    await page.getByRole('button', { name: 'HO2: Night Watch' }).click();
    await expect(secretBlock).toHaveCount(0);
  });

  test('resets session tracker on scenario switch and preserves manually opened NPC details across re-renders', async ({
    page,
  }) => {
    await page.goto('/');

    await page.getByRole('tab', { name: 'フロー・卓中メモ' }).click();
    const firstFactCheckbox = page.getByRole('checkbox').first();
    await firstFactCheckbox.check();
    await expect(page.getByText(/取得済み事実 \(1\//)).toBeVisible();

    await page.getByRole('button', { name: 'Ledger of Ash' }).click();
    await page.getByRole('tab', { name: 'フロー・卓中メモ' }).click();
    await expect(page.getByText(/取得済み事実 \(0\//)).toBeVisible();

    await page.getByRole('tab', { name: 'プリプレイ・NPC・アイテム' }).click();
    const npcDetails = page.locator('#npc-npc_archivist');
    await npcDetails.locator('summary').click();
    await expect(npcDetails).toHaveAttribute('open', '');

    await page.getByRole('tab', { name: '能力プロファイル' }).click();
    await expect(npcDetails).toHaveAttribute('open', '');
  });
});
