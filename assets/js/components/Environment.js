/*
RSK World – Tower Defense 3D (Environment)
For support, licensing, or custom development inquiries: help@rskworld.in • Phone/WhatsApp: +91 9330539277
Website: RSK World • Business Inquiries: help@rskworld.in
🤝 Contributing: Suggestions and improvements are welcome!
*/

import * as THREE from 'three';

export class Environment {
	constructor(scene, pathPoints) {
		this.scene = scene;
		this.pathPoints = pathPoints;
		this._treeTrunks = null;
		this._treeCrowns = null;
		this._scatterTrees();
	}

	_distanceToPath(point) {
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

	_scatterTrees() {
		const count = 180;
		const area = 55; // half-size
		const trunkGeo = new THREE.CylinderGeometry(0.18, 0.25, 1.4, 6);
		const trunkMat = new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 1.0 });
		const crownGeo = new THREE.ConeGeometry(0.9, 1.4, 8);
		const crownMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.9 });

		const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, count);
		const crowns = new THREE.InstancedMesh(crownGeo, crownMat, count);
		trunks.castShadow = true; trunks.receiveShadow = true;
		crowns.castShadow = true; crowns.receiveShadow = true;

		const m4 = new THREE.Matrix4();
		let placed = 0; let attempts = 0;
		while (placed < count && attempts < count * 20) {
			attempts++;
			const x = THREE.MathUtils.randFloatSpread(area * 2);
			const z = THREE.MathUtils.randFloatSpread(area * 2);
			const p = new THREE.Vector3(x, 0, z);
			if (this._distanceToPath(p) < 5.0) continue;
			if (Math.abs(x) < 8 && Math.abs(z) < 8) continue; // keep center clearer
			const rot = Math.random() * Math.PI * 2;
			const scale = THREE.MathUtils.randFloat(0.85, 1.35);
			m4.makeRotationY(rot).setPosition(x, 0.7, z).scale(new THREE.Vector3(1, 1, 1));
			trunks.setMatrixAt(placed, m4);
			// crown above trunk
			m4.makeRotationY(rot).setPosition(x, 0.7 + 0.9 * scale, z).scale(new THREE.Vector3(scale, scale, scale));
			crowns.setMatrixAt(placed, m4);
			placed++;
		}

		trunks.instanceMatrix.needsUpdate = true;
		crowns.instanceMatrix.needsUpdate = true;
		this.scene.add(trunks);
		this.scene.add(crowns);
		this._treeTrunks = trunks;
		this._treeCrowns = crowns;
	}
}
