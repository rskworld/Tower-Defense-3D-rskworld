/*
RSK World – Tower Defense 3D (WaveManager)
For support, licensing, or custom development inquiries: help@rskworld.in • Phone/WhatsApp: +91 9330539277
Website: RSK World • Business Inquiries: help@rskworld.in
🤝 Contributing: Suggestions and improvements are welcome!
*/

export class WaveManager {
	constructor() {
		this.isSpawning = false;
		this.spawnTimer = 0;
		this.enemiesRemaining = 0;
	}

	startWave(waveNumber, onEndCallback) {
		this.isSpawning = true;
		this.spawnTimer = 0;
		this.enemiesRemaining = Math.min(8 + waveNumber * 2, 40);
		this._onEnd = onEndCallback;
	}

	update(delta, spawnEnemyCb) {
		if (!this.isSpawning) return;
		this.spawnTimer -= delta;
		if (this.spawnTimer <= 0 && this.enemiesRemaining > 0) {
			spawnEnemyCb();
			this.enemiesRemaining--;
			this.spawnTimer = 0.8; // seconds between spawns
		}
		if (this.enemiesRemaining <= 0) {
			this.isSpawning = false;
		}
	}
}
