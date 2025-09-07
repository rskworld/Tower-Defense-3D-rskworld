<?php
/*
RSK World – Tower Defense 3D
For support, licensing, or custom development inquiries: help@rskworld.in • Phone/WhatsApp: +91 9330539277
Website: RSK World • Business Inquiries: help@rskworld.in
🤝 Contributing: Suggestions and improvements are welcome!
*/
?><!doctype html>
<html lang="en">
<head>
	<meta charset="utf-8" />
	<meta name="viewport" content="width=device-width, initial-scale=1" />
	<title>Tower Defense 3D</title>
	<meta name="description" content="Strategic tower defense game in 3D with animated enemies and towers.">
	<link rel="icon" href="assets/img/tower-defense.png">
	<link rel="stylesheet" href="assets/css/style.css" />
	<script type="importmap">
	{
		"imports": {
			"three": "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js",
			"three/addons/": "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/"
		}
	}
	</script>
</head>
<body>
	<header class="topbar">
		<h1 class="logo">Tower Defense 3D</h1>
		<div class="hud">
			<div class="pill pill-gold">Gold <span id="hud-gold">0</span></div>
			<div class="pill pill-elixir">Elixir <span id="hud-elixir">0</span></div>
			<div class="pill pill-builders">Builders <span id="hud-builders">1</span></div>
			<div class="pill pill-lives">Lives <span id="hud-lives">0</span></div>
			<div class="pill pill-wave">Wave <span id="hud-wave">0</span></div>
		</div>
	</header>
	<main>
		<div id="game-container"></div>
		<div class="controls">
			<div class="control-group">
				<button id="btn-start" class="btn primary">Start Wave</button>
				<button id="btn-train" class="btn">Train Barbarian (50 Elixir)</button>
				<button id="btn-villager" class="btn">Spawn Villager</button>
			</div>
			<div class="control-group">
				<button id="btn-build" class="btn">Build Cannon (100)</button>
				<button id="btn-wall" class="btn">Build Wall (50)</button>
				<button id="btn-mine" class="btn">Gold Mine (150)</button>
				<button id="btn-elixir" class="btn">Elixir Collector (150)</button>
				<button id="btn-storage" class="btn">Storage (200)</button>
				<button id="btn-barracks" class="btn">Barracks (250)</button>
			</div>
			<div class="control-group">
				<button id="btn-daynight" class="btn">Night Mode</button>
				<button id="btn-save" class="btn">Save</button>
				<button id="btn-load" class="btn">Load</button>
				<button id="btn-menu" class="btn">Menu</button>
				<span id="build-hint" class="hint">Click on the ground to place a building</span>
			</div>
		</div>
	</main>
	<footer class="footer">
		<p>
			For support, licensing, or custom development inquiries: <a href="mailto:help@rskworld.in">help@rskworld.in</a> • Phone/WhatsApp: <a href="https://wa.me/919330539277" target="_blank" rel="noopener">+91 9330539277</a><br />
			Website: <a href="https://rskworld.in" target="_blank" rel="noopener">RSK World</a> • Business Inquiries: <a href="mailto:help@rskworld.in">help@rskworld.in</a><br />
			<span class="contrib">🤝 Contributing: Suggestions and improvements are welcome!</span>
		</p>
	</footer>

	<div id="menu-overlay" class="menu-overlay">
		<div class="menu-card">
			<h2>Tower Defense 3D</h2>
			<p>Build your village, defend the lanes, and upgrade your forces.</p>
			<div class="menu-actions">
				<button id="menu-play" class="btn primary">Play Now</button>
				<button id="menu-continue" class="btn">Continue</button>
				<button id="menu-close" class="btn">Close</button>
			</div>
			<div class="menu-meta">
				<p>For support: <a href="mailto:help@rskworld.in">help@rskworld.in</a> • +91 9330539277</p>
			</div>
		</div>
	</div>

	<script type="module" src="assets/js/main.js"></script>
</body>
</html>
