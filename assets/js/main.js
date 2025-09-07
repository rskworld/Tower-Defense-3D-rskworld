/*
RSK World – Tower Defense 3D (Main)
For support, licensing, or custom development inquiries: help@rskworld.in • Phone/WhatsApp: +91 9330539277
Website: RSK World • Business Inquiries: help@rskworld.in
🤝 Contributing: Suggestions and improvements are welcome!
*/

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

import { createDefaultPath, createPathLine, createOffsetPath } from './components/Path.js';
import { Enemy } from './components/Enemy.js';
import { EnemyGLTF } from './components/EnemyGLTF.js';
import { EnemyFactory } from './components/EnemyFactory.js';
import { Tower } from './components/Tower.js';
import { Projectile } from './components/Projectile.js';
import { WaveManager } from './components/WaveManager.js';
import { UIManager } from './components/UIManager.js';
import { Wall } from './components/Wall.js';
import { Environment } from './components/Environment.js';
import { VillagerGLTF } from './components/VillagerGLTF.js';
import { VillageManager } from './components/Village.js';
import { SelectionManager, UpgradeSystem } from './components/UpgradeSystem.js';
import { ResourceState, GoldMine, ElixirCollector, Storage } from './components/Resources.js';
import { Grid } from './components/Grid.js';
import { Barracks } from './components/Barracks.js';
import { AllyUnit } from './components/AllyUnit.js';

const GameConfig = {
	initialGold: 250,
	initialLives: 20,
	costs: { tower: 100, wall: 50, mine: 150, collector: 150, storage: 200 },
	renderPixelRatio: Math.min(window.devicePixelRatio, 2),
	villagerModelUrl: 'https://cdn.jsdelivr.net/gh/KhronosGroup/glTF-Sample-Models@master/2.0/WalkingLady/glTF/WalkingLady.gltf',
	enemyTypes: {
		barbarian: { style: 'toon', variant: 'barbarian', scale: 1.0, speed: 3.1, health: 70, radius: 0.6 },
		archer:    { style: 'toon', variant: 'archer',    scale: 0.95, speed: 3.6, health: 55, radius: 0.55 },
		giant:     { style: 'toon', variant: 'giant',     scale: 1.35, speed: 2.2, health: 160, radius: 0.9 }
	}
};

