import { ALL_PATTERNS, getPatternMastery, getTodayStats, getWeakPatterns, PATTERN_LABELS } from '../core/adaptive';
import { applyAgePreset } from '../core/mathEngine';
import { exportAllData, importAllData } from '../core/storage';
import type { AgePreset, DifficultyRange, GameSettings, GameState, LearningProfile, Locale } from '../core/types';
import { t } from '../i18n';

export interface ParentModalCallbacks {
  onUpdateSettings: (next: GameSettings) => void;
  onResetGame: () => void;
  onResetProfile: () => void;
  onImportData: (payload: {
    state: GameState | null;
    settings: GameSettings | null;
    profile: LearningProfile | null;
  }) => void;
  onClose: () => void;
}

export class ParentModal {
  private el: HTMLElement;
  private cb: ParentModalCallbacks;
  private unlocked = false;
  private gateA = 6;
  private gateB = 7;
  private activeTab: 'report' | 'settings' = 'report';
  private state!: GameState;
  private settings!: GameSettings;
  private profile!: LearningProfile;

  constructor(el: HTMLElement, cb: ParentModalCallbacks) {
    this.el = el;
    this.cb = cb;
  }

  open(state: GameState, settings: GameSettings, profile: LearningProfile): void {
    this.state = state;
    this.settings = settings;
    this.profile = profile;
    this.unlocked = false;
    this.gateA = 4 + Math.floor(Math.random() * 5); // 4..8
    this.gateB = 4 + Math.floor(Math.random() * 5); // 4..8
    this.activeTab = 'report';
    this.render();
    this.el.classList.remove('is-hidden');
  }

  close(): void {
    this.el.classList.add('is-hidden');
    this.el.innerHTML = '';
    this.cb.onClose();
  }

  private render(): void {
    if (!this.unlocked) {
      this.renderGate();
    } else {
      this.renderDashboard();
    }
  }

