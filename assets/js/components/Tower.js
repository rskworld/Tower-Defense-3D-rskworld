/*
RSK World – Tower Defense 3D (Tower)
For support, licensing, or custom development inquiries: help@rskworld.in • Phone/WhatsApp: +91 9330539277
Website: RSK World • Business Inquiries: help@rskworld.in
🤝 Contributing: Suggestions and improvements are welcome!
*/

import * as THREE from 'three';
import { Projectile } from './Projectile.js';

export class Tower {
	constructor(position) {
		this.position = position.clone();
		this.level = 1;
		this.damageMultiplier = 1.0;
		this.range = 1000; // temporarily very high to guarantee engagement
		this.fireCooldown = 0.35;
		this._cd = 0;
		this.target = null;
		this.group = this._createMesh();
		this.group.position.copy(this.position);
	}

	_createMesh() {
		const g = new THREE.Group();
		const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.3, 2.2), new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.95 }));
		plinth.position.y = 0.15; plinth.castShadow = true; plinth.receiveShadow = true; g.add(plinth);
		const body = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.2, 1.6), new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.9 }));
		body.position.y = 0.3 + 1.1; body.castShadow = true; body.receiveShadow = true; g.add(body);
		const ring = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.07, 8, 24), new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.6 }));
		ring.rotation.x = Math.PI / 2; ring.position.y = 0.3 + 1.6; g.add(ring); this._ring = ring;
		const headPivot = new THREE.Group(); headPivot.position.y = 0.3 + 2.1; g.add(headPivot); this._head = headPivot;
		const head = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.5, 0.5, 12), new THREE.MeshStandardMaterial({ color: 0x22d3ee, metalness: 0.25, roughness: 0.35 }));
		head.castShadow = true; headPivot.add(head);
		const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.4, 12), new THREE.MeshStandardMaterial({ color: 0xf59e0b }));
		barrel.rotation.z = Math.PI / 2; barrel.position.x = 1.1; headPivot.add(barrel);
		this._muzzle = new THREE.Object3D(); this._muzzle.position.set(1.6, 0, 0); headPivot.add(this._muzzle);
		return g;
	}

	addTo(scene) { scene.add(this.group); }

	_updateTarget(enemies) {
		let best = null; let bestDistSq = Infinity; const myPos = this.group.position;
		for (const e of enemies) {
			if (!e.alive || e.reachedEnd) continue;
			const dSq = myPos.distanceToSquared(e.group.position);
			if (dSq < bestDistSq) { best = e; bestDistSq = dSq; }
		}
		this.target = best;
	}

	_aimHead() { if (!this.target) return; const to = this.target.group.position.clone().sub(this.group.position); this._head.rotation.y = Math.atan2(to.x, to.z); }

	_tryFire(spawnCb) {
		if (!this.target || this._cd > 0) return;
		const origin = new THREE.Vector3(); this._muzzle.getWorldPosition(origin);
		// Apply instant damage for reliability
		const dmg = Math.round(25 * this.damageMultiplier);
		this.target.takeDamage(dmg);
		// Spawn a zero-damage tracer projectile for visuals
		const proj = new Projectile(origin, this.target, { damage: 0 });
		spawnCb(proj); this._cd = this.fireCooldown;
	}

	update(delta, enemies, spawnCb) { this._cd = Math.max(0, this._cd - delta); this._updateTarget(enemies); this._aimHead(); this._tryFire(spawnCb); }
}