class Game {
	constructor(container) {
		this.container = container;
		this.clock = new THREE.Clock();
		this.scene = new THREE.Scene();
		this.scene.background = new THREE.Color(0x0b1220);
		this.camera = new THREE.PerspectiveCamera(55, 1, 0.1, 500);
		this.camera.position.set(22, 18, 26);
		this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
		this.renderer.setPixelRatio(GameConfig.renderPixelRatio);
		this.renderer.shadowMap.enabled = true;
		this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
		this.renderer.outputColorSpace = THREE.SRGBColorSpace;
		this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
		this.renderer.toneMappingExposure = 1.15;
		this.renderer.physicallyCorrectLights = true;
		this.container.appendChild(this.renderer.domElement);

		this.controls = new OrbitControls(this.camera, this.renderer.domElement);
		this.controls.target.set(0, 0, 0);
		this.controls.enableDamping = true;
		this.controls.minDistance = 10;
		this.controls.maxDistance = 70;
		this.controls.minPolarAngle = 0.2;
		this.controls.maxPolarAngle = Math.PI / 2 - 0.12;
		this.controls.zoomSpeed = 0.85;
		this.controls.rotateSpeed = 0.95;
		this.controls.panSpeed = 0.65;
		this.controls.enablePan = true;

		this.raycaster = new THREE.Raycaster();
		this.pointer = new THREE.Vector2();
		this.groundPlane = null;

		this.pathPoints = createDefaultPath();
		this.pathLine = createPathLine(this.pathPoints);
		this.scene.add(this.pathLine);
		const mid = this.pathPoints[Math.floor(this.pathPoints.length / 2)];
		if (mid) this.controls.target.copy(mid);

		this.enemies = [];
		this.towers = [];
		this.walls = [];
		this.producers = [];
		this.villagers = [];
		this.projectiles = [];
		this.barracks = [];
		this.allies = [];
		this.hero = null;

		this.state = {
			gold: GameConfig.initialGold,
			elixir: 0,
			builders: 1,
			lives: GameConfig.initialLives,
			wave: 0,
			buildMode: 'none', // 'none' | 'tower' | 'wall' | 'mine' | 'collector' | 'storage'
		};
		this.resources = new ResourceState();
		this.resources.gold = this.state.gold;
		this.resources.elixir = this.state.elixir;
		this.resources.builders = this.state.builders;

		this.waveManager = new WaveManager();
		this.enemyFactory = new EnemyFactory(this.pathPoints, GameConfig.enemyTypes);
		this.selection = new SelectionManager(this.scene);
		this.upgrades = new UpgradeSystem();
		this.ui = new UIManager(this.state, {
			onSetBuildMode: (mode) => {
				this.state.buildMode = mode;
				this.ui.showBuildHint(mode !== 'none');
			},
			onStartWave: () => this.startWave(),
			onSpawnVillager: () => this.spawnVillager(),
			onToggleDayNight: (mode) => this.setDayNight(mode),
			onUpgradeSelected: () => this.onUpgradeSelected(),
			getSelectedInfo: () => this.getSelectedInfo()
		});

		this.grid = new Grid(1.2);

		this.setupScene();
		this.addEventListeners();
		this.onResize();
		this.renderer.render(this.scene, this.camera);
		this.animate();

		const btnHero = document.createElement('button');
		btnHero.className = 'btn'; btnHero.textContent = 'Spawn Hero';
		document.querySelector('.controls')?.appendChild(btnHero);
		btnHero.addEventListener('click', () => this.spawnHero());

		this._lastHudUpdate = 0;
		this._hudAcc = 0;

		const overlay = document.getElementById('menu-overlay');
		const btnOpen = document.getElementById('btn-menu');
		const btnPlay = document.getElementById('menu-play');
		const btnCont = document.getElementById('menu-continue');
		const btnClose = document.getElementById('menu-close');
		btnOpen?.addEventListener('click', () => overlay?.classList.add('show'));
		btnPlay?.addEventListener('click', () => overlay?.classList.remove('show'));
		btnCont?.addEventListener('click', () => overlay?.classList.remove('show'));
		btnClose?.addEventListener('click', () => overlay?.classList.remove('show'));
	}

	setupScene() {
		this.hemisphereLight = new THREE.HemisphereLight(0xbddfff, 0x0b0f16, 0.7);
		this.scene.add(this.hemisphereLight);
		this.sunLight = new THREE.DirectionalLight(0xffffff, 1.05);
		this.sunLight.position.set(20, 30, 10);
		this.sunLight.castShadow = true;
		this.sunLight.shadow.mapSize.set(2048, 2048);
		this.sunLight.shadow.camera.left = -60;
		this.sunLight.shadow.camera.right = 60;
		this.sunLight.shadow.camera.top = 60;
		this.sunLight.shadow.camera.bottom = -60;
		this.scene.add(this.sunLight);

		const groundGeo = new THREE.PlaneGeometry(120, 120);
		const groundMat = new THREE.MeshPhongMaterial({ color: 0x0f172a, shininess: 10 });
		this.groundPlane = new THREE.Mesh(groundGeo, groundMat);
		this.groundPlane.rotation.x = -Math.PI / 2;
		this.groundPlane.receiveShadow = true;
		this.scene.add(this.groundPlane);

		const grid = new THREE.GridHelper(120, 24, 0x1f2937, 0x1f2937);
		grid.position.y = 0.01;
		this.scene.add(grid);

		this.env = new Environment(this.scene, this.pathPoints);
		this.village = new VillageManager(this.scene, new THREE.Vector3(-36, 0, 22));
		this.village.spawnDefault();
		this.scene.fog = new THREE.Fog(0x0b1220, 60, 140);

		// Additional lane lines for visuals
		this.pathLeft = createOffsetPath(this.pathPoints, -1.2);
		this.pathRight = createOffsetPath(this.pathPoints, 1.2);
		this.scene.add(createPathLine(this.pathLeft));
		this.scene.add(createPathLine(this.pathRight));
	}

