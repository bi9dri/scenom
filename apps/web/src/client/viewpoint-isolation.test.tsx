import { checkScenario } from '@scenom/checker';
import { compileDesignDocument } from '@scenom/compiler';
import type { Viewer } from '@scenom/ir';
import { handoutSecretsInvestigation, minimalOpenInvestigation } from '@scenom/ir/fixtures';
import {
  DesignDocumentView,
  DiagnosticsPanel,
  HandbookReader,
  SceneFlowAndTrackerView,
} from '@scenom/ui';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vite-plus/test';
import { initialBindingsByScenario, initialPersonalProfile } from './sample-state.js';

describe('viewpoint spoiler isolation across UI components', () => {
  const nonGmViewers: readonly Viewer[] = [
    { role: 'player' },
    { role: 'player', handoutId: 'ho_1' },
    { role: 'player', handoutId: 'ho_2' },
  ];

  it('hides GM tracker, hidden checks, and HO1-only ending in SceneFlowAndTrackerView for PL and HO viewpoints', () => {
    const gmHtml = renderToStaticMarkup(
      <SceneFlowAndTrackerView
        scenario={handoutSecretsInvestigation}
        viewer={{ role: 'gm' }}
        onSelectScene={() => {}}
      />,
    );
    expect(gmHtml).toContain('監査人の極秘追伸');
    expect(gmHtml).toContain('台帳の回収');
    expect(gmHtml).toContain('司書が隠した台帳');
    expect(gmHtml).toContain('取得済み事実');
    expect(gmHtml).toContain('判定 1件');

    for (const viewer of nonGmViewers) {
      const html = renderToStaticMarkup(
        <SceneFlowAndTrackerView
          scenario={handoutSecretsInvestigation}
          viewer={viewer}
          onSelectScene={() => {}}
        />,
      );
      expect(html).toContain('煤の残る閲覧室');
      expect(html).toContain('GM 視点に切り替えると表示されます');
      expect(html).not.toContain('監査人の極秘追伸');
      expect(html).not.toContain('台帳の回収');
      expect(html).not.toContain('司書が隠した台帳');
      expect(html).not.toContain('極秘の監査要請');
      expect(html).not.toContain('消えた書庫の鍵');
      expect(html).not.toContain('余白の暗号メモ');
      expect(html).not.toContain('真鍮の監査証');
      expect(html).not.toContain('取得済み事実');
      expect(html).not.toContain('成立フラグ');
      expect(html).not.toContain('所持アイテム');
      expect(html).not.toContain('判定 1件');
    }

    const openPlHtml = renderToStaticMarkup(
      <SceneFlowAndTrackerView
        scenario={minimalOpenInvestigation}
        viewer={{ role: 'player' }}
        onSelectScene={() => {}}
      />,
    );
    expect(openPlHtml).toContain('時計塔の中庭と作業場');
    expect(openPlHtml).not.toContain('上層鐘楼');
    expect(openPlHtml).not.toContain('夜明けの鐘が鳴る');
    expect(openPlHtml).not.toContain('青銅の音叉');
  });

  it('restricts DesignDocumentView to GM viewpoint and hides NPC knowledge, endings, rationale, and hidden checks', () => {
    const diagnostics = checkScenario(handoutSecretsInvestigation, {
      profile: initialPersonalProfile,
      binding: initialBindingsByScenario[handoutSecretsInvestigation.id],
    }).diagnostics;

    const gmDoc = compileDesignDocument(handoutSecretsInvestigation, diagnostics, { role: 'gm' });
    const gmHtml = renderToStaticMarkup(
      <DesignDocumentView
        title={gmDoc.title}
        counts={gmDoc.counts}
        markdown={gmDoc.markdown}
        viewer={{ role: 'gm' }}
      />,
    );
    expect(gmHtml).toContain('NPC 知識・開示マトリクス');
    expect(gmHtml).toContain('監査人の極秘追伸');

    for (const viewer of nonGmViewers) {
      const doc = compileDesignDocument(handoutSecretsInvestigation, diagnostics, viewer);
      const html = renderToStaticMarkup(
        <DesignDocumentView
          title={doc.title}
          counts={doc.counts}
          markdown={doc.markdown}
          viewer={viewer}
        />,
      );
      expect(html).toContain('GM 視点に切り替えると表示されます');
      expect(html).not.toContain('NPC 知識・開示マトリクス');
      expect(html).not.toContain('司書・黒澤');
      expect(html).not.toContain('監査人の極秘追伸');
      expect(html).not.toContain('台帳の回収');
      expect(html).not.toContain('漏電火災という弁明');
      expect(html).not.toContain('焦げた余白メモに書かれた監査用略号を読み解く');
    }
  });

  it('restricts DiagnosticsPanel in PL and HO viewpoints so hidden check intents and HO1 ending names never leak', () => {
    const openDiagnostics = checkScenario(minimalOpenInvestigation, {
      profile: initialPersonalProfile,
      binding: initialBindingsByScenario[minimalOpenInvestigation.id],
    }).diagnostics;
    const hoDiagnostics = checkScenario(handoutSecretsInvestigation, {
      profile: initialPersonalProfile,
    }).diagnostics;
    const combined = [...openDiagnostics, ...hoDiagnostics];

    const gmHtml = renderToStaticMarkup(
      <DiagnosticsPanel
        diagnostics={combined}
        viewer={{ role: 'gm' }}
        onJumpToDiagnostic={() => {}}
      />,
    );
    expect(gmHtml).toContain('音圧に抗いながら銀のくさびを力ずくで引き抜く');
    expect(gmHtml).toContain('焦げた余白メモに書かれた監査用略号を読み解く');

    for (const viewer of nonGmViewers) {
      const html = renderToStaticMarkup(
        <DiagnosticsPanel diagnostics={combined} viewer={viewer} onJumpToDiagnostic={() => {}} />,
      );
      expect(html).toContain('GM 視点に切り替えると表示されます');
      expect(html).not.toContain('音圧に抗いながら銀のくさびを力ずくで引き抜く');
      expect(html).not.toContain('焦げた余白メモに書かれた監査用略号を読み解く');
      expect(html).not.toContain('監査人の極秘追伸');
      expect(html).not.toContain('エラー (');
    }
  });

  it('hides scene entryRequires spoilers in HandbookReader for non-GM viewers', () => {
    const gmHtml = renderToStaticMarkup(
      <HandbookReader
        scenario={minimalOpenInvestigation}
        viewer={{ role: 'gm' }}
        reviewThreads={[]}
        selectedBlockId={null}
        onSelectBlock={() => {}}
      />,
    );
    expect(gmHtml).toContain('発生・入場条件');
    expect(gmHtml).toContain('上層鐘楼へのハッチが解錠された');

    const plHtml = renderToStaticMarkup(
      <HandbookReader
        scenario={minimalOpenInvestigation}
        viewer={{ role: 'player' }}
        reviewThreads={[]}
        selectedBlockId={null}
        onSelectBlock={() => {}}
      />,
    );
    expect(plHtml).not.toContain('発生・入場条件');
    expect(plHtml).not.toContain('上層鐘楼へのハッチが解錠された');
  });
});
