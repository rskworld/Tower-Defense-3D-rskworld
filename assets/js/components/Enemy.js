/*
RSK World – Tower Defense 3D (Enemy)
For support, licensing, or custom development inquiries: help@rskworld.in • Phone/WhatsApp: +91 9330539277
Website: RSK World • Business Inquiries: help@rskworld.in
🤝 Contributing: Suggestions and improvements are welcome!
*/

import * as THREE from 'three';

export class Enemy {
	constructor(pathPoints, config = {}) {
		this.path = pathPoints;
		this.currentSegment = 0;
		this.speed = config.speed ?? 3.2; // units per second
		this.maxHealth = config.health ?? 50;
		this.health = this.maxHealth;
		this.reachedEnd = false;
		this.alive = true;
		this.radius = 0.6;
		this._animTime = 0;
		this.obstacles = config.obstacles ?? [];
		this.attack = { damage: 8, range: 1.1, cooldown: 0.9 };
		this._cd = 0;

		this.group = this._createCharacter();
		this.group.position.copy(this.path[0]);
	}

	_createCharacter() {
		const g = new THREE.Group();

		const bodyGeo = new THREE.CapsuleGeometry(0.6, 1.0, 8, 12);
		const bodyMat = new THREE.MeshStandardMaterial({ color: 0x22d3ee, roughness: 0.5, metalness: 0.0 });
		const body = new THREE.Mesh(bodyGeo, bodyMat);
		body.castShadow = true;
		body.receiveShadow = true;
		g.add(body);

		const headGeo = new THREE.SphereGeometry(0.5, 20, 16);
		const headMat = new THREE.MeshStandardMaterial({ color: 0x8b5cf6 });
		const head = new THREE.Mesh(headGeo, headMat);
		head.position.y = 1.4;
		head.castShadow = true;
		g.add(head);

		const legMat = new THREE.MeshStandardMaterial({ color: 0x06b6d4 });
		const legGeo = new THREE.BoxGeometry(0.25, 0.8, 0.25);
		const legL = new THREE.Mesh(legGeo, legMat);
		legL.position.set(-0.25, -0.9, 0);
		const legR = new THREE.Mesh(legGeo, legMat);
		legR.position.set(0.25, -0.9, 0);
		legL.castShadow = legR.castShadow = true;
		g.add(legL);
		g.add(legR);
		this._legL = legL;
		this._legR = legR;

		return g;
	}

	addTo(scene) { scene.add(this.group); }
	removeFrom(scene) { scene.remove(this.group); }

	takeDamage(amount) {
		if (!this.alive) return;
		this.health -= amount;
		if (this.health <= 0) {
			this.alive = false;
		}
	}

	_faceDirection(dir) {
		const yaw = Math.atan2(dir.x, dir.z);
		this.group.rotation.y = yaw;
	}

	_tryAttackObstacle() {
		if (this._cd > 0) return false;
		let nearest = null; let bestDist = Infinity;
		for (const o of this.obstacles) {
			const d = o.group.position.distanceTo(this.group.position);
			if (d < bestDist) { bestDist = d; nearest = o; }
		}
		if (nearest && bestDist < this.attack.range + (nearest.radius ?? 0.5)) {
			nearest.hp = Math.max(0, (nearest.hp ?? 100) - this.attack.damage);
			this._cd = this.attack.cooldown;
			if (nearest.hp <= 0) { nearest.removeFrom && nearest.removeFrom(this.group.parent); const idx = this.obstacles.indexOf(nearest); if (idx >= 0) this.obstacles.splice(idx, 1); }
			return true;
		}
		return false;
	}

	_stepAlongPath(move) {
		while (move > 0 && this.currentSegment < this.path.length - 1) {
			const a = this.path[this.currentSegment];
			const b = this.path[this.currentSegment + 1];
			const segVec = new THREE.Vector3().subVectors(b, a);
			const segLen = segVec.length();
			if (segLen < 1e-5) { this.currentSegment++; continue; }
			const pos = this.group.position;
			const toB = new THREE.Vector3().subVectors(b, pos);
			const distToB = toB.length();
			if (move >= distToB) { pos.copy(b); this.currentSegment++; move -= distToB; }
			else { toB.normalize(); pos.addScaledVector(toB, move); this._lastMoveDir = toB; move = 0; }
		}
		if (this.currentSegment >= this.path.length - 1) this.reachedEnd = true;
	}

	update(delta) {
		if (!this.alive) return;
		this._cd = Math.max(0, this._cd - delta);
		const move = this.speed * delta;
		// Try obstacle attack first
		if (!this._tryAttackObstacle()) {
			this._stepAlongPath(move);
		}
		// Face movement direction
		const dir = this._lastMoveDir ?? new THREE.Vector3(0, 0, 1);
		this._faceDirection(dir);
		// Walk cycle
		this._animTime += delta * 6.5; const s = Math.sin(this._animTime);
		this._legL.rotation.x = s * 0.7; this._legR.rotation.x = -s * 0.7; this.group.position.y = Math.max(0, Math.abs(s) * 0.06);
	}
}