	addEventListeners() {
		window.addEventListener('resize', () => this.onResize());
		this.renderer.domElement.addEventListener('pointermove', (e) => this.onPointerMove(e));
		this.renderer.domElement.addEventListener('pointerdown', (e) => this.onPointerDown(e));
	}

	onResize() {
		const width = this.container.clientWidth || window.innerWidth;
		const height = this.container.clientHeight || Math.max(560, window.innerHeight - 160);
		this.camera.aspect = width / height;
		this.camera.updateProjectionMatrix();
		this.renderer.setSize(width, height, false);
	}

	onPointerMove(event) {
		const rect = this.renderer.domElement.getBoundingClientRect();
		this.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
		this.pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
	}

	raycastGround() {
		this.raycaster.setFromCamera(this.pointer, this.camera);
		const hits = this.raycaster.intersectObject(this.groundPlane);
		if (hits.length > 0) return hits[0].point;
		return null;
	}

	raycastGroundAt(mouseVec2) {
		this.raycaster.setFromCamera(mouseVec2, this.camera);
		const hits = this.raycaster.intersectObject(this.groundPlane);
		if (hits.length > 0) return hits[0].point;
		return null;
	}

	onPointerDown(event) {
		const rect = this.renderer.domElement.getBoundingClientRect();
		const mouse = new THREE.Vector2(
			((event.clientX - rect.left) / rect.width) * 2 - 1,
			-((event.clientY - rect.top) / rect.height) * 2 + 1
		);
		this.raycaster.setFromCamera(mouse, this.camera);

		// Try select tower/wall/producer
		const candidates = [
			...this.towers.map(t => t.group),
			...this.walls.map(w => w.group),
			...this.producers.map(p => p.group)
		];
		const hits = this.raycaster.intersectObjects(candidates, true);
		if (hits.length > 0) {
			const obj = hits[0].object;
			const foundTower = this.towers.find(t => obj === t.group || t.group.children.includes(obj) || obj.parent === t.group);
			const foundWall = this.walls.find(w => obj === w.group || w.group.children.includes(obj) || obj.parent === w.group);
			const foundProd = this.producers.find(p => obj === p.group || p.group.children.includes(obj) || obj.parent === p.group);
			if (foundTower) { this.selection.select(foundTower.group); this._selected = { type: 'tower', ref: foundTower }; this.ui.update(this.state); return; }
			if (foundWall) { this.selection.select(foundWall.group); this._selected = { type: 'wall', ref: foundWall }; this.ui.update(this.state); return; }
			if (foundProd) { this.selection.select(foundProd.group); this._selected = { type: 'storage', ref: foundProd }; this.ui.update(this.state); return; }
		}

		if (this.state.buildMode === 'none') {
			this.selection.clear(); this._selected = null; this.ui.update(this.state); return;
		}
		const point = this.raycastGroundAt(mouse);
		if (!point) return;

		// Reduced minimum distance to allow closer placement to lanes
		if (this.distanceToPath(point) < 0.8) { this.ui.flashHint('Too close to the path!'); return; }

		const snapped = this.snap(point, 1.2);
		const mode = this.state.buildMode;
		if (mode === 'tower') this._tryPlace(snapped, 2, () => new Tower(snapped), 100, this.towers);
		else if (mode === 'wall') this._tryPlace(snapped, 1, () => new Wall(snapped), 50, this.walls);
		else if (mode === 'mine') this._tryPlace(snapped, 2, () => new GoldMine(snapped), 150, this.producers);
		else if (mode === 'collector') this._tryPlace(snapped, 2, () => new ElixirCollector(snapped), 150, this.producers);
		else if (mode === 'storage') this._tryPlace(snapped, 2, () => new Storage(snapped), 200, this.producers);
		else if (mode === 'barracks') this._tryPlace(snapped, 3, () => new Barracks(snapped), 250, this.barracks);
	}