  private renderGate(): void {
    const ans = this.gateA * this.gateB;
    const options = new Set<number>([ans]);
    while (options.size < 4) {
      const delta = (Math.floor(Math.random() * 7) - 3) * (Math.random() < 0.5 ? 1 : 2);
      const cand = Math.max(8, ans + delta);
      if (cand !== ans) options.add(cand);
    }
    const shuffled = Array.from(options).sort(() => Math.random() - 0.5);

    this.el.innerHTML = `
      <div class="p-card p-gate">
        <div class="p-header">
          <h2>家长验证</h2>
          <button type="button" class="q-pill-btn" id="p-close">✕ 关闭</button>
        </div>
        <p class="p-sub">为了防止宝宝误触设置，请先算出下面这道乘法题：</p>
        <div class="p-gate-eq">${this.gateA} × ${this.gateB} = ?</div>
        <div class="p-gate-opts">
          ${shuffled.map((v) => `<button type="button" class="btn btn-blue p-gate-btn" data-val="${v}">${v}</button>`).join('')}
        </div>
        <div class="p-gate-msg" id="p-gate-msg"></div>
      </div>
    `;

    this.el.querySelector('#p-close')?.addEventListener('click', () => this.close());
    this.el.querySelectorAll<HTMLButtonElement>('.p-gate-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (Number(btn.dataset.val) === ans) {
          this.unlocked = true;
          this.render();
        } else {
          const msg = this.el.querySelector('#p-gate-msg');
          if (msg) msg.textContent = '算错了哦，再试一次～';
        }
      });
    });
  }

  private renderDashboard(): void {
    const today = getTodayStats(this.profile);
    const totalAttempts = this.state.solved + this.state.wrong;
    const accuracy = totalAttempts > 0 ? Math.round((this.state.solved / totalAttempts) * 100) : 100;
    const weakSet = new Set(getWeakPatterns(this.profile));

    const reportHtml = `
      <div class="p-kpi-grid">
        <div class="p-kpi">
          <div class="p-kpi-val">${today.solved}</div>
          <div class="p-kpi-lbl">今日答对</div>
        </div>
        <div class="p-kpi">
          <div class="p-kpi-val">${accuracy}%</div>
          <div class="p-kpi-lbl">总正确率</div>
        </div>
        <div class="p-kpi">
          <div class="p-kpi-val">${this.profile.bestStreak}</div>
          <div class="p-kpi-lbl">最长连对</div>
        </div>
        <div class="p-kpi">
          <div class="p-kpi-val">${this.state.cycles}</div>
          <div class="p-kpi-lbl">收获轮次</div>
        </div>
      </div>

      <h3 class="p-sec-title">题型掌握度与自适应加强</h3>
      <div class="p-skill-list">
        ${ALL_PATTERNS.map((p) => {
          const stat = this.profile.skills[p];
          const mastery = getPatternMastery(stat);
          const meta = PATTERN_LABELS[p];
          const isWeak = weakSet.has(p);
          const pct = mastery ?? 0;
          const barClass = isWeak ? 'is-weak' : pct >= 80 ? 'is-good' : 'is-mid';
          return `
            <div class="p-skill-row">
              <div class="p-skill-head">
                <span class="p-skill-name">${meta.title} <small>(${meta.example})</small></span>
                <span class="p-skill-meta">
                  ${isWeak ? '<span class="p-badge-weak">薄弱 · 已加强</span>' : ''}
                  ${stat.attempts > 0 ? `${stat.correct}/${stat.attempts} (${pct}%)` : '暂未练习'}
                </span>
              </div>
              <div class="p-bar"><div class="p-bar-fill ${barClass}" style="width:${pct}%"></div></div>
            </div>
          `;
        }).join('')}
      </div>

      <h3 class="p-sec-title">最近错题记录（供家长陪练）</h3>
      <div class="p-mistakes">
        ${
          this.profile.recentMistakes.length === 0
            ? '<div class="p-empty">还没有错题记录，宝宝表现很棒！</div>'
            : this.profile.recentMistakes
                .slice(-6)
                .reverse()
                .map(
                  (m) => `
                  <div class="p-mistake-item">
                    <span class="p-m-expr">${m.exprText} = <strong>${m.answer}</strong></span>
                    <span class="p-m-chosen">宝宝选了 ${m.chosen}</span>
                  </div>`,
                )
                .join('')
        }
      </div>
    `;

    const loc = this.settings.locale;
    const settingsHtml = `
      <div class="p-setting-group">
        <div class="p-setting-row">
          <div>
            <div class="p-set-title">${t(loc, 'presetTitle')}</div>
            <div class="p-set-desc">${t(loc, 'presetDesc')}</div>
          </div>
          <div class="p-seg">
            <button type="button" class="p-seg-btn${this.settings.maxNumber === 5 && !this.settings.allowThreeTerms && !this.settings.wrongPenalty ? ' is-on' : ''}" data-preset="age4">4岁启蒙</button>
            <button type="button" class="p-seg-btn${this.settings.maxNumber === 10 && !this.settings.allowThreeTerms ? ' is-on' : ''}" data-preset="age5">5岁进阶</button>
            <button type="button" class="p-seg-btn${this.settings.maxNumber === 20 && this.settings.allowThreeTerms ? ' is-on' : ''}" data-preset="age6">6岁衔接</button>
          </div>
        </div>

        <div class="p-setting-row">
          <div>
            <div class="p-set-title">${t(loc, 'langTitle')}</div>
            <div class="p-set-desc">${t(loc, 'langDesc')}</div>
          </div>
          <div class="p-seg">
            <button type="button" class="p-seg-btn${this.settings.locale === 'zh-CN' ? ' is-on' : ''}" data-locale="zh-CN">中文</button>
            <button type="button" class="p-seg-btn${this.settings.locale === 'en-US' ? ' is-on' : ''}" data-locale="en-US">English</button>
          </div>
        </div>

        <div class="p-setting-row">
          <div>
            <div class="p-set-title">数字难度范围</div>
            <div class="p-set-desc">决定题目算式范围与存钱罐上限（20以内模式存钱罐上限为20）</div>
          </div>
          <div class="p-seg">
            ${([5, 10, 20] as DifficultyRange[])
              .map(
                (v) =>
                  `<button type="button" class="p-seg-btn${this.settings.maxNumber === v ? ' is-on' : ''}" data-max="${v}">${v}以内</button>`,
              )
              .join('')}
          </div>
        </div>

        <label class="p-setting-row p-toggle-row">
          <div>
            <div class="p-set-title">允许三数连加减</div>
            <div class="p-set-desc">例如 8 - 2 + 1；关闭后仅出两数加减法</div>
          </div>
          <input type="checkbox" id="set-three" ${this.settings.allowThreeTerms ? 'checked' : ''} />
        </label>

        <label class="p-setting-row p-toggle-row">
          <div>
            <div class="p-set-title">自适应薄弱题巩固</div>
            <div class="p-set-desc">自动提高正确率偏低题型的出现概率，针对性巩固</div>
          </div>
          <input type="checkbox" id="set-adaptive" ${this.settings.adaptiveFocus ? 'checked' : ''} />
        </label>

        <label class="p-setting-row p-toggle-row">
          <div>
            <div class="p-set-title">答错扣 1 个硬币</div>
            <div class="p-set-desc">关闭后进入“温柔鼓励模式”，答错不扣硬币，仅温和提示重试</div>
          </div>
          <input type="checkbox" id="set-penalty" ${this.settings.wrongPenalty ? 'checked' : ''} />
        </label>

        <div class="p-setting-row">
          <div>
            <div class="p-set-title">语音朗读速度</div>
            <div class="p-set-desc">给低龄宝宝建议慢速或适中</div>
          </div>
          <div class="p-seg">
            ${[
              { v: 0.78, label: '偏慢' },
              { v: 0.9, label: '适中' },
              { v: 1.05, label: '较快' },
            ]
              .map(
                (r) =>
                  `<button type="button" class="p-seg-btn${Math.abs(this.settings.speechRate - r.v) < 0.05 ? ' is-on' : ''}" data-rate="${r.v}">${r.label}</button>`,
              )
              .join('')}
          </div>
        </div>
      </div>

      <h3 class="p-sec-title">数据备份与重置</h3>
      <div class="p-actions">
        <button type="button" class="btn btn-blue p-act-btn" id="p-export">导出进度备份</button>
        <label class="btn btn-green p-act-btn">导入备份<input type="file" id="p-import" accept="application/json" style="display:none" /></label>
        <button type="button" class="btn btn-danger p-act-btn" id="p-reset-game">重置村庄进度</button>
        <button type="button" class="btn btn-danger p-act-btn" id="p-reset-profile">清空学习统计</button>
      </div>
    `;

    this.el.innerHTML = `
      <div class="p-card">
        <div class="p-header">
          <h2>家长中心 · 小宝成长看板</h2>
          <button type="button" class="q-pill-btn" id="p-close">✕ 完成</button>
        </div>
        <div class="p-tabs">
          <button type="button" class="p-tab${this.activeTab === 'report' ? ' is-active' : ''}" data-tab="report">学习报告</button>
          <button type="button" class="p-tab${this.activeTab === 'settings' ? ' is-active' : ''}" data-tab="settings">难度与规则</button>
        </div>
        <div class="p-body">
          ${this.activeTab === 'report' ? reportHtml : settingsHtml}
        </div>
      </div>
    `;

    this.el.querySelector('#p-close')?.addEventListener('click', () => this.close());
    this.el.querySelectorAll<HTMLButtonElement>('.p-tab').forEach((t) => {
      t.addEventListener('click', () => {
        this.activeTab = t.dataset.tab === 'settings' ? 'settings' : 'report';
        this.render();
      });
    });

    if (this.activeTab === 'settings') {
      this.el.querySelectorAll<HTMLButtonElement>('[data-preset]').forEach((b) => {
        b.addEventListener('click', () => {
          const preset = b.dataset.preset as AgePreset;
          this.settings = applyAgePreset(this.settings, preset);
          this.cb.onUpdateSettings(this.settings);
          this.render();
        });
      });

      this.el.querySelectorAll<HTMLButtonElement>('[data-locale]').forEach((b) => {
        b.addEventListener('click', () => {
          const locale = (b.dataset.locale === 'en-US' ? 'en-US' : 'zh-CN') as Locale;
          this.settings = { ...this.settings, locale };
          this.cb.onUpdateSettings(this.settings);
          this.render();
        });
      });

      this.el.querySelectorAll<HTMLButtonElement>('[data-max]').forEach((b) => {
        b.addEventListener('click', () => {
          const v = Number(b.dataset.max) as DifficultyRange;
          this.settings = { ...this.settings, maxNumber: v };
          this.cb.onUpdateSettings(this.settings);
          this.render();
        });
      });

      this.el.querySelectorAll<HTMLButtonElement>('[data-rate]').forEach((b) => {
        b.addEventListener('click', () => {
          this.settings = { ...this.settings, speechRate: Number(b.dataset.rate) };
          this.cb.onUpdateSettings(this.settings);
          this.render();
        });
      });

      this.el.querySelector('#set-three')?.addEventListener('change', (e) => {
        this.settings = { ...this.settings, allowThreeTerms: (e.target as HTMLInputElement).checked };
        this.cb.onUpdateSettings(this.settings);
      });
      this.el.querySelector('#set-adaptive')?.addEventListener('change', (e) => {
        this.settings = { ...this.settings, adaptiveFocus: (e.target as HTMLInputElement).checked };
        this.cb.onUpdateSettings(this.settings);
      });
      this.el.querySelector('#set-penalty')?.addEventListener('change', (e) => {
        this.settings = { ...this.settings, wrongPenalty: (e.target as HTMLInputElement).checked };
        this.cb.onUpdateSettings(this.settings);
      });

      this.el.querySelector('#p-export')?.addEventListener('click', () => {
        const json = exportAllData(this.state, this.settings, this.profile);
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `xiaobao-math-village-backup-${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        URL.revokeObjectURL(url);
      });

      this.el.querySelector('#p-import')?.addEventListener('change', async (e) => {
        const file = (e.target as HTMLInputElement).files?.[0];
        if (!file) return;
        const text = await file.text();
        const parsed = importAllData(text);
        if (parsed) {
          this.cb.onImportData(parsed);
          this.close();
        }
      });

      this.el.querySelector('#p-reset-game')?.addEventListener('click', () => {
        if (window.confirm('确定要把硬币、苹果和果树恢复到最初状态吗？（学习统计会保留）')) {
          this.cb.onResetGame();
          this.close();
        }
      });

      this.el.querySelector('#p-reset-profile')?.addEventListener('click', () => {
        if (window.confirm('确定要清空所有学习报告和错题记录吗？')) {
          this.cb.onResetProfile();
          this.close();
        }
      });
    }
  }
}
