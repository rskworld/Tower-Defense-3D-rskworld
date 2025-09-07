/*
RSK World – Tower Defense 3D (UIManager)
For support, licensing, or custom development inquiries: help@rskworld.in • Phone/WhatsApp: +91 9330539277
Website: RSK World • Business Inquiries: help@rskworld.in
🤝 Contributing: Suggestions and improvements are welcome!
*/

export class UIManager {
	constructor(state, { onSetBuildMode, onStartWave, onSpawnVillager, onToggleDayNight, onUpgradeSelected, getSelectedInfo }) {
		this.onSetBuildMode = onSetBuildMode;
		this.onStartWave = onStartWave;
		this.onSpawnVillager = onSpawnVillager;
		this.onToggleDayNight = onToggleDayNight;
		this.onUpgradeSelected = onUpgradeSelected;
		this.getSelectedInfo = getSelectedInfo;
		this.hint = document.getElementById('build-hint');
		this.btnBuild = document.getElementById('btn-build');
		this.btnWall = document.getElementById('btn-wall');
		this.btnMine = document.getElementById('btn-mine');
		this.btnElixir = document.getElementById('btn-elixir');
		this.btnStorage = document.getElementById('btn-storage');
		this.btnVillager = document.getElementById('btn-villager');
		this.btnDayNight = document.getElementById('btn-daynight');
		this.btnStart = document.getElementById('btn-start');

		// Inject selection/upgrade slot
		this.upgradeSlot = document.createElement('div');
		this.upgradeSlot.style.marginLeft = '8px';
		this.upgradeLabel = document.createElement('span');
		this.upgradeLabel.style.color = '#cbd5e1';
		this.upgradeBtn = document.createElement('button');
		this.upgradeBtn.className = 'btn';
		this.upgradeBtn.textContent = 'Upgrade';
		this.upgradeBtn.addEventListener('click', () => this.onUpgradeSelected && this.onUpgradeSelected());
		this.upgradeSlot.appendChild(this.upgradeLabel);
		this.upgradeSlot.appendChild(this.upgradeBtn);
		document.querySelector('.controls')?.appendChild(this.upgradeSlot);
		this.updateUpgradeSlot();

		const setMode = (mode) => {
			const current = this.btnBuild.classList.contains('active') ? 'tower' : (this.btnWall.classList.contains('active') ? 'wall' : (this.btnMine.classList.contains('active') ? 'mine' : (this.btnElixir.classList.contains('active') ? 'collector' : (this.btnStorage.classList.contains('active') ? 'storage' : 'none'))));
			if (mode === current) {
				this.btnBuild.classList.remove('active');
				this.btnWall.classList.remove('active');
				this.btnMine.classList.remove('active');
				this.btnElixir.classList.remove('active');
				this.btnStorage.classList.remove('active');
				this.onSetBuildMode('none');
				this.showBuildHint(false);
				return;
			}
			this.btnBuild.classList.toggle('active', mode === 'tower');
			this.btnWall.classList.toggle('active', mode === 'wall');
			this.btnMine.classList.toggle('active', mode === 'mine');
			this.btnElixir.classList.toggle('active', mode === 'collector');
			this.btnStorage.classList.toggle('active', mode === 'storage');
			this.onSetBuildMode(mode);
			this.showBuildHint(mode !== 'none');
			this.hint.textContent = 'Click on the ground to place a building';
		};

		this.btnBuild.addEventListener('click', () => setMode('tower'));
		this.btnWall.addEventListener('click', () => setMode('wall'));
		this.btnMine.addEventListener('click', () => setMode('mine'));
		this.btnElixir.addEventListener('click', () => setMode('collector'));
		this.btnStorage.addEventListener('click', () => setMode('storage'));
		this.btnStart.addEventListener('click', () => this.onStartWave());
		this.btnVillager.addEventListener('click', () => this.onSpawnVillager());
		this._isNight = false;
		this.btnDayNight.addEventListener('click', () => {
			this._isNight = !this._isNight;
			this.btnDayNight.textContent = this._isNight ? 'Day Mode' : 'Night Mode';
			this.onToggleDayNight(this._isNight ? 'night' : 'day');
		});

		window.addEventListener('keydown', (e) => {
			if (e.key === 'Escape') {
				this.btnBuild.classList.remove('active');
				this.btnWall.classList.remove('active');
				this.btnMine.classList.remove('active');
				this.btnElixir.classList.remove('active');
				this.btnStorage.classList.remove('active');
				this.onSetBuildMode('none');
				this.showBuildHint(false);
			}
		});

		this.update(state);
	}

	updateUpgradeSlot() {
		if (!this.getSelectedInfo) { this.upgradeSlot.style.display = 'none'; return; }
		const info = this.getSelectedInfo();
		if (!info) { this.upgradeSlot.style.display = 'none'; return; }
		this.upgradeSlot.style.display = 'flex';
		this.upgradeSlot.style.alignItems = 'center';
		this.upgradeSlot.style.gap = '6px';
		this.upgradeLabel.textContent = `${info.type.toUpperCase()} Lv.${info.level} (Cost ${info.cost})`;
		this.upgradeBtn.disabled = !info.canAfford;
	}

	update(state) {
		// Event for external listeners
		window.dispatchEvent(new CustomEvent('td3d:state', { detail: state }));
		// Direct HUD update fallback
		const g = document.getElementById('hud-gold');
		const e = document.getElementById('hud-elixir');
		const b = document.getElementById('hud-builders');
		const l = document.getElementById('hud-lives');
		const w = document.getElementById('hud-wave');
		if (g) g.textContent = String(state.gold);
		if (e) e.textContent = String(state.elixir);
		if (b) b.textContent = String(state.builders);
		if (l) l.textContent = String(state.lives);
		if (w) w.textContent = String(state.wave);
		this.updateUpgradeSlot();
	}

	showBuildHint(show) {
		this.hint.classList.toggle('show', show);
	}

	flashHint(text) {
		this.hint.textContent = text;
		this.hint.classList.add('show');
		clearTimeout(this._hintTimer);
		this._hintTimer = setTimeout(() => {
			this.hint.textContent = 'Click on the ground to place a building';
			this.hint.classList.remove('show');
		}, 1400);
	}
}