	distanceToPath(point) {
		let min = Infinity;
		for (let i = 0; i < this.pathPoints.length - 1; i++) {
			const a = this.pathPoints[i];
			const b = this.pathPoints[i + 1];
			const ab = new THREE.Vector3().subVectors(b, a);
			const ap = new THREE.Vector3().subVectors(point, a);
			const t = THREE.MathUtils.clamp(ap.dot(ab) / ab.lengthSq(), 0, 1);
			const proj = new THREE.Vector3().copy(a).add(ab.multiplyScalar(t));
			const d = proj.distanceTo(point);
			if (d < min) min = d;
		}
		return min;
	}

	snap(point, step = 1.2) {
		return new THREE.Vector3(
			Math.round(point.x / step) * step,
			0,
			Math.round(point.z / step) * step
		);
	}

	_tryPlace(snapped, span, factory, cost, list) {
		if (!this.grid.canPlaceAt(snapped.x, snapped.z, span)) { this.ui.flashHint('Cell occupied!'); console.warn('Place blocked (occupied)', { snapped, span }); return false; }
		if (!this.resources.spendGold(cost)) { this.ui.flashHint('Not enough gold!'); console.warn('Place blocked (gold)', { gold: this.resources.gold, cost }); return false; }
		const e = factory(); e.addTo(this.scene); list.push(e);
		this.grid.occupyAt(snapped.x, snapped.z, span);
		this.state.gold = this.resources.gold; this.ui.update(this.state);
		console.debug('Placed entity', { type: e.constructor.name, snapped });
		return true;
	}

	getSelectedInfo() {
		if (!this._selected) return null;
		const type = this._selected.type;
		const ref = this._selected.ref;
		const nextLevel = Math.min((ref.level ?? 1) + 1, this.upgrades.maxLevel);
		if ((ref.level ?? 1) >= this.upgrades.maxLevel) return { type, level: ref.level, cost: '-', canAfford: false };
		const cost = this.upgrades.getUpgradeCost(type === 'storage' ? 'tower' : type, nextLevel);
		return { type, level: ref.level, cost, canAfford: this.resources.gold >= cost };
	}

	onUpgradeSelected() {
		if (!this._selected) return;
		const type = this._selected.type;
		const ref = this._selected.ref;
		const nextLevel = (ref.level ?? 1) + 1;
		if (nextLevel > this.upgrades.maxLevel) return;
		const cost = this.upgrades.getUpgradeCost(type === 'storage' ? 'tower' : type, nextLevel);
		if (this.resources.gold < cost) { this.ui.flashHint('Not enough gold!'); return; }
		this.resources.gold -= cost; this.state.gold = this.resources.gold;
		if (type === 'tower') this.upgrades.applyTowerUpgrade(ref, nextLevel);
		if (type === 'wall') this.upgrades.applyWallUpgrade(ref, nextLevel);
		this.ui.update(this.state);
	}

	spawnVillager() {
		const villager = new VillagerGLTF(this.pathPoints, GameConfig.villagerModelUrl);
		villager.addTo(this.scene);
		this.villagers.push(villager);
	}

	setDayNight(mode) {
		const night = mode === 'night';
		this.scene.background.set(night ? 0x070b14 : 0x0b1220);
		this.scene.fog.color.set(night ? 0x070b14 : 0x0b1220);
		this.hemisphereLight.intensity = night ? 0.35 : 0.7;
		this.sunLight.intensity = night ? 0.35 : 1.05;
		this.renderer.toneMappingExposure = night ? 0.95 : 1.15;
	}

	startWave() {
		if (this.waveManager.isSpawning) return;
		this.state.wave += 1;
		console.debug('Starting wave', this.state.wave);
		// Auto-place a free tower near mid path if none exists (diagnostic)
		if (this.towers.length === 0) {
			const mid = this.pathPoints[Math.floor(this.pathPoints.length / 2)]?.clone() || new THREE.Vector3();
			const pos = new THREE.Vector3(mid.x + 2, 0, mid.z + 2);
			const t = new Tower(pos);
			t.addTo(this.scene);
			this.towers.push(t);
			this.grid.occupyAt(pos.x, pos.z, 2);
			console.debug('Auto-placed debug tower at', pos);
		}
		this.waveManager.startWave(this.state.wave, (enemy) => this.onEnemyReachEnd(enemy));
		this.ui.update(this.state);
	}

	onEnemyReachEnd(enemy) {
		this.state.lives -= 1;
		if (this.state.lives <= 0) {
			this.state.lives = 0;
			this.ui.flashHint('Game Over');
		}
		this.ui.update(this.state);
	}

	spawnEnemy() {
		const roll = this.state.wave % 3;
		const type = roll === 0 ? 'barbarian' : (roll === 1 ? 'archer' : 'giant');
		const lane = Math.random() < 0.33 ? this.pathLeft : (Math.random() < 0.5 ? this.pathRight : this.pathPoints);
		const enemy = this.enemyFactory.spawn(type);
		enemy.path = lane;
		enemy.obstacles = this.walls;
		enemy.addTo(this.scene);
		this.enemies.push(enemy);
		console.debug('Spawned enemy', { type: enemy.constructor.name, lane: lane === this.pathLeft ? 'left' : (lane === this.pathRight ? 'right' : 'center') });
	}

	spawnHero() {
		if (this.hero) { this.ui.flashHint('Hero already spawned'); return; }
		const geo = new THREE.CapsuleGeometry(0.45, 0.9, 8, 12);
		const mat = new THREE.MeshStandardMaterial({ color: 0x14b8a6 });
		const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.position.copy(this.controls.target).setY(0);
		this.hero = { mesh: m, speed: 6.0 };
		this.scene.add(m);
		this._keys = {}; window.addEventListener('keydown', (e) => this._keys[e.key.toLowerCase()] = true); window.addEventListener('keyup', (e) => this._keys[e.key.toLowerCase()] = false);
	}

	animate() {
		requestAnimationFrame(() => this.animate());
		const delta = Math.min(this.clock.getDelta(), 0.05);
		this.controls.update();

		this.waveManager.update(delta, () => this.spawnEnemy());

		// Hero control
		if (this.hero) {
			const h = this.hero; const v = new THREE.Vector3();
			if (this._keys?.['w']) v.z -= 1; if (this._keys?.['s']) v.z += 1; if (this._keys?.['a']) v.x -= 1; if (this._keys?.['d']) v.x += 1;
			if (v.lengthSq() > 0) { v.normalize(); h.mesh.position.addScaledVector(v, h.speed * delta); h.mesh.rotation.y = Math.atan2(v.x, v.z); }
		}

		for (let i = this.enemies.length - 1; i >= 0; i--) {
			const e = this.enemies[i];
			e.update(delta);
			if (e.reachedEnd) {
				this.onEnemyReachEnd(e);
				e.removeFrom(this.scene);
				this.enemies.splice(i, 1);
			}
			if (!e.alive) {
				this.resources.earnGold(10); this.state.gold = this.resources.gold; this.ui.update(this.state);
				e.removeFrom(this.scene);
				this.enemies.splice(i, 1);
			}
		}

		// Tick producers and barracks/allies
		for (const p of this.producers) p.update(delta, this.resources);
		for (const b of this.barracks) b.update(delta, (unitType, pos) => this.spawnAlly(unitType, pos));
		for (const a of this.allies) a.update(delta, this.enemies);

		// Periodic HUD sync so passive income shows without actions
		this._hudAcc += delta;
		if (this._hudAcc >= 0.25) {
			this._hudAcc = 0;
			this.state.gold = this.resources.gold;
			this.state.elixir = this.resources.elixir;
			this.state.builders = this.resources.builders;
			this.ui.update(this.state);
		}

		this.renderer.render(this.scene, this.camera);
	}

	trainBarbarian() {
		if (!this.resources.spendElixir(50)) { this.ui.flashHint('Not enough elixir!'); return; }
		const b = this.barracks[0]; if (!b) { this.ui.flashHint('Build a barracks first!'); this.resources.earnElixir(50); return; }
		if (b.train('barbarian')) { this.state.elixir = this.resources.elixir; this.ui.update(this.state); } else { this.resources.earnElixir(50); }
	}

	spawnAlly(type, pos) {
		const a = new AllyUnit(pos); a.addTo(this.scene); this.allies.push(a);
	}

	save() {
		const data = {
			gold: this.resources.gold,
			elixir: this.resources.elixir,
			towers: this.towers.map(t => ({ x: t.group.position.x, z: t.group.position.z, level: t.level })),
			walls: this.walls.map(w => ({ x: w.group.position.x, z: w.group.position.z, level: w.level })),
			producers: this.producers.map(p => ({ x: p.group.position.x, z: p.group.position.z, type: p.constructor.name })),
			barracks: this.barracks.map(b => ({ x: b.group.position.x, z: b.group.position.z }))
		};
		localStorage.setItem('td3d-save', JSON.stringify(data));
		this.ui.flashHint('Saved!');
	}

	load() {
		const raw = localStorage.getItem('td3d-save'); if (!raw) { this.ui.flashHint('No save found'); return; }
		const data = JSON.parse(raw);
		// Simple reload: remove existing and place from save
		for (const t of this.towers) t.group.parent && this.scene.remove(t.group); this.towers = [];
		for (const w of this.walls) w.group.parent && this.scene.remove(w.group); this.walls = [];
		for (const p of this.producers) p.group.parent && this.scene.remove(p.group); this.producers = [];
		for (const b of this.barracks) b.group.parent && this.scene.remove(b.group); this.barracks = [];
		this.grid = new Grid(1.2);
		for (const t of data.towers) { const pos = new THREE.Vector3(t.x, 0, t.z); const tw = new Tower(pos); tw.addTo(this.scene); this.towers.push(tw); this.grid.occupyAt(pos.x, pos.z, 2); }
		for (const w of data.walls) { const pos = new THREE.Vector3(w.x, 0, w.z); const wa = new Wall(pos); wa.addTo(this.scene); this.walls.push(wa); this.grid.occupyAt(pos.x, pos.z, 1); }
		for (const pr of data.producers) { const pos = new THREE.Vector3(pr.x, 0, pr.z); let inst = null; if (pr.type === 'GoldMine') inst = new GoldMine(pos); else if (pr.type === 'ElixirCollector') inst = new ElixirCollector(pos); else inst = new Storage(pos); inst.addTo(this.scene); this.producers.push(inst); this.grid.occupyAt(pos.x, pos.z, 2); }
		for (const br of data.barracks) { const pos = new THREE.Vector3(br.x, 0, br.z); const bk = new Barracks(pos); bk.addTo(this.scene); this.barracks.push(bk); this.grid.occupyAt(pos.x, pos.z, 3); }
		this.resources.gold = data.gold ?? this.resources.gold; this.resources.elixir = data.elixir ?? this.resources.elixir; this.state.gold = this.resources.gold; this.state.elixir = this.resources.elixir; this.ui.update(this.state);
		this.ui.flashHint('Loaded!');
	}
}

// Hook tower fire log by monkey-patching update to log when _cd resets
import { Tower as _TowerRef } from './components/Tower.js';
const _origUpdate = _TowerRef.prototype.update;
_TowerRef.prototype.update = function(delta, enemies, spawnCb) {
	const beforeCd = this._cd;
	_origUpdate.call(this, delta, enemies, (p) => {
		console.debug('Tower fired', { at: performance.now(), targetAlive: !!(this.target && this.target.alive) });
		spawnCb(p);
	});
};

const container = document.getElementById('game-container');
const game = new Game(container);

const hudGold = document.getElementById('hud-gold');
const hudElixir = document.getElementById('hud-elixir');
const hudBuilders = document.getElementById('hud-builders');
const hudLives = document.getElementById('hud-lives');
const hudWave = document.getElementById('hud-wave');

function fmt(n) {
	if (n >= 1_000_000) return (n / 1_000_000).toFixed(1).replace(/\.0$/, '') + 'M';
	if (n >= 1_000) return (n / 1_000).toFixed(1).replace(/\.0$/, '') + 'k';
	return String(n);
}

function updateHUD(state) {
	hudGold.textContent = fmt(state.gold);
	hudElixir.textContent = fmt(state.elixir);
	hudBuilders.textContent = fmt(state.builders);
	hudLives.textContent = fmt(state.lives);
	hudWave.textContent = fmt(state.wave);
}

updateHUD(game.state);

window.addEventListener('td3d:state', (e) => updateHUD(e.detail));
